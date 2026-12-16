import assert from 'node:assert/strict';
import test from 'node:test';
import { isSiteOwnerUser, SITE_OWNER_EMAIL } from './ownerAuth.ts';

test('isSiteOwnerUser rejects null, unverified, or non-owner emails', () => {
  assert.equal(isSiteOwnerUser(null), false);
  assert.equal(isSiteOwnerUser(undefined), false);
  assert.equal(
    isSiteOwnerUser({
      uid: 'u1',
      email: SITE_OWNER_EMAIL,
      emailVerified: false,
    }),
    false,
  );
  assert.equal(
    isSiteOwnerUser({
      uid: 'u2',
      email: 'visitor@gmail.com',
      emailVerified: true,
    }),
    false,
  );
});

test('isSiteOwnerUser accepts verified site owner email regardless of casing or whitespace', () => {
  assert.equal(
    isSiteOwnerUser({
      uid: 'owner-1',
      email: SITE_OWNER_EMAIL,
      emailVerified: true,
    }),
    true,
  );
  assert.equal(
    isSiteOwnerUser({
      uid: 'owner-1',
      email: `  ${SITE_OWNER_EMAIL.toUpperCase()}  `,
      emailVerified: true,
    }),
    true,
  );
});
