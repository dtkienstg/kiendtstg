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
