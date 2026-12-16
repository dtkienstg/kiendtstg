import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Pencil, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MomentItem } from '../types/moment';
import { formatVietnameseDate } from '../utils/moments';
import { MomentImage } from './MomentImage';
import { MotionButton } from './MotionButton';

interface MomentLightboxModalProps {
  moment: MomentItem | null;
  canEdit: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onEdit: (moment: MomentItem) => void;
  onDelete: (moment: MomentItem) => Promise<void> | void;
  onToggleFavorite: (moment: MomentItem) => void;
}

export function MomentLightboxModal({
  moment,
  canEdit,
  hasPrev,
  hasNext,
  onClose,
  onPrev,
  onNext,
  onEdit,
  onDelete,
  onToggleFavorite,
}: MomentLightboxModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
  }, [moment?.id]);

  useEffect(() => {
    if (!moment) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext) onNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moment, hasPrev, hasNext, onClose, onPrev, onNext]);

  const handleConfirmDelete = async () => {
    if (!moment || !canEdit) return;
    setDeleting(true);
    try {
      await onDelete(moment);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {moment ? (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 md:p-8"
          onClick={onClose}
        >
          <motion.div
            key="lightbox-card"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lg:col-span-7 bg-[#05070B] relative flex items-center justify-center min-h-[260px] max-h-[50vh] lg:max-h-[90vh] overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={moment.id}
                  initial={{ opacity: 0.3, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.3 }}
                  transition={{ duration: 0.22 }}
                  className="w-full h-full flex items-center justify-center"
                >
                  <MomentImage
                    imageUrl={moment.imageUrl}
                    localMediaKey={moment.localMediaKey}
                    alt={moment.title}
                    title={moment.title}
                    className="w-full h-full object-contain max-h-[50vh] lg:max-h-[90vh]"
                  />
                </motion.div>
              </AnimatePresence>

              {hasPrev && (
                <MotionButton
                  onClick={onPrev}
                  aria-label="Khoảnh khắc trước"
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/65 text-white hover:bg-black/85 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </MotionButton>
              )}
              {hasNext && (
                <MotionButton
                  onClick={onNext}
                  aria-label="Khoảnh khắc tiếp theo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/65 text-white hover:bg-black/85 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </MotionButton>
              )}
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between p-6 md:p-8 overflow-y-auto max-h-[40vh] lg:max-h-[90vh] bg-white">
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-xs font-mono tabular-nums text-slate-500">
                    {moment.category} · {formatVietnameseDate(moment.date)}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Đóng chi tiết khoảnh khắc"
                    className="p-1.5 -mr-1.5 -mt-1.5 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>

                <h2
                  id="lightbox-title"
                  className="font-display text-2xl md:text-3xl font-bold text-[#0F172A] leading-snug tracking-tight"
                >
                  {moment.title}
                </h2>

                {(moment.location || moment.mood) && (
                  <p className="text-xs text-slate-500 pb-4 border-b border-slate-200">
                    {[moment.location, moment.mood ? `Cảm xúc: ${moment.mood}` : '']
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                <p className="text-sm md:text-base text-slate-700 leading-[1.75] whitespace-pre-line">
                  {moment.story}
                </p>
              </div>

              {canEdit ? (
                <div className="pt-6 mt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
                  <MotionButton
                    onClick={() => onToggleFavorite(moment)}
                    aria-pressed={moment.isFavorite}
                    rippleColor={
                      moment.isFavorite ? 'rgba(37, 99, 235, 0.2)' : 'rgba(15, 23, 42, 0.1)'
                    }
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                      moment.isFavorite
                        ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8]'
                        : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        moment.isFavorite ? 'fill-[#2563EB] text-[#2563EB]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>{moment.isFavorite ? 'Đã yêu thích' : 'Yêu thích'}</span>
                  </MotionButton>

                  <div className="flex items-center gap-2">
                    {confirmingDelete ? (
                      <>
                        <MotionButton
                          onClick={handleConfirmDelete}
                          disabled={deleting}
                          className="px-3.5 py-1.5 text-xs font-medium bg-[#E11D48] text-white rounded-full hover:bg-[#BE123C] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {deleting ? 'Đang xóa...' : 'Xác nhận xóa'}
                        </MotionButton>
                        <MotionButton
                          onClick={() => setConfirmingDelete(false)}
                          disabled={deleting}
                          rippleColor="rgba(15, 23, 42, 0.1)"
                          className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-600 rounded-full hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          Hủy
                        </MotionButton>
                      </>
                    ) : (
                      <>
                        <MotionButton
                          onClick={() => onEdit(moment)}
                          rippleColor="rgba(37, 99, 235, 0.12)"
                          className="px-3.5 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-800 rounded-full hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Chỉnh sửa</span>
                        </MotionButton>
                        <MotionButton
                          onClick={() => setConfirmingDelete(true)}
                          aria-label={`Xóa '${moment.title}'`}
                          rippleColor="rgba(225, 29, 72, 0.16)"
                          className="px-3.5 py-1.5 text-xs font-medium bg-white border border-slate-200 text-[#9F1239] rounded-full hover:bg-[#FFF1F2] hover:border-[#FECDD3] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Xóa</span>
                        </MotionButton>
                      </>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
