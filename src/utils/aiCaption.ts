import type { MomentCategory } from '../types/moment';
import { getLocalMedia } from './mediaStorage';

export interface GeneratedCaptionResult {
  title: string;
  story: string;
  mood: string;
  category: MomentCategory;
  location: string;
}

export async function requestAiMomentCaption(params: {
  imageDataUrl?: string;
  localMediaKey?: string;
  imageUrl?: string;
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
    throw new Error('Vui lòng chọn hoặc tải lên một bức ảnh trước khi gọi AI.');
  }

  const response = await fetch('/api/generate-caption', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageDataUrl: imageDataUrl || undefined,
      imageUrl: imageUrl || undefined,
      hint: params.hint?.trim() || undefined,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as Partial<
    GeneratedCaptionResult & { error?: string }
  >;

  if (!response.ok) {
    throw new Error(
      payload.error || 'Không thể tạo gợi ý caption từ AI. Vui lòng thử lại.',
    );
  }

  if (!payload.title || !payload.story || !payload.category) {
    throw new Error('Phản hồi từ AI không đầy đủ. Vui lòng thử lại.');
  }

  return {
    title: payload.title,
    story: payload.story,
    mood: payload.mood || 'Bình yên',
    category: payload.category,
    location: payload.location || '',
  };
}
