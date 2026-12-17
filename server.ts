import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { AdminAuthManager, type AdminTokenPayload } from './src/server/adminAuth.ts';
import { ServerArchiveStore } from './src/server/archiveStore.ts';
import type { MomentInput, MomentItem } from './src/types/moment.ts';
import type { SiteCopy } from './src/types/siteCopy.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const adminAuth = new AdminAuthManager({
  dataDir: DATA_DIR,
  envUsername: process.env.ADMIN_USERNAME,
  envPassword: process.env.ADMIN_PASSWORD,
  sessionSecret: process.env.ADMIN_SESSION_SECRET,
});
const archiveStore = new ServerArchiveStore(DATA_DIR);

interface AuthenticatedAdminRequest extends Request {
  adminUser?: AdminTokenPayload;
}

function requireAdminAuth(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction,
): void {
  const payload = adminAuth.verifyBearerHeader(req.headers.authorization);
  if (!payload) {
    res.status(401).json({
      error: 'Phiên đăng nhập quản trị không hợp lệ hoặc đã hết hạn.',
    });
    return;
  }
  req.adminUser = payload;
  next();
}

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const VALID_CATEGORIES = [
  'Buổi sáng',
  'Phố phường',
  'Gia đình & Bạn bè',
  'Bữa cơm',
  'Du ngoạn',
] as const;

type MomentCategory = (typeof VALID_CATEGORIES)[number];

interface CaptionResponsePayload {
  title: string;
  story: string;
  mood: string;
  category: MomentCategory;
  location: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function mimeTypeFromExtension(filePath: string): string | null {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  return null;
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4) {
    const parts = host.split('.').map(Number);
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  }
  if (ipVersion === 6) {
    if (
      host === '::1' ||
      host === '::' ||
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd')
    ) {
      return true;
    }
  }
  return false;
}

async function resolveImageToBase64(body: {
  imageDataUrl?: unknown;
  imageUrl?: unknown;
}): Promise<{ base64Data: string; mimeType: string }> {
  if (typeof body.imageDataUrl === 'string' && body.imageDataUrl.trim()) {
    const raw = body.imageDataUrl.trim();
    const match = raw.match(
      /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/,
    );
    if (!match) {
      throw new Error(
        'Định dạng ảnh tải lên không hợp lệ. Chỉ hỗ trợ JPEG, PNG, WEBP hoặc GIF.',
      );
    }
    const mimeType = match[1];
    const base64Data = match[2];
    const byteLength = Buffer.byteLength(base64Data, 'base64');
    if (byteLength === 0 || byteLength > MAX_IMAGE_BYTES) {
      throw new Error('Dung lượng ảnh vượt quá giới hạn cho phép (6MB).');
    }
    return { base64Data, mimeType };
  }

  if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
    const rawUrl = body.imageUrl.trim();
    if (rawUrl.startsWith('/src/assets/')) {
      const relativeFromAssets = rawUrl.slice('/src/assets/'.length);
      const candidateRoots = [
        path.resolve(process.cwd(), 'src', 'assets'),
        path.resolve(process.cwd(), 'dist', 'src', 'assets'),
      ];

      for (const assetsRoot of candidateRoots) {
        const resolvedPath = path.resolve(assetsRoot, relativeFromAssets);
        if (!resolvedPath.startsWith(assetsRoot + path.sep)) {
          throw new Error('Đường dẫn ảnh nội bộ không hợp lệ.');
        }
        try {
          const buffer = await fs.readFile(resolvedPath);
          const mimeType = mimeTypeFromExtension(resolvedPath);
          if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType)) {
            throw new Error('Định dạng tệp ảnh mẫu không được hỗ trợ.');
          }
          if (buffer.byteLength > MAX_IMAGE_BYTES) {
            throw new Error('Ảnh mẫu vượt quá dung lượng cho phép.');
          }
          return { base64Data: buffer.toString('base64'), mimeType };
        } catch (err) {
          if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
            continue;
          }
          throw err;
        }
      }
      throw new Error('Không tìm thấy tệp ảnh mẫu trên máy chủ.');
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      throw new Error('Đường dẫn ảnh không đúng định dạng URL.');
    }

    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      throw new Error('Chỉ hỗ trợ đường dẫn ảnh http:// hoặc https://.');
    }

    if (isPrivateOrLoopbackHost(parsedUrl.hostname)) {
      throw new Error('Không thể truy cập địa chỉ mạng nội bộ.');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const fetchResp = await fetch(parsedUrl.toString(), {
        signal: controller.signal,
      });
      if (!fetchResp.ok) {
        throw new Error(
          `Không thể tải ảnh từ đường dẫn (mã ${fetchResp.status}).`,
        );
      }
      const rawContentType = (
        fetchResp.headers.get('content-type') || ''
      ).split(';')[0].trim().toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(rawContentType)) {
        throw new Error(
          'Liên kết không trả về ảnh hợp lệ (JPEG, PNG, WEBP, GIF).',
        );
      }
      const arrBuf = await fetchResp.arrayBuffer();
      if (arrBuf.byteLength === 0 || arrBuf.byteLength > MAX_IMAGE_BYTES) {
        throw new Error('Dung lượng ảnh từ đường dẫn không hợp lệ hoặc quá 6MB.');
      }
      return {
        base64Data: Buffer.from(arrBuf).toString('base64'),
        mimeType: rawContentType,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Vui lòng chọn hoặc tải lên một bức ảnh trước khi gọi AI.');
}

function normalizeCaptionPayload(rawText: string): CaptionResponsePayload {
  const parsed = JSON.parse(rawText) as Partial<Record<string, unknown>>;
  const title =
    typeof parsed.title === 'string' ? parsed.title.trim().slice(0, 120) : '';
  const story =
    typeof parsed.story === 'string' ? parsed.story.trim().slice(0, 2000) : '';
  const mood =
    typeof parsed.mood === 'string' && parsed.mood.trim()
      ? parsed.mood.trim().slice(0, 40)
      : 'Bình yên';
  const location =
    typeof parsed.location === 'string'
      ? parsed.location.trim().slice(0, 100)
      : '';
  const rawCategory =
    typeof parsed.category === 'string' ? parsed.category.trim() : '';
  const category: MomentCategory = VALID_CATEGORIES.includes(
    rawCategory as MomentCategory,
  )
    ? (rawCategory as MomentCategory)
    : 'Buổi sáng';

  if (!title || !story) {
    throw new Error('AI chưa trả về đủ tiêu đề và lời bình hợp lệ.');
  }

  return { title, story, mood, category, location };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set(
    [
      'https://dtkienstg.github.io',
      ...(process.env.CORS_ORIGIN || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ],
  );

  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.use(express.json({ limit: '8mb' }));

  app.get('/api/admin/status', async (req: Request, res: Response) => {
    try {
      const info = await adminAuth.getMode();
      const verified = adminAuth.verifyBearerHeader(req.headers.authorization);
      res.json({
        mode: info.mode,
        defaultUsername: info.defaultUsername,
        authenticated: Boolean(verified),
        username: verified?.sub ?? null,
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Không thể kiểm tra trạng thái quản trị.',
      });
    }
  });

  app.post('/api/admin/claim', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as { username?: unknown; password?: unknown };
      const result = await adminAuth.claimInitialAdmin(body.username, body.password);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.status(201).json({
        token: result.token,
        username: result.username,
        role: 'admin',
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Không thể thiết lập tài khoản quản trị.',
      });
    }
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as { username?: unknown; password?: unknown };
      const clientKey = req.ip || 'default';
      const result = await adminAuth.login(body.username, body.password, clientKey);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json({
        token: result.token,
        username: result.username,
        role: 'admin',
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error ? err.message : 'Không thể đăng nhập quản trị.',
      });
    }
  });

  app.get(
    '/api/admin/me',
    requireAdminAuth,
    (req: AuthenticatedAdminRequest, res: Response) => {
      res.json({
        authenticated: true,
        username: req.adminUser?.sub ?? 'admin',
        role: 'admin',
      });
    },
  );

  app.get('/api/archive', async (_req: Request, res: Response) => {
    try {
      const state = await archiveStore.readState();
      res.json(state);
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error ? err.message : 'Không thể tải dữ liệu lưu trữ.',
      });
    }
  });

  app.post(
    '/api/archive/moments',
    requireAdminAuth,
    async (req: AuthenticatedAdminRequest, res: Response) => {
      try {
        const body = (req.body ?? {}) as {
          id?: unknown;
          input?: MomentInput;
          baseline?: MomentItem | null;
        };
        const id = typeof body.id === 'string' ? body.id.trim() : '';
        if (!id || !body.input) {
          res.status(400).json({ error: 'Thiếu thông tin khoảnh khắc cần lưu.' });
          return;
        }
        const state = await archiveStore.upsertMoment(
          id,
          req.adminUser?.sub || 'admin',
          body.input,
          body.baseline ?? null,
        );
        res.status(201).json(state);
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error ? err.message : 'Không thể lưu khoảnh khắc.',
        });
      }
    },
  );

  app.put(
    '/api/archive/moments/:id',
    requireAdminAuth,
    async (req: AuthenticatedAdminRequest, res: Response) => {
      try {
        const id = String(req.params.id || '').trim();
        const body = (req.body ?? {}) as {
          input?: MomentInput;
          baseline?: MomentItem | null;
        };
        if (!id || !body.input) {
          res.status(400).json({ error: 'Thiếu dữ liệu cập nhật khoảnh khắc.' });
          return;
        }
        const state = await archiveStore.upsertMoment(
          id,
          req.adminUser?.sub || 'admin',
          body.input,
          body.baseline ?? null,
        );
        res.json(state);
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error ? err.message : 'Không thể cập nhật khoảnh khắc.',
        });
      }
    },
  );

  app.patch(
    '/api/archive/moments/:id/favorite',
    requireAdminAuth,
    async (req: AuthenticatedAdminRequest, res: Response) => {
      try {
        const id = String(req.params.id || '').trim();
        const body = (req.body ?? {}) as {
          isFavorite?: unknown;
          fallbackMoment?: MomentItem | null;
        };
        if (!id || typeof body.isFavorite !== 'boolean') {
          res.status(400).json({ error: 'Trạng thái yêu thích không hợp lệ.' });
          return;
        }
        const state = await archiveStore.toggleFavorite(
          id,
          body.isFavorite,
          body.fallbackMoment ?? null,
          req.adminUser?.sub || 'admin',
        );
        res.json(state);
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : 'Không thể cập nhật trạng thái yêu thích.',
        });
      }
    },
  );

  app.delete(
    '/api/archive/moments/:id',
    requireAdminAuth,
    async (req: AuthenticatedAdminRequest, res: Response) => {
      try {
        const id = String(req.params.id || '').trim();
        const state = await archiveStore.deleteMoment(id);
        res.json(state);
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error ? err.message : 'Không thể xóa khoảnh khắc.',
        });
      }
    },
  );

  app.put(
    '/api/archive/site-copy',
    requireAdminAuth,
    async (req: AuthenticatedAdminRequest, res: Response) => {
      try {
        const body = (req.body ?? {}) as { copy?: Partial<SiteCopy> };
        if (!body.copy || typeof body.copy !== 'object') {
          res.status(400).json({ error: 'Nội dung trang web không hợp lệ.' });
          return;
        }
        const state = await archiveStore.saveSiteCopy(body.copy);
        res.json(state);
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : 'Không thể lưu nội dung trang web.',
        });
      }
    },
  );

  app.delete(
    '/api/archive/site-copy',
    requireAdminAuth,
    async (_req: AuthenticatedAdminRequest, res: Response) => {
      try {
        const state = await archiveStore.resetSiteCopy();
        res.json(state);
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : 'Không thể khôi phục nội dung mặc định.',
        });
      }
    },
  );

  app.post('/api/generate-caption', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        imageDataUrl?: unknown;
        imageUrl?: unknown;
        hint?: unknown;
      };
      const { base64Data, mimeType } = await resolveImageToBase64(body);
      const hintText =
        typeof body.hint === 'string' ? body.hint.trim().slice(0, 200) : '';

      const ai = getGeminiClient();
      const promptLines = [
        'Hãy quan sát bức ảnh đời thường này và viết gợi ý lưu khoảnh khắc bằng tiếng Việt thật tự nhiên, tinh tế, giàu cảm xúc nhẹ nhàng như một trang nhật ký ảnh.',
        hintText ? `Gợi ý thêm từ người dùng: ${hintText}` : '',
        'Trả về JSON đúng theo schema yêu cầu:',
        '- title: Tiêu đề ngắn gọn, gợi hình (khoảng 6-14 từ, tối đa 100 ký tự).',
        '- story: Đoạn lời bình/caption đời thường giàu chất thơ và chân thực (2-3 câu, khoảng 35-90 từ).',
        '- mood: Một cảm xúc ngắn (ưu tiên: Bình yên, Ấm áp, Hoài niệm, Tĩnh lặng, Rộn ràng).',
        '- category: Bắt buộc chọn đúng 1 trong 5 giá trị: "Buổi sáng", "Phố phường", "Gia đình & Bạn bè", "Bữa cơm", "Du ngoạn".',
        '- location: Gợi ý bối cảnh/địa điểm ngắn gọn nhìn thấy trong ảnh (ví dụ: "Ban công đầy nắng", "Con hẻm nhỏ", "Bếp nhà ấm cúng", hoặc chuỗi rỗng nếu không rõ).',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: promptLines,
          },
        ],
        system_instruction:
          'Bạn là biên tập viên nhật ký ảnh đời thường tiếng Việt. Văn phong ấm áp, sâu lắng, giản dị, không sáo rỗng hay phóng đại.',
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              story: { type: 'string' },
              mood: { type: 'string' },
              category: {
                type: 'string',
                enum: [...VALID_CATEGORIES],
              },
              location: { type: 'string' },
            },
            required: ['title', 'story', 'mood', 'category', 'location'],
          },
        },
        store: false,
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        res.status(502).json({
          error: 'AI không trả về nội dung chú thích. Vui lòng thử lại.',
        });
        return;
      }

      const payload = normalizeCaptionPayload(rawOutput);
      res.json(payload);
    } catch (err) {
      const rawMessage =
        err instanceof Error
          ? err.message
          : 'Không thể tạo gợi ý caption từ AI lúc này.';

      if (rawMessage.includes('403') || rawMessage.includes('free tier is not available')) {
        res.status(403).json({
          error:
            'Tài khoản / dự án của GEMINI_API_KEY hiện chưa bật hạn mức hoặc gói trả phí cho Gemini API. Bạn vẫn có thể tự nhập tiêu đề hoặc kiểm tra lại gói API key trong Settings > Secrets.',
        });
        return;
      }

      if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'AI đang bận hoặc vượt giới hạn lượt gọi. Vui lòng thử lại sau ít phút.',
        });
        return;
      }

      const status =
        rawMessage.includes('GEMINI_API_KEY') || rawMessage.includes('AI ')
          ? 500
          : 400;
      res.status(status).json({ error: rawMessage });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
