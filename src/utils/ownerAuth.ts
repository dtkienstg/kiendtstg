export const SITE_OWNER_EMAIL = 'kienm3525002@gstudent.ctu.edu.vn';

export interface AuthUserLike {
  uid?: string | null;
  email?: string | null;
  emailVerified?: boolean | null;
}

export function isSiteOwnerUser(
  user: AuthUserLike | null | undefined,
): boolean {
  if (!user) return false;
  if (user.emailVerified !== true) return false;
  if (typeof user.email !== 'string') return false;
  return user.email.trim().toLowerCase() === SITE_OWNER_EMAIL.toLowerCase();
}

export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|FB_IAB|Messenger|Instagram|Zalo|Line\/|MicroMessenger|TikTok|BytedanceWebview|;\s*wv\)/i.test(
    ua,
  );
}
