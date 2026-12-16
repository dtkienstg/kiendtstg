import assert from 'node:assert/strict';
import test from 'node:test';
import type { MomentItem } from '../types/moment.ts';
import { DEFAULT_SITE_COPY } from '../utils/siteCopy.ts';
import {
  EMPTY_ARCHIVE_OVERLAY,
  mergePublicMoments,
  resolveActiveSiteCopy,
} from './archiveMerge.ts';

function makeMoment(overrides: Partial<MomentItem> = {}): MomentItem {
  return {
    id: 'm_1',
    uid: 'owner',
    title: 'Buổi sáng yên bình',
    story: 'Nắng sớm bên hiên nhà.',
    date: '2026-12-10',
    category: 'Buổi sáng',
    location: 'Ban công',
    mood: 'Bình yên',
    imageUrl: '',
    localMediaKey: '',
    aspectRatio: '4:3',
    isFavorite: false,
    createdAtMs: 1000,
    updatedAtMs: 1000,
    ...overrides,
  };
}

test('mergePublicMoments merges seed, firestore, and server overlay cleanly', () => {
  const seed = [makeMoment({ id: 'seed_1', title: 'Mẫu 1', updatedAtMs: 100 })];

  // Unauthenticated visitor before firestore docs: sees seed
  const visitorDefault = mergePublicMoments([], seed, EMPTY_ARCHIVE_OVERLAY, true, false);
  assert.equal(visitorDefault.length, 1);
  assert.equal(visitorDefault[0].id, 'seed_1');

  // Admin creates a moment on server while firestore is empty
  const withOverlay = mergePublicMoments(
    [],
    seed,
    {
      upsertedMoments: [
        makeMoment({ id: 'admin_2', title: 'Khoảnh khắc mới', date: '2026-12-15', updatedAtMs: 500 }),
      ],
      deletedMomentIds: [],
      siteCopy: null,
      updatedAtMs: 500,
    },
    true,
    false,
  );
  assert.equal(withOverlay.length, 2);
  assert.equal(withOverlay[0].id, 'admin_2');

  // Admin deletes seed_1
  const withDeletion = mergePublicMoments(
    [],
    seed,
    {
      upsertedMoments: [
        makeMoment({ id: 'admin_2', title: 'Khoảnh khắc mới', date: '2026-12-15', updatedAtMs: 500 }),
      ],
      deletedMomentIds: ['seed_1'],
      siteCopy: null,
      updatedAtMs: 600,
    },
    true,
    false,
  );
  assert.equal(withDeletion.length, 1);
  assert.equal(withDeletion[0].id, 'admin_2');
});

test('resolveActiveSiteCopy prefers server overlay over firestore and default', () => {
  const firestoreCopy = { ...DEFAULT_SITE_COPY, brandName: 'Firestore Brand' };
  const overlayCopy = { ...DEFAULT_SITE_COPY, brandName: 'Admin Brand' };

  assert.equal(
    resolveActiveSiteCopy(firestoreCopy, overlayCopy, DEFAULT_SITE_COPY).brandName,
    'Admin Brand',
  );
  assert.equal(
    resolveActiveSiteCopy(firestoreCopy, null, DEFAULT_SITE_COPY).brandName,
    'Firestore Brand',
  );
  assert.equal(
    resolveActiveSiteCopy(null, null, DEFAULT_SITE_COPY).brandName,
    DEFAULT_SITE_COPY.brandName,
  );
});
