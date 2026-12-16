const DB_NAME = 'nep_song_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'images';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open media DB'));
  });
}

export async function compressImageFile(file: File): Promise<{
  dataUrl: string;
  aspectRatio: '16:9' | '4:3' | '3:4' | '1:1';
}> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc tệp ảnh này.'));
      el.src = bitmapUrl;
    });

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
    }
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

    const ratio = width / height;
    let aspectRatio: '16:9' | '4:3' | '3:4' | '1:1' = '4:3';
    if (ratio >= 1.55) {
      aspectRatio = '16:9';
    } else if (ratio >= 1.12) {
      aspectRatio = '4:3';
    } else if (ratio <= 0.88) {
      aspectRatio = '3:4';
    } else {
      aspectRatio = '1:1';
    }

    return { dataUrl, aspectRatio };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function saveLocalMedia(key: string, dataUrl: string): Promise<void> {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(dataUrl, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save image'));
  });
  db.close();
}

export async function getLocalMedia(key: string): Promise<string | null> {
  if (!key) return null;
  try {
    const db = await openMediaDb();
    const result = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error ?? new Error('Failed to load image'));
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteLocalMedia(key: string): Promise<void> {
  if (!key) return;
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete image'));
    });
    db.close();
  } catch {
    // Best-effort cleanup
  }
}
