import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SITE_COPY,
  SITE_COPY_LIMITS,
  sanitizeMarqueePhrases,
  sanitizeSiteCopy,
} from './siteCopy.ts';

test('sanitizeMarqueePhrases strips blanks, caps length, and falls back when empty', () => {
  const emptyResult = sanitizeMarqueePhrases(['   ', '']);
  assert.deepEqual(emptyResult, DEFAULT_SITE_COPY.marqueePhrases);

  const longPhrase = 'a'.repeat(120);
  const cleaned = sanitizeMarqueePhrases([
    '  Sáng sớm cà phê  ',
    '',
    longPhrase,
  ]);
  assert.equal(cleaned.length, 2);
  assert.equal(cleaned[0], 'Sáng sớm cà phê');
  assert.equal(cleaned[1].length, SITE_COPY_LIMITS.MARQUEE_PHRASE_MAX);
});

test('sanitizeSiteCopy trims custom copy and preserves defaults for blank fields', () => {
  const result = sanitizeSiteCopy({
    brandName: '  Nhật Ký Mùa Thu  ',
    heroTitle: '',
    marqueePhrases: ['Chiều mưa', 'Cà phê đá'],
  });

  assert.equal(result.brandName, 'Nhật Ký Mùa Thu');
  assert.equal(result.heroTitle, DEFAULT_SITE_COPY.heroTitle);
  assert.deepEqual(result.marqueePhrases, ['Chiều mưa', 'Cà phê đá']);
});
