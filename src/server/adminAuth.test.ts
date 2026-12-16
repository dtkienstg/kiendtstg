import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  AdminAuthManager,
  signAdminToken,
  verifyAdminToken,
} from './adminAuth.ts';

test('AdminAuthManager supports first-run claim, locks re-claim, and verifies login', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nep-song-auth-'));
  try {
    const manager = new AdminAuthManager({
      dataDir: tempDir,
      sessionSecret: 'test-session-secret-123',
    });

    const initial = await manager.getMode();
    assert.equal(initial.mode, 'setup_required');
    assert.equal(initial.defaultUsername, 'admin');

    const weakClaim = await manager.claimInitialAdmin('admin', '123');
    assert.equal(weakClaim.ok, false);

    const claimOk = await manager.claimInitialAdmin('admin', 'MyStrongPass@99');
    assert.equal(claimOk.ok, true);
    if (!claimOk.ok) return;
    assert.equal(claimOk.username, 'admin');

    const verified = manager.verifyBearerHeader(`Bearer ${claimOk.token}`);
    assert.equal(verified?.sub, 'admin');
    assert.equal(verified?.role, 'admin');

    const secondClaim = await manager.claimInitialAdmin('admin', 'AnotherPass@99');
    assert.equal(secondClaim.ok, false);
    if (!secondClaim.ok) {
      assert.equal(secondClaim.status, 409);
    }

    const afterClaim = await manager.getMode();
    assert.equal(afterClaim.mode, 'claimed');

    const wrongLogin = await manager.login('admin', 'WrongPass@99', 'ip-1');
    assert.equal(wrongLogin.ok, false);
    if (!wrongLogin.ok) {
      assert.equal(wrongLogin.status, 401);
    }

    const goodLogin = await manager.login('admin', 'MyStrongPass@99', 'ip-1');
    assert.equal(goodLogin.ok, true);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test('AdminAuthManager envPassword overrides claimed credential and enforces rate limiting', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nep-song-env-'));
  try {
    const manager = new AdminAuthManager({
      dataDir: tempDir,
      envUsername: 'admin',
      envPassword: 'ConfiguredSecretPassword1',
      sessionSecret: 'test-session-secret-456',
    });

    const mode = await manager.getMode();
    assert.equal(mode.mode, 'configured');

    const claimBlocked = await manager.claimInitialAdmin('admin', 'OtherPass123');
    assert.equal(claimBlocked.ok, false);

    const okLogin = await manager.login('admin', 'ConfiguredSecretPassword1', 'ip-2');
    assert.equal(okLogin.ok, true);

    for (let i = 0; i < 10; i++) {
      const fail = await manager.login('admin', 'bad', 'ip-3');
      assert.equal(fail.ok, false);
    }
    const limited = await manager.login('admin', 'ConfiguredSecretPassword1', 'ip-3');
    assert.equal(limited.ok, false);
    if (!limited.ok) {
      assert.equal(limited.status, 429);
    }
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test('verifyAdminToken rejects tampered and expired tokens', () => {
  const secret = 'signing-secret-xyz';
  const now = 1_700_000_000_000;
  const token = signAdminToken('admin', secret, now);
  assert.equal(verifyAdminToken(token, secret, now + 1000)?.sub, 'admin');
  assert.equal(verifyAdminToken(`${token}tamper`, secret, now + 1000), null);
  assert.equal(verifyAdminToken(token, 'wrong-secret', now + 1000), null);
  assert.equal(verifyAdminToken(token, secret, now + 13 * 60 * 60 * 1000), null);
});
