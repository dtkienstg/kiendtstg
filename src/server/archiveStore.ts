import fs from 'node:fs/promises';
import path from 'node:path';
import type { MomentInput, MomentItem } from '../types/moment.ts';
import type { SiteCopy } from '../types/siteCopy.ts';
import {
  MOMENT_CONSTRAINTS,
  sanitizeMomentInput,
  validateMomentInput,
} from '../utils/moments.ts';
import { sanitizeSiteCopy } from '../utils/siteCopy.ts';

export interface ServerArchiveState {
  upsertedMoments: MomentItem[];
  deletedMomentIds: string[];
  siteCopy: SiteCopy | null;
  updatedAtMs: number;
}

const DEFAULT_ARCHIVE_STATE: ServerArchiveState = {
  upsertedMoments: [],
  deletedMomentIds: [],
  siteCopy: null,
  updatedAtMs: 0,
};

function sanitizeMomentRecord(
  id: string,
  uid: string,
  input: MomentInput,
  createdAtMs: number,
  updatedAtMs: number,
): MomentItem {
  const clean = sanitizeMomentInput(input);
  return {
    id,
    uid,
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
    createdAtMs,
    updatedAtMs,
  };
}

export class ServerArchiveStore {
  private readonly storePath: string;
  private writeQueue: Promise<unknown> = Promise.resolve();

  constructor(dataDir: string) {
    this.storePath = path.resolve(dataDir, 'archive-store.json');
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.writeQueue.then(task, task);
    this.writeQueue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async readState(): Promise<ServerArchiveState> {
    try {
      const raw = await fs.readFile(this.storePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerArchiveState>;
      const upsertedMoments = Array.isArray(parsed.upsertedMoments)
        ? parsed.upsertedMoments.filter(
            (item): item is MomentItem =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              MOMENT_CONSTRAINTS.ID_PATTERN.test(item.id),
          )
        : [];
      const deletedMomentIds = Array.isArray(parsed.deletedMomentIds)
        ? parsed.deletedMomentIds.filter(
            (id): id is string =>
              typeof id === 'string' && MOMENT_CONSTRAINTS.ID_PATTERN.test(id),
          )
        : [];
      const siteCopy = parsed.siteCopy
        ? sanitizeSiteCopy(parsed.siteCopy as Partial<SiteCopy>)
        : null;

      return {
        upsertedMoments,
        deletedMomentIds,
        siteCopy,
        updatedAtMs:
          typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : 0,
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
        return { ...DEFAULT_ARCHIVE_STATE };
      }
      throw err;
    }
  }

  private async writeState(state: ServerArchiveState): Promise<void> {
    await fs.mkdir(path.dirname(this.storePath), { recursive: true });
    const tempPath = `${this.storePath}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(state, null, 2), 'utf8');
    await fs.rename(tempPath, this.storePath);
  }

  async upsertMoment(
    id: string,
    adminUsername: string,
    rawInput: MomentInput,
    existingBaseline?: MomentItem | null,
  ): Promise<ServerArchiveState> {
    if (!MOMENT_CONSTRAINTS.ID_PATTERN.test(id) || id.length > 128) {
      throw new Error('Mã khoảnh khắc không hợp lệ.');
    }

    const errors = validateMomentInput(rawInput);
    const firstError = Object.values(errors)[0];
    if (firstError) {
      throw new Error(firstError);
    }

    return this.enqueue(async () => {
      const state = await this.readState();
      const now = Date.now();
      const prev =
        state.upsertedMoments.find((m) => m.id === id) ?? existingBaseline ?? null;
      const createdAtMs = prev?.createdAtMs ?? now;
      const nextItem = sanitizeMomentRecord(
        id,
        adminUsername || 'admin',
        rawInput,
        createdAtMs,
        now,
      );

      state.upsertedMoments = [
        nextItem,
        ...state.upsertedMoments.filter((m) => m.id !== id),
      ];
      state.deletedMomentIds = state.deletedMomentIds.filter((d) => d !== id);
      state.updatedAtMs = now;
      await this.writeState(state);
      return state;
    });
  }

  async toggleFavorite(
    id: string,
    isFavorite: boolean,
    fallbackMoment?: MomentItem | null,
    adminUsername: string = 'admin',
  ): Promise<ServerArchiveState> {
    if (!MOMENT_CONSTRAINTS.ID_PATTERN.test(id) || id.length > 128) {
      throw new Error('Mã khoảnh khắc không hợp lệ.');
    }

    return this.enqueue(async () => {
      const state = await this.readState();
      const now = Date.now();
      const existing = state.upsertedMoments.find((m) => m.id === id);

      if (existing) {
        existing.isFavorite = Boolean(isFavorite);
        existing.updatedAtMs = now;
      } else if (fallbackMoment && fallbackMoment.id === id) {
        const errors = validateMomentInput(fallbackMoment);
        if (Object.values(errors).length > 0) {
          throw new Error('Dữ liệu khoảnh khắc gốc không hợp lệ.');
        }
        const cloned = sanitizeMomentRecord(
          id,
          fallbackMoment.uid || adminUsername,
          {
            ...fallbackMoment,
            isFavorite: Boolean(isFavorite),
          },
          fallbackMoment.createdAtMs || now,
          now,
        );
        state.upsertedMoments.unshift(cloned);
      } else {
        throw new Error('Không tìm thấy khoảnh khắc để cập nhật yêu thích.');
      }

      state.deletedMomentIds = state.deletedMomentIds.filter((d) => d !== id);
      state.updatedAtMs = now;
      await this.writeState(state);
      return state;
    });
  }

  async deleteMoment(id: string): Promise<ServerArchiveState> {
    if (!MOMENT_CONSTRAINTS.ID_PATTERN.test(id) || id.length > 128) {
      throw new Error('Mã khoảnh khắc không hợp lệ.');
    }

    return this.enqueue(async () => {
      const state = await this.readState();
      state.upsertedMoments = state.upsertedMoments.filter((m) => m.id !== id);
      if (!state.deletedMomentIds.includes(id)) {
        state.deletedMomentIds.push(id);
      }
      state.updatedAtMs = Date.now();
      await this.writeState(state);
      return state;
    });
  }

  async saveSiteCopy(rawCopy: Partial<SiteCopy>): Promise<ServerArchiveState> {
    return this.enqueue(async () => {
      const state = await this.readState();
      state.siteCopy = sanitizeSiteCopy(rawCopy);
      state.updatedAtMs = Date.now();
      await this.writeState(state);
      return state;
    });
  }

  async resetSiteCopy(): Promise<ServerArchiveState> {
    return this.enqueue(async () => {
      const state = await this.readState();
      state.siteCopy = null;
      state.updatedAtMs = Date.now();
      await this.writeState(state);
      return state;
    });
  }
}
