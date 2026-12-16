import type {
  ArchiveStats,
  MomentAspectRatio,
  MomentCategory,
  MomentFilterOptions,
  MomentInput,
  MomentItem,
  MonthGroup,
  ValidationErrors,
} from '../types/moment';

export const MOMENT_CATEGORIES: readonly MomentCategory[] = [
  'Buổi sáng',
  'Phố phường',
  'Gia đình & Bạn bè',
  'Bữa cơm',
  'Du ngoạn',
] as const;

export const MOMENT_ASPECT_RATIOS: readonly MomentAspectRatio[] = [
  '16:9',
  '4:3',
  '3:4',
  '1:1',
] as const;

export const MOOD_SUGGESTIONS: readonly string[] = [
  'Bình yên',
  'Ấm áp',
  'Hoài niệm',
  'Tĩnh lặng',
  'Rộn ràng',
] as const;

export const MOMENT_CONSTRAINTS = {
  TITLE_MAX_LENGTH: 120,
  STORY_MAX_LENGTH: 2000,
  LOCATION_MAX_LENGTH: 100,
  MOOD_MAX_LENGTH: 40,
  IMAGE_URL_MAX_LENGTH: 600,
  LOCAL_MEDIA_KEY_MAX_LENGTH: 128,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
} as const;

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateMomentId(): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `m_${Date.now()}_${random}`;
}

export function sanitizeMomentInput(input: MomentInput): MomentInput {
  return {
    title: input.title.trim().slice(0, MOMENT_CONSTRAINTS.TITLE_MAX_LENGTH),
    story: input.story.trim().slice(0, MOMENT_CONSTRAINTS.STORY_MAX_LENGTH),
    date: input.date.trim(),
    category: input.category,
    location: input.location.trim().slice(0, MOMENT_CONSTRAINTS.LOCATION_MAX_LENGTH),
    mood: input.mood.trim().slice(0, MOMENT_CONSTRAINTS.MOOD_MAX_LENGTH),
    imageUrl: input.imageUrl.trim().slice(0, MOMENT_CONSTRAINTS.IMAGE_URL_MAX_LENGTH),
    localMediaKey: input.localMediaKey.trim().slice(0, MOMENT_CONSTRAINTS.LOCAL_MEDIA_KEY_MAX_LENGTH),
    aspectRatio: MOMENT_ASPECT_RATIOS.includes(input.aspectRatio) ? input.aspectRatio : '4:3',
    isFavorite: Boolean(input.isFavorite),
  };
}

export function validateMomentInput(input: MomentInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const title = input.title.trim();
  const story = input.story.trim();
  const date = input.date.trim();
  const location = input.location.trim();
  const mood = input.mood.trim();
  const imageUrl = input.imageUrl.trim();

  if (!title) {
    errors.title = 'Vui lòng nhập tiêu đề cho khoảnh khắc.';
  } else if (title.length > MOMENT_CONSTRAINTS.TITLE_MAX_LENGTH) {
    errors.title = `Tiêu đề tối đa ${MOMENT_CONSTRAINTS.TITLE_MAX_LENGTH} ký tự.`;
  }

  if (!story) {
    errors.story = 'Vui lòng ghi lại đôi dòng câu chuyện hoặc cảm nghĩ.';
  } else if (story.length > MOMENT_CONSTRAINTS.STORY_MAX_LENGTH) {
    errors.story = `Câu chuyện tối đa ${MOMENT_CONSTRAINTS.STORY_MAX_LENGTH} ký tự.`;
  }

  if (!MOMENT_CONSTRAINTS.DATE_PATTERN.test(date)) {
    errors.date = 'Ngày không hợp lệ (định dạng YYYY-MM-DD).';
  }

  if (!MOMENT_CATEGORIES.includes(input.category)) {
    errors.category = 'Vui lòng chọn chủ đề hợp lệ.';
  }

  if (location.length > MOMENT_CONSTRAINTS.LOCATION_MAX_LENGTH) {
    errors.location = `Địa điểm tối đa ${MOMENT_CONSTRAINTS.LOCATION_MAX_LENGTH} ký tự.`;
  }

  if (mood.length > MOMENT_CONSTRAINTS.MOOD_MAX_LENGTH) {
    errors.mood = `Cảm xúc tối đa ${MOMENT_CONSTRAINTS.MOOD_MAX_LENGTH} ký tự.`;
  }

  if (imageUrl.length > MOMENT_CONSTRAINTS.IMAGE_URL_MAX_LENGTH) {
    errors.imageUrl = `Đường dẫn ảnh tối đa ${MOMENT_CONSTRAINTS.IMAGE_URL_MAX_LENGTH} ký tự.`;
  } else if (imageUrl && !isSafeImageUrl(imageUrl)) {
    errors.imageUrl = 'Đường dẫn ảnh phải bắt đầu bằng https://, http:// hoặc /src/assets/.';
  }

  return errors;
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sortMomentsDescending(moments: readonly MomentItem[]): MomentItem[] {
  return [...moments].sort((a, b) => {
    const dateDiff = b.date.localeCompare(a.date);
    if (dateDiff !== 0) return dateDiff;
    return b.createdAtMs - a.createdAtMs;
  });
}

export function filterMoments(
  moments: readonly MomentItem[],
  options: MomentFilterOptions,
): MomentItem[] {
  const queryText = options.searchQuery.trim().toLowerCase();

  const filtered = moments.filter((item) => {
    if (options.category !== 'Tất cả' && item.category !== options.category) {
      return false;
    }
    if (options.favoritesOnly && !item.isFavorite) {
      return false;
    }
    if (!queryText) {
      return true;
    }
    const searchable = [
      item.title,
      item.story,
      item.location,
      item.mood,
      item.category,
      item.date,
    ]
      .join(' ')
      .toLowerCase();
    return searchable.includes(queryText);
  });

  return sortMomentsDescending(filtered);
}

export function formatVietnameseDate(isoDate: string): string {
  if (!MOMENT_CONSTRAINTS.DATE_PATTERN.test(isoDate)) {
    return isoDate;
  }
  const [year, month, day] = isoDate.split('-');
  return `${day} Th${Number(month)}, ${year}`;
}

export function formatVietnameseMonthHeading(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const monthNum = Number(month);
  if (!year || Number.isNaN(monthNum)) return monthKey;
  return `Tháng ${monthNum}, ${year}`;
}

export function groupMomentsByMonth(moments: readonly MomentItem[]): MonthGroup[] {
  const sorted = sortMomentsDescending(moments);
  const groups = new Map<string, MomentItem[]>();

  for (const item of sorted) {
    const monthKey = item.date.slice(0, 7);
    const bucket = groups.get(monthKey);
    if (bucket) {
      bucket.push(item);
    } else {
      groups.set(monthKey, [item]);
    }
  }

  return Array.from(groups.entries()).map(([monthKey, items]) => ({
    monthKey,
    label: formatVietnameseMonthHeading(monthKey),
    items,
  }));
}

export function computeArchiveStats(moments: readonly MomentItem[]): ArchiveStats {
  const totalMoments = moments.length;
  const favoriteCount = moments.filter((m) => m.isFavorite).length;
  const locationSet = new Set(
    moments
      .map((m) => m.location.trim().toLowerCase())
      .filter((loc) => loc.length > 0),
  );

  const years = moments
    .map((m) => Number(m.date.slice(0, 4)))
    .filter((y) => !Number.isNaN(y) && y > 1900);

  let activeYearRange = '2026';
  if (years.length > 0) {
    const minYear = Math.min(...years);
    const maxYear = Math.max(...years);
    activeYearRange = minYear === maxYear ? `${maxYear}` : `${minYear}–${maxYear}`;
  }

  return {
    totalMoments,
    favoriteCount,
    uniqueLocations: locationSet.size,
    activeYearRange,
  };
}

export function getCategoryCounts(
  moments: readonly MomentItem[],
): Record<MomentCategory, number> {
  const counts: Record<MomentCategory, number> = {
    'Buổi sáng': 0,
    'Phố phường': 0,
    'Gia đình & Bạn bè': 0,
    'Bữa cơm': 0,
    'Du ngoạn': 0,
  };
  for (const m of moments) {
    if (m.category in counts) {
      counts[m.category] += 1;
    }
  }
  return counts;
}

export interface CategoryStat {
  category: MomentCategory;
  count: number;
  percentage: number;
}

export interface MoodStat {
  mood: string;
  count: number;
  percentage: number;
}

export interface MonthlyActivityPoint {
  monthKey: string;
  shortLabel: string;
  count: number;
}

export interface DashboardMetrics {
  totalMoments: number;
  favoriteCount: number;
  favoriteRate: number;
  averageWords: number;
  latestDateLabel: string;
  categoryBreakdown: CategoryStat[];
  moodBreakdown: MoodStat[];
  monthlyActivity: MonthlyActivityPoint[];
}

export function computeDashboardMetrics(
  moments: readonly MomentItem[],
): DashboardMetrics {
  const totalMoments = moments.length;
  const favoriteCount = moments.filter((m) => m.isFavorite).length;
  const favoriteRate =
    totalMoments > 0 ? Math.round((favoriteCount / totalMoments) * 100) : 0;

  const totalWords = moments.reduce((sum, m) => {
    const words = m.story.trim().split(/\s+/).filter(Boolean).length;
    return sum + words;
  }, 0);
  const averageWords = totalMoments > 0 ? Math.round(totalWords / totalMoments) : 0;

  const sorted = sortMomentsDescending(moments);
  const latestDateLabel =
    sorted.length > 0 ? formatVietnameseDate(sorted[0].date) : 'Chưa có';

  const catCounts = getCategoryCounts(moments);
  const categoryBreakdown: CategoryStat[] = MOMENT_CATEGORIES.map((category) => {
    const count = catCounts[category];
    const percentage =
      totalMoments > 0 ? Math.round((count / totalMoments) * 100) : 0;
    return { category, count, percentage };
  });

  const moodMap = new Map<string, number>();
  for (const m of moments) {
    const moodName = m.mood.trim() || 'Khác';
    moodMap.set(moodName, (moodMap.get(moodName) ?? 0) + 1);
  }
  const moodBreakdown: MoodStat[] = Array.from(moodMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([mood, count]) => ({
      mood,
      count,
      percentage: totalMoments > 0 ? Math.round((count / totalMoments) * 100) : 0,
    }));

  const monthMap = new Map<string, number>();
  for (const m of sorted) {
    const monthKey = m.date.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(monthKey)) {
      monthMap.set(monthKey, (monthMap.get(monthKey) ?? 0) + 1);
    }
  }
  const monthlyActivity: MonthlyActivityPoint[] = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-6)
    .map(([monthKey, count]) => {
      const [year, month] = monthKey.split('-');
      return {
        monthKey,
        shortLabel: `T${Number(month)}/${year.slice(2)}`,
        count,
      };
    });

  return {
    totalMoments,
    favoriteCount,
    favoriteRate,
    averageWords,
    latestDateLabel,
    categoryBreakdown,
    moodBreakdown,
    monthlyActivity,
  };
}

