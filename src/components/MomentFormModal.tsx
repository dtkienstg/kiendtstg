import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, Sparkles, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PRESET_ARTWORKS } from '../data/seedMoments';
import type { MomentInput, MomentItem, ValidationErrors } from '../types/moment';
import { requestAiMomentCaption } from '../utils/aiCaption';
import { isStaticHostWithoutApi } from '../utils/apiBase';
import { compressImageFile, saveLocalMedia } from '../utils/mediaStorage';
import {
  getTodayIsoDate,
  MOMENT_CATEGORIES,
  MOMENT_CONSTRAINTS,
  MOOD_SUGGESTIONS,
  sanitizeMomentInput,
  validateMomentInput,
} from '../utils/moments';
import { MomentImage } from './MomentImage';
import { MotionButton } from './MotionButton';

interface MomentFormModalProps {
  isOpen: boolean;
  editingMoment: MomentItem | null;
  onClose: () => void;
  onSubmit: (input: MomentInput, editingId?: string) => Promise<void> | void;
}

const DEFAULT_FORM_INPUT = (): MomentInput => ({
  title: '',
  story: '',
  date: getTodayIsoDate(),
  category: 'Buổi sáng',
  location: '',
  mood: 'Bình yên',
  imageUrl: PRESET_ARTWORKS[0].imageUrl,
  localMediaKey: '',
  aspectRatio: PRESET_ARTWORKS[0].aspectRatio,
  isFavorite: false,
});

export function MomentFormModal({
  isOpen,
  editingMoment,
  onClose,
  onSubmit,
}: MomentFormModalProps) {
  const [form, setForm] = useState<MomentInput>(DEFAULT_FORM_INPUT);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [uploadError, setUploadError] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string>('');
  const [aiNotice, setAiNotice] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingMoment) {
      setForm({
        title: editingMoment.title,
        story: editingMoment.story,
        date: editingMoment.date,
        category: editingMoment.category,
        location: editingMoment.location,
        mood: editingMoment.mood,
        imageUrl: editingMoment.imageUrl,
        localMediaKey: editingMoment.localMediaKey,
        aspectRatio: editingMoment.aspectRatio,
        isFavorite: editingMoment.isFavorite,
      });
    } else {
      setForm(DEFAULT_FORM_INPUT());
    }
    setErrors({});
    setUploadError('');
    setAiError('');
    setAiNotice('');
    setAiLoading(false);
  }, [isOpen, editingMoment]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const runAiCaption = async (
    source?: { imageDataUrl?: string; localMediaKey?: string; imageUrl?: string },
    preserveFilledText = false,
  ) => {
    setAiError('');
    setAiNotice('');
    setAiLoading(true);
    try {
      const suggestion = await requestAiMomentCaption({
        imageDataUrl: source?.imageDataUrl,
        localMediaKey: source?.localMediaKey ?? form.localMediaKey,
        imageUrl: source?.imageUrl ?? form.imageUrl,
        aspectRatio: form.aspectRatio,
        hint: form.location || form.mood,
      });

      setForm((prev) => ({
        ...prev,
        title:
          preserveFilledText && prev.title.trim()
            ? prev.title
            : suggestion.title,
        story:
          preserveFilledText && prev.story.trim()
            ? prev.story
            : suggestion.story,
        mood:
          preserveFilledText && prev.mood.trim()
            ? prev.mood
            : suggestion.mood || prev.mood,
        category: suggestion.category || prev.category,
        location:
          preserveFilledText && prev.location.trim()
            ? prev.location
            : suggestion.location || prev.location,
      }));
      setErrors((prev) => ({ ...prev, title: undefined, story: undefined }));
      setAiNotice(
        suggestion.source === 'gemini'
          ? 'AI đã viết gợi ý tiêu đề, cảm xúc và lời bình cho bức ảnh.'
          : 'Đã tự động phân tích ánh sáng và khung hình để gợi ý tiêu đề, chủ đề và lời bình.',
      );
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Không thể tạo gợi ý caption từ AI lúc này.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setAiError('');
    setAiNotice('');
    setUploadingImage(true);
    try {
      const { dataUrl, aspectRatio } = await compressImageFile(file);
      const mediaKey = `media_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await saveLocalMedia(mediaKey, dataUrl);
      setForm((prev) => ({
        ...prev,
        localMediaKey: mediaKey,
        imageUrl: '',
        aspectRatio,
      }));
      void runAiCaption({ imageDataUrl: dataUrl, localMediaKey: mediaKey }, true);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Không thể xử lý tệp ảnh đã chọn.',
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateMomentInput(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    try {
      const cleaned = sanitizeMomentInput(form);
      await onSubmit(cleaned, editingMoment?.id);
      onClose();
    } catch (err) {
      setErrors({
        story:
          err instanceof Error
            ? err.message
            : 'Không thể lưu khoảnh khắc, vui lòng thử lại.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="form-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="moment-form-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            key="form-panel"
            initial={{ opacity: 0, scale: 0.98, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 40 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1 rounded-full bg-slate-300" aria-hidden="true" />
            </div>
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-center justify-between">
              <h2 id="moment-form-title" className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
                {editingMoment ? 'Chỉnh sửa khoảnh khắc' : 'Lưu khoảnh khắc mới'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng biểu mẫu"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} noValidate className="p-5 sm:p-6 space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">Hình ảnh minh họa</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <MotionButton
                      onClick={() => void runAiCaption(undefined, false)}
                      disabled={aiLoading || uploadingImage || (!form.localMediaKey && !form.imageUrl.trim())}
                      rippleColor="rgba(37, 99, 235, 0.16)"
                      className="px-3.5 py-1.5 text-xs font-medium bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] rounded-full hover:border-[#2563EB] hover:bg-[#DBEAFE] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {aiLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {aiLoading
                          ? isStaticHostWithoutApi()
                            ? 'Đang phân tích...'
                            : 'AI đang viết...'
                          : isStaticHostWithoutApi()
                          ? 'Gợi ý theo ảnh'
                          : 'AI gợi ý cap'}
                      </span>
                    </MotionButton>

                    <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-800 rounded-full hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{uploadingImage ? 'Đang tải...' : 'Tải ảnh từ máy'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <MomentImage
                    imageUrl={form.imageUrl}
                    localMediaKey={form.localMediaKey}
                    alt={form.title || 'Xem trước khoảnh khắc'}
                    title={form.title || 'Khung hình xem trước'}
                    className="w-full h-full object-cover"
                  />
                </div>

                {aiLoading && (
                  <p className="text-xs text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                    <span>
                      {isStaticHostWithoutApi()
                        ? 'Đang phân tích ánh sáng và khung hình để gợi ý tiêu đề và lời bình...'
                        : 'AI đang ngắm bức ảnh để tự động gợi ý tiêu đề, cảm xúc và lời bình...'}
                    </span>
                  </p>
                )}

                {!aiLoading && aiNotice && (
                  <p className="text-xs text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{aiNotice}</span>
                  </p>
                )}

                {aiError && (
                  <p role="alert" className="text-xs text-[#9F1239] bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-3.5 py-2.5">
                    {aiError}
                  </p>
                )}

                {uploadError && (
                  <p className="text-xs text-[#BE123C]">{uploadError}</p>
                )}

                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500">Hoặc chọn ảnh gợi ý có sẵn:</p>
                  <div className="grid grid-cols-6 gap-2">
                    {PRESET_ARTWORKS.map((preset) => {
                      const isActive = !form.localMediaKey && form.imageUrl === preset.imageUrl;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              imageUrl: preset.imageUrl,
                              localMediaKey: '',
                              aspectRatio: preset.aspectRatio,
                            }))
                          }
                          aria-label={`Chọn ảnh '${preset.label}'`}
                          className={`aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                            isActive
                              ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20'
                              : 'border-transparent hover:border-slate-300'
                          }`}
                        >
                          <img
                            src={preset.imageUrl}
                            alt={preset.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="moment-image-url" className="block text-xs text-slate-600 mb-1">
                    Hoặc dán đường dẫn ảnh (tùy chọn)
                  </label>
                  <input
                    id="moment-image-url"
                    type="url"
                    value={form.imageUrl}
                    maxLength={MOMENT_CONSTRAINTS.IMAGE_URL_MAX_LENGTH}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        imageUrl: e.target.value,
                        localMediaKey: e.target.value ? '' : prev.localMediaKey,
                      }))
                    }
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Mẹo: Dùng đường dẫn ảnh (https://...) hoặc ảnh gợi ý để người xem từ mọi thiết bị đều thấy được ảnh sau khi deploy.
                  </p>
                  {errors.imageUrl && (
                    <p className="mt-1 text-xs text-[#BE123C]">{errors.imageUrl}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="moment-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Tiêu đề khoảnh khắc *
                </label>
                <input
                  id="moment-title"
                  type="text"
                  required
                  maxLength={MOMENT_CONSTRAINTS.TITLE_MAX_LENGTH}
                  value={form.title}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, title: e.target.value }));
                    if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
                  }}
                  placeholder="Ví dụ: Buổi chiều mưa nhẹ bên hiên nhà"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-[#BE123C]" role="alert">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="moment-date" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Ngày ghi lại *
                  </label>
                  <input
                    id="moment-date"
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, date: e.target.value }));
                      if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
                    }}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                  {errors.date && (
                    <p className="mt-1 text-xs text-[#BE123C]" role="alert">
                      {errors.date}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="moment-category" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Chủ đề *
                  </label>
                  <select
                    id="moment-category"
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        category: e.target.value as MomentInput['category'],
                      }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  >
                    {MOMENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="moment-location" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Địa điểm
                  </label>
                  <input
                    id="moment-location"
                    type="text"
                    maxLength={MOMENT_CONSTRAINTS.LOCATION_MAX_LENGTH}
                    value={form.location}
                    onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="Ví dụ: Đà Lạt, Góc phố nhỏ..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label htmlFor="moment-mood" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Cảm xúc
                  </label>
                  <input
                    id="moment-mood"
                    type="text"
                    maxLength={MOMENT_CONSTRAINTS.MOOD_MAX_LENGTH}
                    value={form.mood}
                    onChange={(e) => setForm((prev) => ({ ...prev, mood: e.target.value }))}
                    placeholder="Bình yên, Hoài niệm..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {MOOD_SUGGESTIONS.map((moodOption) => (
                      <motion.button
                        key={moodOption}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => setForm((prev) => ({ ...prev, mood: moodOption }))}
                        className={`px-2.5 py-1 text-xs rounded-full transition-colors cursor-pointer ${
                          form.mood === moodOption
                            ? 'bg-[#0F172A] text-white'
                            : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {moodOption}
                      </motion.button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="moment-story" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Câu chuyện & Ghi chép *
                </label>
                <textarea
                  id="moment-story"
                  required
                  rows={4}
                  maxLength={MOMENT_CONSTRAINTS.STORY_MAX_LENGTH}
                  value={form.story}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, story: e.target.value }));
                    if (errors.story) setErrors((prev) => ({ ...prev, story: undefined }));
                  }}
                  placeholder="Ghi lại mùi hương, ánh sáng, âm thanh hoặc điều khiến bạn mỉm cười lúc đó..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#2563EB]"
                />
                {errors.story && (
                  <p className="mt-1 text-xs text-[#BE123C]" role="alert">
                    {errors.story}
                  </p>
                )}
              </div>

              <div className="sticky bottom-0 -mx-5 -mb-5 sm:-mx-6 sm:-mb-6 px-5 sm:px-6 py-4 bg-[#F8FAFC]/95 backdrop-blur-xs flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
                <label className="inline-flex items-center gap-2 text-sm text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFavorite}
                    onChange={(e) => setForm((prev) => ({ ...prev, isFavorite: e.target.checked }))}
                    className="w-4 h-4 accent-[#2563EB] rounded cursor-pointer"
                  />
                  <span>Đánh dấu vào mục yêu thích</span>
                </label>

                <div className="flex items-center gap-2">
                  <MotionButton
                    onClick={onClose}
                    rippleColor="rgba(15, 23, 42, 0.1)"
                    className="px-4 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-600 rounded-full hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    Hủy
                  </MotionButton>
                  <MotionButton
                    type="submit"
                    disabled={submitting || uploadingImage}
                    withSheen
                    className="group px-5 py-2 text-xs font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-full hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {submitting
                      ? 'Đang lưu...'
                      : editingMoment
                      ? 'Lưu thay đổi'
                      : 'Lưu khoảnh khắc'}
                  </MotionButton>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
