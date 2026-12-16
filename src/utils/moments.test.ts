import test from 'node:test';
import assert from 'node:assert/strict';
import type { MomentInput, MomentItem } from '../types/moment';
import {
  computeArchiveStats,
  computeDashboardMetrics,
  filterMoments,
  formatVietnameseDate,
  getCategoryCounts,
  groupMomentsByMonth,
  sanitizeMomentInput,
  validateMomentInput,
} from './moments';

const sampleMoments: MomentItem[] = [
  {
    id: 'm1',
    uid: 'local',
    title: 'Cà phê sáng ban công',
    story: 'Ánh nắng đầu ngày qua tán dương xỉ.',
    date: '2026-12-12',
    category: 'Buổi sáng',
    location: 'Quận 3, TP.HCM',
    mood: 'Bình yên',
    imageUrl: '/src/assets/images/hero_morning_coffee_1797343109672.jpg',
    localMediaKey: '',
    aspectRatio: '16:9',
    isFavorite: true,
    createdAtMs: 1000,
    updatedAtMs: 1000,
  },
  {
    id: 'm2',
    uid: 'local',
    title: 'Hẻm nhỏ sau cơn mưa',
    story: 'Đèn lồng vàng phản chiếu trên mặt đá ướt.',
    date: '2026-12-05',
    category: 'Phố phường',
    location: 'Hội An',
    mood: 'Hoài niệm',
    imageUrl: '/src/assets/images/moment_street_rain_1797343108414.jpg',
    localMediaKey: '',
    aspectRatio: '3:4',
    isFavorite: false,
    createdAtMs: 900,
    updatedAtMs: 900,
  },
  {
    id: 'm3',
    uid: 'local',
    title: 'Bữa cơm tối sum vầy',
    story: 'Nồi cá kho tộ nóng hổi giữa bàn gỗ.',
    date: '2026-11-21',
    category: 'Bữa cơm',
    location: 'Quận 3, TP.HCM',
    mood: 'Ấm áp',
    imageUrl: '/src/assets/images/moment_family_dinner_1797343108886.jpg',
    localMediaKey: '',
    aspectRatio: '4:3',
    isFavorite: true,
    createdAtMs: 800,
    updatedAtMs: 800,
  },
];

test('validateMomentInput rejects empty required title and story', () => {
  const input: MomentInput = {
    title: '   ',
    story: '',
    date: '2026-12-15',
    category: 'Buổi sáng',
    location: '',
    mood: '',
    imageUrl: '',
    localMediaKey: '',
    aspectRatio: '4:3',
    isFavorite: false,
  };
  const errors = validateMomentInput(input);
  assert.ok(errors.title);
  assert.ok(errors.story);
  assert.equal(errors.date, undefined);
});

test('validateMomentInput rejects unsafe javascript URLs and invalid dates', () => {
  const input: MomentInput = {
    title: 'Khoảnh khắc thử nghiệm',
    story: 'Nội dung hợp lệ',
    date: '15/12/2026',
    category: 'Du ngoạn',
    location: 'Đà Lạt',
    mood: 'Bình yên',
    imageUrl: 'javascript:alert(1)',
    localMediaKey: '',
    aspectRatio: '4:3',
    isFavorite: false,
  };
  const errors = validateMomentInput(input);
  assert.ok(errors.date);
  assert.ok(errors.imageUrl);
});

test('sanitizeMomentInput trims and enforces blueprint max lengths', () => {
  const longTitle = 'A'.repeat(160);
  const cleaned = sanitizeMomentInput({
    title: `  ${longTitle}  `,
    story: '  Câu chuyện ngắn  ',
    date: '2026-12-15',
    category: 'Buổi sáng',
    location: '  Hà Nội  ',
    mood: '  Tĩnh lặng  ',
    imageUrl: '',
    localMediaKey: '',
    aspectRatio: '16:9',
    isFavorite: true,
  });
  assert.equal(cleaned.title.length, 120);
  assert.equal(cleaned.story, 'Câu chuyện ngắn');
  assert.equal(cleaned.location, 'Hà Nội');
});

test('filterMoments filters by category, favorite flag, and search query', () => {
  const byCategory = filterMoments(sampleMoments, {
    category: 'Phố phường',
    searchQuery: '',
    favoritesOnly: false,
  });
  assert.equal(byCategory.length, 1);
  assert.equal(byCategory[0].id, 'm2');

  const byFavorites = filterMoments(sampleMoments, {
    category: 'Tất cả',
    searchQuery: '',
    favoritesOnly: true,
  });
  assert.equal(byFavorites.length, 2);

  const bySearch = filterMoments(sampleMoments, {
    category: 'Tất cả',
    searchQuery: 'cơm tối',
    favoritesOnly: false,
  });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].id, 'm3');
});

test('groupMomentsByMonth groups descending by month key', () => {
  const groups = groupMomentsByMonth(sampleMoments);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].monthKey, '2026-12');
  assert.equal(groups[0].label, 'Tháng 12, 2026');
  assert.equal(groups[0].items.length, 2);
  assert.equal(groups[1].monthKey, '2026-11');
  assert.equal(groups[1].items.length, 1);
});

test('computeArchiveStats deduplicates locations case-insensitively and counts favorites', () => {
  const stats = computeArchiveStats(sampleMoments);
  assert.equal(stats.totalMoments, 3);
  assert.equal(stats.favoriteCount, 2);
  assert.equal(stats.uniqueLocations, 2);
  assert.equal(stats.activeYearRange, '2026');
});

test('getCategoryCounts and formatVietnameseDate format accurately', () => {
  const counts = getCategoryCounts(sampleMoments);
  assert.equal(counts['Buổi sáng'], 1);
  assert.equal(counts['Phố phường'], 1);
  assert.equal(counts['Bữa cơm'], 1);
  assert.equal(counts['Du ngoạn'], 0);
  assert.equal(formatVietnameseDate('2026-12-05'), '05 Th12, 2026');
});

test('computeDashboardMetrics calculates rates, mood breakdown, and chronological monthly activity', () => {
  const metrics = computeDashboardMetrics(sampleMoments);
  assert.equal(metrics.totalMoments, 3);
  assert.equal(metrics.favoriteCount, 2);
  assert.equal(metrics.favoriteRate, 67);
  assert.ok(metrics.averageWords > 0);
  assert.equal(metrics.latestDateLabel, '12 Th12, 2026');
  assert.equal(metrics.categoryBreakdown.length, 5);
  assert.equal(metrics.moodBreakdown.length, 3);
  assert.equal(metrics.monthlyActivity.length, 2);
  assert.equal(metrics.monthlyActivity[0].monthKey, '2026-11');
  assert.equal(metrics.monthlyActivity[1].monthKey, '2026-12');
});
