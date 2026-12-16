import type { MomentCategory } from '../types/moment';

interface BotanicalOrnamentProps {
  category?: MomentCategory | 'crest';
  className?: string;
}

export function BotanicalOrnament({
  category = 'crest',
  className = 'w-11 h-11 text-[#64748B]',
}: BotanicalOrnamentProps) {
  if (category === 'Buổi sáng') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="M16 30h24v10a12 12 0 0 1-24 0V30Z" />
        <path d="M40 32h5a4.5 4.5 0 0 1 0 9h-5" />
        <path d="M12 46h32" />
        <path d="M23 23c-1.5-2.5 1.5-4.5 0-7" />
        <path d="M30 22c-1.5-2.5 1.5-4.5 0-7" />
        <circle cx="48" cy="18" r="3.5" />
      </svg>
    );
  }

  if (category === 'Phố phường') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <circle cx="18" cy="43" r="9" />
        <circle cx="46" cy="43" r="9" />
        <path d="M18 43l11-16h11l6 16" />
        <path d="M29 27l-5-6h-5" />
        <path d="M38 27l2-6h4" />
        <path d="M29 43l9-16" />
      </svg>
    );
  }

  if (category === 'Bữa cơm') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="M14 34h36c0 10-7.5 17-18 17S14 44 14 34Z" />
        <path d="M22 51h20" />
        <path d="M26 28l18-13" />
        <path d="M32 28l16-9" />
        <path d="M21 26c0-4 3-7 7-7" />
      </svg>
    );
  }

  if (category === 'Du ngoạn') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="M10 47L26 23l10 14 7-9 11 19H10Z" />
        <circle cx="45" cy="18" r="5" />
        <path d="M14 52h36" />
      </svg>
    );
  }

  if (category === 'Gia đình & Bạn bè') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <circle cx="24" cy="24" r="6" />
        <circle cx="41" cy="26" r="5" />
        <path d="M13 46c0-6.5 4.9-11 11-11s11 4.5 11 11" />
        <path d="M34 46c.6-5.2 4.4-9 9-9 4.9 0 8.5 3.8 8.5 9" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="4" width="24" height="24" rx="6" />
      <path d="M10 16h12" />
      <path d="M16 10v12" />
      <circle cx="16" cy="16" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}
