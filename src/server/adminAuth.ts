import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export interface StoredAdminCredential {
  username: string;
  passwordSalt: string;
  passwordHash: string;
  claimedAt: string;
}

export interface AdminTokenPayload {
  sub: string;
  role: 'admin';
  iat: number;
  exp: number;
}

export type AdminAuthMode = 'configured' | 'claimed' | 'setup_required';

export interface AdminAuthConfig {
  dataDir: string;
  envUsername?: string;
  envPassword?: string;
  sessionSecret?: string;
}

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{2,40}$/;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const FALLBACK_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

export function resolveSessionSecret(overrideSecret?: string): string {
  const fromArg = typeof overrideSecret === 'string' ? overrideSecret.trim() : '';
  if (fromArg) return fromArg;
  const fromEnv =
    typeof process.env.ADMIN_SESSION_SECRET === 'string'
      ? process.env.ADMIN_SESSION_SECRET.trim()
      : '';
  return fromEnv || FALLBACK_SESSION_SECRET;
}

export function normalizeAdminUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim();
}

export function validateAdminSetupInput(
  usernameRaw: unknown,
  passwordRaw: unknown,
): { ok: true; username: string; password: string } | { ok: false; error: string } {
  const username = normalizeAdminUsername(usernameRaw);
  const password = typeof passwordRaw === 'string' ? passwordRaw : '';

  if (!USERNAME_PATTERN.test(username)) {
    return {
      ok: false,
      error:
        'Tên đăng nhập admin phải từ 2–40 ký tự (chữ, số, dấu chấm, gạch dưới hoặc gạch nối).',
    };
  }
  if (password.length < 8 || password.length > 128) {
    return {
      ok: false,
      error: 'Mật khẩu admin phải từ 8 đến 128 ký tự.',
    };
  }
  return { ok: true, username, password };
}

export function hashPasswordScrypt(
  password: string,
  saltHex: string = crypto.randomBytes(16).toString('hex'),
): { salt: string; hash: string } {
  const derived = crypto.scryptSync(password, saltHex, 64);
  return { salt: saltHex, hash: derived.toString('hex') };
}

export function verifyPasswordScrypt(
  password: string,
  saltHex: string,
  expectedHashHex: string,
): boolean {
  if (!password || !saltHex || !expectedHashHex) return false;
  try {
    const derived = crypto.scryptSync(password, saltHex, 64);
    const expectedBuf = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function signAdminToken(
  username: string,
  secret: string,
  nowMs: number = Date.now(),
): string {
  const payload: AdminTokenPayload = {
    sub: username,
    role: 'admin',
    iat: nowMs,
    exp: nowMs + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

export function verifyAdminToken(
  token: string,
  secret: string,
  nowMs: number = Date.now(),
): AdminTokenPayload | null {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest();

  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return null;
  }

  if (actualSig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(actualSig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as Partial<AdminTokenPayload>;
    if (
      decoded.role !== 'admin' ||
      typeof decoded.sub !== 'string' ||
      !decoded.sub ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= nowMs
    ) {
      return null;
    }
    return decoded as AdminTokenPayload;
  } catch {
    return null;
  }
}

export class AdminAuthManager {
  private readonly authFilePath: string;
  private readonly envUsername: string;
  private readonly envPassword: string;
  private readonly sessionSecret: string;
  private readonly failedAttempts = new Map<string, { count: number; resetAt: number }>();

  constructor(config: AdminAuthConfig) {
    this.authFilePath = path.resolve(config.dataDir, 'admin-auth.json');
    const rawUser =
      typeof config.envUsername === 'string' && config.envUsername.trim()
        ? config.envUsername.trim()
        : 'admin';
    this.envUsername = rawUser;
    this.envPassword = typeof config.envPassword === 'string' ? config.envPassword.trim() : '';
    this.sessionSecret = resolveSessionSecret(config.sessionSecret);
  }

  private async readClaimedCredential(): Promise<StoredAdminCredential | null> {
    try {
      const raw = await fs.readFile(this.authFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
      if (
        typeof parsed.username === 'string' &&
        typeof parsed.passwordSalt === 'string' &&
        typeof parsed.passwordHash === 'string'
      ) {
        return parsed as StoredAdminCredential;
      }
      return null;
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
        return null;
      }
      throw err;
    }
  }

  async getMode(): Promise<{ mode: AdminAuthMode; defaultUsername: string }> {
    if (this.envPassword) {
      return { mode: 'configured', defaultUsername: this.envUsername };
    }
    const claimed = await this.readClaimedCredential();
    if (claimed) {
      return { mode: 'claimed', defaultUsername: claimed.username };
    }
    return { mode: 'setup_required', defaultUsername: this.envUsername };
  }

  private isRateLimited(clientKey: string, nowMs: number = Date.now()): boolean {
    const entry = this.failedAttempts.get(clientKey);
    if (!entry) return false;
    if (nowMs >= entry.resetAt) {
      this.failedAttempts.delete(clientKey);
      return false;
    }
    return entry.count >= 10;
  }

  private recordFailure(clientKey: string, nowMs: number = Date.now()): void {
    const entry = this.failedAttempts.get(clientKey);
    if (!entry || nowMs >= entry.resetAt) {
      this.failedAttempts.set(clientKey, { count: 1, resetAt: nowMs + 15 * 60 * 1000 });
      return;
    }
    entry.count += 1;
  }

  private clearFailures(clientKey: string): void {
    this.failedAttempts.delete(clientKey);
  }

  async claimInitialAdmin(
    usernameRaw: unknown,
    passwordRaw: unknown,
  ): Promise<
    | { ok: true; token: string; username: string }
    | { ok: false; status: number; error: string }
  > {
    if (this.envPassword) {
      return {
        ok: false,
        status: 409,
        error: 'Tài khoản quản trị đã được cấu hình sẵn trên máy chủ.',
      };
    }

    const validation = validateAdminSetupInput(usernameRaw, passwordRaw);
    if (!validation.ok) {
      return { ok: false, status: 400, error: validation.error };
    }

    const { salt, hash } = hashPasswordScrypt(validation.password);
    const record: StoredAdminCredential = {
      username: validation.username,
      passwordSalt: salt,
      passwordHash: hash,
      claimedAt: new Date().toISOString(),
    };

    await fs.mkdir(path.dirname(this.authFilePath), { recursive: true });
    try {
      const handle = await fs.open(this.authFilePath, 'wx', 0o600);
      try {
        await handle.writeFile(JSON.stringify(record, null, 2), 'utf8');
      } finally {
        await handle.close();
      }
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'EEXIST') {
        return {
          ok: false,
          status: 409,
          error: 'Tài khoản quản trị đã được thiết lập trước đó. Vui lòng đăng nhập.',
        };
      }
      throw err;
    }

    const token = signAdminToken(record.username, this.sessionSecret);
    return { ok: true, token, username: record.username };
  }

  async login(
    usernameRaw: unknown,
    passwordRaw: unknown,
    clientKey: string = 'default',
  ): Promise<
    | { ok: true; token: string; username: string }
    | { ok: false; status: number; error: string }
  > {
    if (this.isRateLimited(clientKey)) {
      return {
        ok: false,
        status: 429,
        error: 'Quá nhiều lần thử đăng nhập thất bại. Vui lòng đợi ít phút rồi thử lại.',
      };
    }

    const username = normalizeAdminUsername(usernameRaw);
    const password = typeof passwordRaw === 'string' ? passwordRaw : '';

    if (!username || !password) {
      return {
        ok: false,
        status: 400,
        error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.',
      };
    }

    if (this.envPassword) {
      const userOk = timingSafeEqualStrings(
        username.toLowerCase(),
        this.envUsername.toLowerCase(),
      );
      const passOk = timingSafeEqualStrings(password, this.envPassword);
      if (!userOk || !passOk) {
        this.recordFailure(clientKey);
        return {
          ok: false,
          status: 401,
          error: 'Tên đăng nhập hoặc mật khẩu quản trị không đúng.',
        };
      }
      this.clearFailures(clientKey);
      return {
        ok: true,
        token: signAdminToken(this.envUsername, this.sessionSecret),
        username: this.envUsername,
      };
    }

    const claimed = await this.readClaimedCredential();
    if (!claimed) {
      return {
        ok: false,
        status: 409,
        error: 'Chưa thiết lập mật khẩu quản trị. Vui lòng tạo mật khẩu lần đầu.',
      };
    }

    const userOk = timingSafeEqualStrings(
      username.toLowerCase(),
      claimed.username.toLowerCase(),
    );
    const passOk = verifyPasswordScrypt(
      password,
      claimed.passwordSalt,
      claimed.passwordHash,
    );
    if (!userOk || !passOk) {
      this.recordFailure(clientKey);
      return {
        ok: false,
        status: 401,
        error: 'Tên đăng nhập hoặc mật khẩu quản trị không đúng.',
      };
    }

    this.clearFailures(clientKey);
    return {
      ok: true,
      token: signAdminToken(claimed.username, this.sessionSecret),
      username: claimed.username,
    };
  }

  verifyBearerHeader(authHeader: unknown): AdminTokenPayload | null {
    if (typeof authHeader !== 'string') return null;
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) return null;
    return verifyAdminToken(match[1].trim(), this.sessionSecret);
  }
}
