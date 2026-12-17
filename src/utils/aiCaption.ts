import type { MomentAspectRatio, MomentCategory } from '../types/moment';
import { getApiUrl, isStaticHostWithoutApi } from './apiBase';
import { generateLocalMomentCaption } from './localImageCaption';
import { getLocalMedia } from './mediaStorage';

export interface GeneratedCaptionResult {
  title: string;
  story: string;
  mood: string;
  category: MomentCategory;
  location: string;
  source: 'gemini' | 'local';
}

export async function requestAiMomentCaption(params: {
  imageDataUrl?: string;
  localMediaKey?: string;
  imageUrl?: string;
  aspectRatio?: MomentAspectRatio;
  hint?: string;
}): Promise<GeneratedCaptionResult> {
  let imageDataUrl = params.imageDataUrl?.trim() || '';

  if (!imageDataUrl && params.localMediaKey) {
    const cached = await getLocalMedia(params.localMediaKey);
    if (cached) {
      imageDataUrl = cached;
    }
  }

  const imageUrl = imageDataUrl ? '' : params.imageUrl?.trim() || '';
  if (!imageDataUrl && !imageUrl) {
    throw new Error('Vui lòng chọn hoặc tải lên một bức ảnh trước khi gợi ý.');
  }

  const runLocalSuggestion = async (): Promise<GeneratedCaptionResult> => {
    const local = await generateLocalMomentCaption({
      imageDataUrl: imageDataUrl || undefined,
      imageUrl: imageUrl || undefined,
      aspectRatio: params.aspectRatio,
      hint: params.hint,
    });
    return {
      ...local,
      source: 'local',
    };
  };

  if (isStaticHostWithoutApi()) {
    return runLocalSuggestion();
  }

  try {
    const response = await fetch(getApiUrl('/api/generate-caption'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageDataUrl: imageDataUrl || undefined,
        imageUrl: imageUrl || undefined,
        hint: params.hint?.trim() || undefined,
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return runLocalSuggestion();
    }

    const payload = (await response.json().catch(() => ({}))) as Partial<
      GeneratedCaptionResult & { error?: string }
    >;

    if (!response.ok) {
      // Fall back smoothly when API route/key isn't configured on static/preview environments
      if (response.status === 404 || response.status === 405 || response.status >= 500) {
        return runLocalSuggestion();
      }
      throw new Error(
        payload.error || 'Không thể tạo gợi ý caption từ AI. Vui lòng thử lại.',
      );
    }

    if (!payload.title || !payload.story || !payload.category) {
      return runLocalSuggestion();
    }

    return {
      title: payload.title,
      story: payload.story,
      mood: payload.mood || 'Bình yên',
      category: payload.category,
      location: payload.location || '',
      source: 'gemini',
    };
  } catch (err) {
    if (err instanceof TypeError) {
      // Network/CORS error reaching Node API -> still generate helpful on-device suggestion
      return runLocalSuggestion();
    }
    throw err;
  }
}
