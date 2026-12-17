import { Heart } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MomentItem } from '../types/moment';
import { formatVietnameseDate } from '../utils/moments';
import { MomentImage } from './MomentImage';

interface BentoGalleryProps {
  moments: MomentItem[];
  canEdit: boolean;
  onOpenMoment: (moment: MomentItem) => void;
  onToggleFavorite: (moment: MomentItem) => void;
}

export function BentoGallery({
  moments,
  canEdit,
  onOpenMoment,
  onToggleFavorite,
}: BentoGalleryProps) {
  const hasFeatureSpan = moments.length >= 3;

  return (
    <motion.div
      layout
      data-testid="moments-grid"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 auto-rows-fr"
    >
      <AnimatePresence mode="popLayout">
        {moments.map((item, index) => {
          const isFeatured = hasFeatureSpan && index === 0;
          return (
            <motion.article
              layout
              key={item.id}
              data-testid="moment-card"
              initial={{ opacity: 0, y: 26, scale: 0.94 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{
                duration: 0.46,
                delay: Math.min((index % 3) * 0.06, 0.18),
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -6 }}
              whileTap={{ scale: 0.975 }}
              className={`group bg-[#08080B] border border-white/12 rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:border-[#38BDF8]/55 active:border-[#38BDF8]/70 hover:shadow-[0_24px_50px_-20px_rgba(56,189,248,0.3)] ${
                isFeatured ? 'md:col-span-2 lg:col-span-2 lg:row-span-2' : ''
              }`}
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => onOpenMoment(item)}
                aria-label={`Xem chi tiết '${item.title}'`}
                className={`relative w-full overflow-hidden bg-[#050507] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#38BDF8] ${
                  isFeatured ? 'aspect-[16/10] lg:flex-1 lg:min-h-[290px]' : 'aspect-[4/3]'
                }`}
              >
                <MomentImage
                  imageUrl={item.imageUrl}
                  localMediaKey={item.localMediaKey}
                  alt={item.title}
                  title={item.title}
                  className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.07] group-hover:brightness-105 group-active:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-80 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/95 lg:translate-y-2 lg:group-hover:translate-y-0 transition-transform duration-300">
                    Xem chi tiết &rarr;
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/22 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full"
                />
              </motion.button>

              <div className="p-4 flex flex-col justify-between gap-2.5 bg-[#08080B]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1.5">
                    <p className="text-[11px] text-slate-400 font-mono uppercase tracking-wider tabular-nums truncate">
                      <span>{item.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatVietnameseDate(item.date)}</span>
                      {item.location ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{item.location}</span>
                        </>
                      ) : null}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenMoment(item)}
                      className="block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] rounded-sm"
                    >
                      <h3
                        className={`font-display font-bold text-white group-hover:text-[#38BDF8] transition-colors leading-snug tracking-tight ${
                          isFeatured ? 'text-xl sm:text-2xl' : 'text-lg'
                        }`}
                      >
                        {item.title}
                      </h3>
                    </button>
                  </div>

                  {canEdit ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.72 }}
                      animate={item.isFavorite ? { scale: [1, 1.24, 1] } : { scale: 1 }}
                      transition={{ duration: 0.24 }}
                      onClick={() => onToggleFavorite(item)}
                      aria-label={
                        item.isFavorite
                          ? `Bỏ yêu thích '${item.title}'`
                          : `Yêu thích '${item.title}'`
                      }
                      aria-pressed={item.isFavorite}
                      className="relative min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 -mt-2 rounded-full text-slate-400 hover:text-[#38BDF8] hover:bg-white/10 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
                    >
                      {item.isFavorite && (
                        <motion.span
                          key={`ring-${item.id}`}
                          initial={{ scale: 0.6, opacity: 0.7 }}
                          animate={{ scale: 1.7, opacity: 0 }}
                          transition={{ duration: 0.4 }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-1.5 rounded-full border border-[#38BDF8]"
                        />
                      )}
                      <Heart
                        className={`w-4 h-4 relative z-10 ${
                          item.isFavorite ? 'fill-[#38BDF8] text-[#38BDF8]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </motion.button>
                  ) : item.isFavorite ? (
                    <span className="p-1.5 -mr-1 -mt-0.5 text-[#38BDF8] shrink-0">
                      <Heart className="w-4 h-4 fill-[#38BDF8]" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>

                <p
                  className={`text-sm text-slate-300 leading-relaxed ${
                    isFeatured ? 'line-clamp-3' : 'line-clamp-2'
                  }`}
                >
                  {item.story}
                </p>

                {item.mood ? (
                  <p className="text-xs text-slate-400 pt-1.5 border-t border-white/10">
                    Cảm xúc: <span className="text-slate-100 font-medium">{item.mood}</span>
                  </p>
                ) : null}
              </div>
            </motion.article>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
}
