import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { MomentInput, MomentItem } from '../types/moment';
import type { SiteCopy } from '../types/siteCopy';
import { sanitizeMomentInput } from '../utils/moments';
import { sanitizeSiteCopy } from '../utils/siteCopy';
import { auth, db } from './config';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function timestampToMs(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  return Date.now();
}

export async function ensureUserProfile(uid: string, displayName: string): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const safeName = (displayName || 'Người lưu giữ').trim().slice(0, 80) || 'Người lưu giữ';

  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        uid,
        displayName: safeName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      if (existingData.displayName !== safeName) {
        await updateDoc(userRef, {
          displayName: safeName,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribePublicMoments(
  onData: (items: MomentItem[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'public_moments';
  const q = query(
    collection(db, 'public_moments'),
    where('isPublic', '==', true),
    limit(100),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: MomentItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          uid: String(data.uid ?? 'owner'),
          title: String(data.title ?? ''),
          story: String(data.story ?? ''),
          date: String(data.date ?? ''),
          category: data.category,
          location: String(data.location ?? ''),
          mood: String(data.mood ?? ''),
          imageUrl: String(data.imageUrl ?? ''),
          localMediaKey: String(data.localMediaKey ?? ''),
          aspectRatio: data.aspectRatio ?? '4:3',
          isFavorite: Boolean(data.isFavorite),
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createPublicMomentInFirestore(
  uid: string,
  momentId: string,
  rawInput: MomentInput,
): Promise<void> {
  const path = `public_moments/${momentId}`;
  const clean = sanitizeMomentInput(rawInput);
  try {
    await setDoc(doc(db, 'public_moments', momentId), {
      uid,
      isPublic: true,
      title: clean.title,
      story: clean.story,
      date: clean.date,
      category: clean.category,
      location: clean.location,
      mood: clean.mood,
      imageUrl: clean.imageUrl,
      localMediaKey: clean.localMediaKey,
      aspectRatio: clean.aspectRatio,
      isFavorite: clean.isFavorite,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePublicMomentInFirestore(
  momentId: string,
  rawInput: MomentInput,
): Promise<void> {
  const path = `public_moments/${momentId}`;
  const clean = sanitizeMomentInput(rawInput);
  try {
    await updateDoc(doc(db, 'public_moments', momentId), {
      title: clean.title,
      story: clean.story,
      date: clean.date,
      category: clean.category,
      location: clean.location,
      mood: clean.mood,
      imageUrl: clean.imageUrl,
      localMediaKey: clean.localMediaKey,
      aspectRatio: clean.aspectRatio,
      isFavorite: clean.isFavorite,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function togglePublicFavoriteInFirestore(
  momentId: string,
  isFavorite: boolean,
): Promise<void> {
  const path = `public_moments/${momentId}`;
  try {
    await updateDoc(doc(db, 'public_moments', momentId), {
      isFavorite,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePublicMomentInFirestore(
  momentId: string,
): Promise<void> {
  const path = `public_moments/${momentId}`;
  try {
    await deleteDoc(doc(db, 'public_moments', momentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePublicSiteCopy(
  onData: (copy: SiteCopy | null) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'public_site/siteCopy';
  const ref = doc(db, 'public_site', 'siteCopy');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData(sanitizeSiteCopy((data?.copy ?? {}) as Partial<SiteCopy>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function savePublicSiteCopyInFirestore(
  uid: string,
  copy: SiteCopy,
): Promise<void> {
  const path = 'public_site/siteCopy';
  const ref = doc(db, 'public_site', 'siteCopy');
  const clean = sanitizeSiteCopy(copy);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        uid,
        copy: clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        copy: clean,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetPublicSiteCopyInFirestore(): Promise<void> {
  const path = 'public_site/siteCopy';
  const ref = doc(db, 'public_site', 'siteCopy');
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function migrateLegacyUserDocsToPublicIfEmpty(uid: string): Promise<void> {
  try {
    const legacyMomentsQuery = query(
      collection(db, 'users', uid, 'moments'),
      where('uid', '==', uid),
      limit(100),
    );
    const legacySnap = await getDocs(legacyMomentsQuery);
    for (const docSnap of legacySnap.docs) {
      const data = docSnap.data();
      await createPublicMomentInFirestore(uid, docSnap.id, {
        title: String(data.title ?? ''),
        story: String(data.story ?? ''),
        date: String(data.date ?? ''),
        category: data.category,
        location: String(data.location ?? ''),
        mood: String(data.mood ?? ''),
        imageUrl: String(data.imageUrl ?? ''),
        localMediaKey: String(data.localMediaKey ?? ''),
        aspectRatio: data.aspectRatio ?? '4:3',
        isFavorite: Boolean(data.isFavorite),
      });
    }

    const legacyCopySnap = await getDoc(doc(db, 'users', uid, 'settings', 'siteCopy'));
    if (legacyCopySnap.exists()) {
      const copyData = legacyCopySnap.data()?.copy as Partial<SiteCopy> | undefined;
      if (copyData) {
        await savePublicSiteCopyInFirestore(uid, sanitizeSiteCopy(copyData));
      }
    }
  } catch {
    // Non-fatal migration check
  }
}
