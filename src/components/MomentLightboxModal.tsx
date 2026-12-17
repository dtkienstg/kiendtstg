import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Pencil, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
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

  const handleSwipeEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 65 && hasPrev) {
      onPrev();
    } else if (info.offset.x < -65 && hasNext) {
      onNext();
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
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-8"
          onClick={onClose}
        >
          <motion.div
            key="lightbox-card"
            initial={{ opacity: 0, y: 48, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 48, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="bg-[#09090D] border border-white/15 rounded-t-3xl sm:rounded-2xl max-w-5xl w-full max-h-[92vh] sm:max-h-[90vh] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_24px_80px_rgba(0,0,0,0.95)] text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden col-span-full pt-2.5 pb-1 flex justify-center bg-[#050507]">
              <span className="w-10 h-1 rounded-full bg-white/25" aria-hidden="true" />
            </div>

            <div className="lg:col-span-7 w-full aspect-[16/10] lg:aspect-auto lg:min-h-[420px] lg:max-h-[90vh] bg-[#050507] relative flex items-center justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={moment.id}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.4 }}
                  transition={{ duration: 0.2 }}
                  drag={hasPrev || hasNext ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.22}
                  onDragEnd={handleSwipeEnd}
                  className="w-full h-full flex items-center justify-center touch-pan-y cursor-grab active:cursor-grabbing"
                >
                  <MomentImage
                    imageUrl={moment.imageUrl}
                    localMediaKey={moment.localMediaKey}
                    alt={moment.title}
                    title={moment.title}
                    className="w-full h-full object-cover lg:object-contain lg:max-h-[90vh] select-none pointer-events-none"
                  />
                </motion.div>
              </AnimatePresence>

              {hasPrev && (
                <MotionButton
                  onClick={onPrev}
                  aria-label="Khoảnh khắc trước"
                  className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/70 border border-white/15 text-white hover:bg-black/90 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </MotionButton>
              )}
              {hasNext && (
                <MotionButton
                  onClick={onNext}
                  aria-label="Khoảnh khắc tiếp theo"
                  className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/70 border border-white/15 text-white hover:bg-black/90 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </MotionButton>
              )}

              {(hasPrev || hasNext) && (
                <span className="sm:hidden pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/65 border border-white/10 text-[10px] text-slate-300">
                  Vuốt trái / phải để xem tiếp
                </span>
              )}
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-6 md:p-8 overflow-y-auto max-h-[44vh] lg:max-h-[90vh] bg-[#09090D] pb-safe">
              <div className="space-y-4 sm:space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-xs font-mono tabular-nums text-slate-400">
                    {moment.category} · {formatVietnameseDate(moment.date)}
                  </p>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.85 }}
                    onClick={onClose}
                    aria-label="Đóng chi tiết khoảnh khắc"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center -mr-2 -mt-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </motion.button>
                </div>

                <h2
                  id="lightbox-title"
                  className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-white leading-snug tracking-tight"
                >
                  {moment.title}
                </h2>

                {(moment.location || moment.mood) && (
                  <p className="text-xs text-slate-400 pb-3.5 sm:pb-4 border-b border-white/10">
                    {[moment.location, moment.mood ? `Cảm xúc: ${moment.mood}` : '']
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                <p className="text-sm md:text-base text-slate-200 leading-[1.75] whitespace-pre-line">
                  {moment.story}
                </p>
              </div>

              {canEdit ? (
                <div className="pt-5 mt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                  <MotionButton
                    onClick={() => onToggleFavorite(moment)}
                    aria-pressed={moment.isFavorite}
                    rippleColor="rgba(56, 189, 248, 0.25)"
                    className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                      moment.isFavorite
                        ? 'bg-[#2563EB]/25 border-[#38BDF8]/65 text-[#38BDF8]'
                        : 'bg-white/8 border-white/15 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        moment.isFavorite ? 'fill-[#38BDF8] text-[#38BDF8]' : ''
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
                          className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium bg-[#E11D48] text-white rounded-full hover:bg-[#BE123C] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {deleting ? 'Đang xóa...' : 'Xác nhận xóa'}
                        </MotionButton>
                        <MotionButton
                          onClick={() => setConfirmingDelete(false)}
                          disabled={deleting}
                          rippleColor="rgba(255, 255, 255, 0.14)"
                          className="min-h-[40px] px-3 py-1.5 text-xs font-medium bg-white/8 border border-white/15 text-slate-300 rounded-full hover:text-white transition-colors cursor-pointer"
                        >
                          Hủy
                        </MotionButton>
                      </>
                    ) : (
                      <>
                        <MotionButton
                          onClick={() => onEdit(moment)}
                          rippleColor="rgba(56, 189, 248, 0.2)"
                          className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium bg-white/8 border border-white/15 text-slate-100 rounded-full hover:border-[#38BDF8]/60 hover:text-[#38BDF8] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Chỉnh sửa</span>
                        </MotionButton>
                        <MotionButton
                          onClick={() => setConfirmingDelete(true)}
                          aria-label={`Xóa '${moment.title}'`}
                          rippleColor="rgba(225, 29, 72, 0.22)"
                          className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium bg-[#2A0B12] border border-[#FB7185]/35 text-[#FECDD3] rounded-full hover:bg-[#3B0F1A] transition-colors cursor-pointer"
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
