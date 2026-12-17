import type { MomentAspectRatio, MomentCategory } from '../types/moment';

export interface LocalCaptionSuggestion {
  title: string;
  story: string;
  mood: string;
  category: MomentCategory;
  location: string;
}

interface ImageToneMetrics {
  brightness: number; // 0..255
  warmth: number; // -1..1 (warm positive, cool negative)
  saturation: number; // 0..1
  aspectRatio: MomentAspectRatio;
}

async function analyzeImagePixels(
  src: string,
  fallbackAspect: MomentAspectRatio,
): Promise<ImageToneMetrics> {
  if (typeof document === 'undefined' || !src) {
    return {
      brightness: 145,
      warmth: 0.08,
      saturation: 0.25,
      aspectRatio: fallbackAspect,
    };
  }

  return new Promise<ImageToneMetrics>((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }

    const resolveFallback = (ratio: MomentAspectRatio = fallbackAspect) => {
      resolve({
        brightness: 145,
        warmth: 0.06,
        saturation: 0.24,
        aspectRatio: ratio,
      });
    };

    const timer = window.setTimeout(() => resolveFallback(), 1500);

    img.onload = () => {
      window.clearTimeout(timer);
      const ratioVal =
        img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 4 / 3;
      let detectedAspect: MomentAspectRatio = fallbackAspect;
      if (ratioVal >= 1.55) detectedAspect = '16:9';
      else if (ratioVal >= 1.12) detectedAspect = '4:3';
      else if (ratioVal <= 0.88) detectedAspect = '3:4';
      else detectedAspect = '1:1';

      try {
        const size = 32;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolveFallback(detectedAspect);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        let lumSum = 0;
        let warmSum = 0;
        let satSum = 0;
        const pixelCount = size * size;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

          lumSum += lum;
          warmSum += (r - b) / 255;
          satSum += sat;
        }

        resolve({
          brightness: lumSum / pixelCount,
          warmth: warmSum / pixelCount,
          saturation: satSum / pixelCount,
          aspectRatio: detectedAspect,
        });
      } catch {
        resolveFallback(detectedAspect);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      resolveFallback();
    };

    img.src = src;
  });
}

function pickVariant<T>(items: readonly T[], seed: number): T {
  const index = Math.abs(Math.round(seed)) % items.length;
  return items[index];
}

export async function generateLocalMomentCaption(params: {
  imageDataUrl?: string;
  imageUrl?: string;
  aspectRatio?: MomentAspectRatio;
  hint?: string;
}): Promise<LocalCaptionSuggestion> {
  const src = params.imageDataUrl?.trim() || params.imageUrl?.trim() || '';
  const metrics = await analyzeImagePixels(src, params.aspectRatio ?? '4:3');

  const now = new Date();
  const hour = now.getHours();
  const seed = Math.round(
    metrics.brightness * 3 +
      (metrics.warmth + 1) * 47 +
      metrics.saturation * 29 +
      now.getMinutes() +
      src.length,
  );

  const hintText = (params.hint || '').trim();
  const normalizedHint = hintText.toLowerCase();

  let category: MomentCategory = 'Phố phường';
  let mood = 'Bình yên';

  if (
    normalizedHint.includes('cơm') ||
    normalizedHint.includes('ăn') ||
    normalizedHint.includes('bếp') ||
    normalizedHint.includes('trà') ||
    normalizedHint.includes('cà phê')
  ) {
    category = 'Bữa cơm';
    mood = 'Ấm áp';
  } else if (
    normalizedHint.includes('biển') ||
    normalizedHint.includes('núi') ||
    normalizedHint.includes('đà lạt') ||
    normalizedHint.includes('du lịch') ||
    normalizedHint.includes('chuyến')
  ) {
    category = 'Du ngoạn';
    mood = 'Bình yên';
  } else if (
    normalizedHint.includes('gia đình') ||
    normalizedHint.includes('bạn') ||
    normalizedHint.includes('mẹ') ||
    normalizedHint.includes('ba')
  ) {
    category = 'Gia đình & Bạn bè';
    mood = 'Ấm áp';
  } else if (metrics.brightness >= 165 && metrics.warmth >= 0.04) {
    category = hour < 11 ? 'Buổi sáng' : 'Du ngoạn';
    mood = metrics.saturation > 0.35 ? 'Rộn ràng' : 'Bình yên';
  } else if (metrics.brightness <= 85) {
    category = metrics.aspectRatio === '16:9' ? 'Phố phường' : 'Gia đình & Bạn bè';
    mood = metrics.warmth > 0.05 ? 'Ấm áp' : 'Tĩnh lặng';
  } else if (metrics.warmth >= 0.09) {
    category = metrics.aspectRatio === '1:1' ? 'Bữa cơm' : 'Buổi sáng';
    mood = 'Ấm áp';
  } else if (metrics.aspectRatio === '16:9') {
    category = 'Du ngoạn';
    mood = 'Tĩnh lặng';
  } else if (metrics.aspectRatio === '3:4') {
    category = 'Gia đình & Bạn bè';
    mood = 'Hoài niệm';
  } else {
    category = hour < 10 ? 'Buổi sáng' : 'Phố phường';
    mood = metrics.warmth < -0.02 ? 'Tĩnh lặng' : 'Hoài niệm';
  }

  const locationPart = hintText ? ` tại ${hintText}` : '';

  const templatesByCategory: Record<
    MomentCategory,
    readonly { title: string; story: string }[]
  > = {
    'Buổi sáng': [
      {
        title: 'Nắng sớm ghé ngang khung hình',
        story: `Ánh sáng đầu ngày còn dịu nhẹ${locationPart}, đủ để mọi thanh âm trở nên chậm rãi và trong trẻo hơn.`,
      },
      {
        title: 'Một sáng bình yên giữ lại',
        story: `Khoảng lặng nhỏ lúc sớm mai${locationPart}, khi nhịp sống vừa thức giấc và không khí vẫn còn thật dễ chịu.`,
      },
    ],
    'Phố phường': [
      {
        title: 'Góc phố quen qua ống kính',
        story: `Một lát cắt đời thường giữa phố xá${locationPart}, nơi ánh sáng và nhịp chuyển động hòa vào nhau đầy tự nhiên.`,
      },
      {
        title: 'Chiều ngang qua con đường nhỏ',
        story: `Dừng lại vài giây giữa dòng người${locationPart} để giữ lại màu nắng và cảm giác thân thuộc của buổi hôm ấy.`,
      },
    ],
    'Gia đình & Bạn bè': [
      {
        title: 'Khoảnh khắc gần gũi bên nhau',
        story: `Không cần quá cầu kỳ${locationPart}, chỉ cần có mặt cùng nhau trong một buổi chiều bình thường đã đủ đáng nhớ.`,
      },
      {
        title: 'Một lần gặp gỡ đáng giữ lại',
        story: `Tiếng cười và câu chuyện giản dị${locationPart} khiến bức ảnh này trở thành một kỷ niệm ấm lòng mỗi khi xem lại.`,
      },
    ],
    'Bữa cơm': [
      {
        title: 'Chút hương vị ấm áp hôm nay',
        story: `Bữa ăn giản dị${locationPart} với sắc màu ấm dịu, lưu lại cảm giác thư thả và sum vầy cuối ngày.`,
      },
      {
        title: 'Góc bàn quen và buổi trò chuyện',
        story: `Khoảnh khắc ngồi lại bên nhau${locationPart}, tạm gác những vội vã bên ngoài để thưởng thức trọn vẹn giây phút hiện tại.`,
      },
    ],
    'Du ngoạn': [
      {
        title: 'Dấu chân trên chặng đường mới',
        story: `Khung cảnh mở ra trước mắt${locationPart} mang lại cảm giác thoáng đãng, khiến muốn giữ nguyên khoảnh khắc này thật lâu.`,
      },
      {
        title: 'Màu trời và gió trên chuyến đi',
        story: `Một điểm dừng bất chợt trên hành trình${locationPart}, nơi ánh sáng và không gian đều gợi lên nét yên ả khó quên.`,
      },
    ],
  };

  const chosen = pickVariant(templatesByCategory[category], seed);

  return {
    title: chosen.title,
    story: chosen.story,
    mood,
    category,
    location: hintText,
  };
}
