import type { SiteCopy } from '../types/siteCopy';

export const SITE_COPY_STORAGE_KEY = 'nep_song_site_copy_v1';

export const SITE_COPY_LIMITS = {
  SHORT_TEXT_MAX: 80,
  TITLE_MAX: 160,
  BODY_MAX: 600,
  MARQUEE_PHRASE_MAX: 80,
  MARQUEE_COUNT_MAX: 16,
} as const;

export const DEFAULT_SITE_COPY: SiteCopy = {
  brandName: 'Nếp Sống',
  heroKicker: 'Nhật ký hình ảnh cá nhân',
  heroTitle: 'Những mảnh ghép bình dị của ngày hôm qua.',
  heroSubtitle:
    'Một góc lưu trữ yên tĩnh cho ly cà phê sớm, con hẻm sau mưa, bữa cơm nhà ấm áp và những buổi chiều đáng nhớ trước khi chúng trôi vào quên lãng.',
  welcomeEyebrow: 'Chào mừng đến với',
  welcomeTitle: 'Nếp Sống',
  welcomeSubtitle: 'Sổ Ảnh Đời Thường',
  welcomeBody:
    'Tận hưởng những phút giây tĩnh lặng và lưu giữ từng khoảnh khắc đời thường bình dị: ánh nắng đầu ngày, con hẻm quen sau cơn mưa, mâm cơm gia đình ấm nóng hay những chuyến đi xa. Dù ngày trôi nhanh đến đâu, nơi đây luôn giữ lại trọn vẹn nhịp thở nhẹ nhàng của riêng bạn.',
  welcomeCta: 'Khám phá thư viện',
  marqueePhrases: [
    'Buổi sáng bình yên',
    'Phố phường sau mưa',
    'Bữa cơm gia đình',
    'Những chuyến du ngoạn',
    'Nhật ký đời thường',
    'Khoảnh khắc đáng nhớ',
  ],
  galleryKicker: 'Kho lưu trữ hình ảnh',
  galleryTitleEditorial: 'Tạp chí khoảnh khắc',
  galleryTitleGrid: 'Thư viện khoảnh khắc',
  galleryTitleTimeline: 'Dòng thời gian',
  themesKicker: 'Phân loại ký ức',
  themesTitle: 'Chủ đề đời thường',
  themesSubtitle:
    'Chọn một chủ đề để xem lại toàn bộ những khung hình và dòng ghi chép cùng nhịp điệu.',
  aboutKicker: 'Về không gian này',
  aboutTitle: 'Lưu giữ những điều nhỏ bé trước khi chúng trở thành kỷ niệm.',
  aboutParagraph1:
    'Nếp Sống được thiết kế như một cuốn sổ ảnh tĩnh lặng, không thuật toán gây nhiễu, không bảng tin ồn ào. Mọi tấm ảnh và ghi chép đều thuộc về riêng bạn — dễ dàng tìm lại theo tháng năm, địa điểm hoặc cảm xúc từng ngày.',
  aboutParagraph2:
    'Bạn có thể sử dụng ngay trên trình duyệt hoặc đăng nhập tài khoản Google để đồng bộ toàn bộ khoảnh khắc lên đám mây an toàn.',
  footerLeft: 'Nếp Sống · Nhật ký khoảnh khắc đời thường',
  footerRight: '© 2026 Lưu trữ cá nhân',
};

function sanitizeField(
  raw: unknown,
  fallback: string,
  maxLength: number,
): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLength);
}

export function sanitizeMarqueePhrases(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [...DEFAULT_SITE_COPY.marqueePhrases];
  }
  const cleaned = raw
    .map((item) =>
      typeof item === 'string'
        ? item.trim().slice(0, SITE_COPY_LIMITS.MARQUEE_PHRASE_MAX)
        : '',
    )
    .filter((item) => item.length > 0)
    .slice(0, SITE_COPY_LIMITS.MARQUEE_COUNT_MAX);

  if (cleaned.length === 0) {
    return [...DEFAULT_SITE_COPY.marqueePhrases];
  }
  return cleaned;
}

export function sanitizeSiteCopy(raw: Partial<SiteCopy> | null | undefined): SiteCopy {
  const input = raw ?? {};
  return {
    brandName: sanitizeField(
      input.brandName,
      DEFAULT_SITE_COPY.brandName,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    heroKicker: sanitizeField(
      input.heroKicker,
      DEFAULT_SITE_COPY.heroKicker,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    heroTitle: sanitizeField(
      input.heroTitle,
      DEFAULT_SITE_COPY.heroTitle,
      SITE_COPY_LIMITS.TITLE_MAX,
    ),
    heroSubtitle: sanitizeField(
      input.heroSubtitle,
      DEFAULT_SITE_COPY.heroSubtitle,
      SITE_COPY_LIMITS.BODY_MAX,
    ),
    welcomeEyebrow: sanitizeField(
      input.welcomeEyebrow,
      DEFAULT_SITE_COPY.welcomeEyebrow,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    welcomeTitle: sanitizeField(
      input.welcomeTitle,
      DEFAULT_SITE_COPY.welcomeTitle,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    welcomeSubtitle: sanitizeField(
      input.welcomeSubtitle,
      DEFAULT_SITE_COPY.welcomeSubtitle,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    welcomeBody: sanitizeField(
      input.welcomeBody,
      DEFAULT_SITE_COPY.welcomeBody,
      SITE_COPY_LIMITS.BODY_MAX,
    ),
    welcomeCta: sanitizeField(
      input.welcomeCta,
      DEFAULT_SITE_COPY.welcomeCta,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    marqueePhrases: sanitizeMarqueePhrases(input.marqueePhrases),
    galleryKicker: sanitizeField(
      input.galleryKicker,
      DEFAULT_SITE_COPY.galleryKicker,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    galleryTitleEditorial: sanitizeField(
      input.galleryTitleEditorial,
      DEFAULT_SITE_COPY.galleryTitleEditorial,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    galleryTitleGrid: sanitizeField(
      input.galleryTitleGrid,
      DEFAULT_SITE_COPY.galleryTitleGrid,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    galleryTitleTimeline: sanitizeField(
      input.galleryTitleTimeline,
      DEFAULT_SITE_COPY.galleryTitleTimeline,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    themesKicker: sanitizeField(
      input.themesKicker,
      DEFAULT_SITE_COPY.themesKicker,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    themesTitle: sanitizeField(
      input.themesTitle,
      DEFAULT_SITE_COPY.themesTitle,
      SITE_COPY_LIMITS.TITLE_MAX,
    ),
    themesSubtitle: sanitizeField(
      input.themesSubtitle,
      DEFAULT_SITE_COPY.themesSubtitle,
      SITE_COPY_LIMITS.BODY_MAX,
    ),
    aboutKicker: sanitizeField(
      input.aboutKicker,
      DEFAULT_SITE_COPY.aboutKicker,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
    aboutTitle: sanitizeField(
      input.aboutTitle,
      DEFAULT_SITE_COPY.aboutTitle,
      SITE_COPY_LIMITS.TITLE_MAX,
    ),
    aboutParagraph1: sanitizeField(
      input.aboutParagraph1,
      DEFAULT_SITE_COPY.aboutParagraph1,
      SITE_COPY_LIMITS.BODY_MAX,
    ),
    aboutParagraph2: sanitizeField(
      input.aboutParagraph2,
      DEFAULT_SITE_COPY.aboutParagraph2,
      SITE_COPY_LIMITS.BODY_MAX,
    ),
    footerLeft: sanitizeField(
      input.footerLeft,
      DEFAULT_SITE_COPY.footerLeft,
      SITE_COPY_LIMITS.TITLE_MAX,
    ),
    footerRight: sanitizeField(
      input.footerRight,
      DEFAULT_SITE_COPY.footerRight,
      SITE_COPY_LIMITS.SHORT_TEXT_MAX,
    ),
  };
}

export function loadLocalSiteCopy(): SiteCopy {
  try {
    const raw = localStorage.getItem(SITE_COPY_STORAGE_KEY);
    if (!raw) return sanitizeSiteCopy(DEFAULT_SITE_COPY);
    const parsed = JSON.parse(raw) as Partial<SiteCopy>;
    return sanitizeSiteCopy(parsed);
  } catch {
    return sanitizeSiteCopy(DEFAULT_SITE_COPY);
  }
}

export function saveLocalSiteCopy(copy: SiteCopy): SiteCopy {
  const clean = sanitizeSiteCopy(copy);
  try {
    localStorage.setItem(SITE_COPY_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore quota errors
  }
  return clean;
}

export function resetLocalSiteCopy(): SiteCopy {
  const clean = sanitizeSiteCopy(DEFAULT_SITE_COPY);
  try {
    localStorage.removeItem(SITE_COPY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return clean;
}
