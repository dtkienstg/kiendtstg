import type { MomentItem } from '../types/moment';
import type { SiteCopy } from '../types/siteCopy';
import { sortMomentsDescending } from './moments';
import { sanitizeSiteCopy } from './siteCopy';

export interface ArchiveOverlayState {
  upsertedMoments: MomentItem[];
  deletedMomentIds: string[];
  siteCopy: SiteCopy | null;
  updatedAtMs: number;
}

export const EMPTY_ARCHIVE_OVERLAY: ArchiveOverlayState = {
  upsertedMoments: [],
  deletedMomentIds: [],
  siteCopy: null,
  updatedAtMs: 0,
};

export function mergePublicMoments(
  firestoreMoments: readonly MomentItem[],
  seedMoments: readonly MomentItem[],
  overlay: ArchiveOverlayState,
  publicLoaded: boolean,
  isGoogleOwner: boolean,
): MomentItem[] {
  const deletedSet = new Set(overlay.deletedMomentIds);

  let baseList: MomentItem[];
  if (!publicLoaded) {
    baseList = [...seedMoments];
  } else if (firestoreMoments.length > 0) {
    baseList = [...firestoreMoments];
  } else if (overlay.upsertedMoments.length > 0 || overlay.deletedMomentIds.length > 0) {
    baseList = [...seedMoments];
  } else {
    baseList = isGoogleOwner ? [] : [...seedMoments];
  }

  const byId = new Map<string, MomentItem>();
  for (const item of baseList) {
    if (!deletedSet.has(item.id)) {
      byId.set(item.id, item);
    }
  }

  for (const overlayItem of overlay.upsertedMoments) {
    if (deletedSet.has(overlayItem.id)) continue;
    const existing = byId.get(overlayItem.id);
    if (!existing || overlayItem.updatedAtMs >= existing.updatedAtMs) {
      byId.set(overlayItem.id, overlayItem);
    }
  }

  return sortMomentsDescending(Array.from(byId.values()));
}

export function resolveActiveSiteCopy(
  firestoreCopy: SiteCopy | null,
  overlayCopy: SiteCopy | null,
  defaultCopy: SiteCopy,
): SiteCopy {
  if (overlayCopy) {
    return sanitizeSiteCopy(overlayCopy);
  }
  if (firestoreCopy) {
    return sanitizeSiteCopy(firestoreCopy);
  }
  return sanitizeSiteCopy(defaultCopy);
}
