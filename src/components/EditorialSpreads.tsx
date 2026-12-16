import { Heart } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MomentItem } from '../types/moment';
import { formatVietnameseDate } from '../utils/moments';
import { BotanicalOrnament } from './BotanicalOrnament';
import { MomentImage } from './MomentImage';

interface EditorialSpreadsProps {
  moments: MomentItem[];
  canEdit: boolean;
  onOpenMoment: (moment: MomentItem) => void;
  onToggleFavorite: (moment: MomentItem) => void;
}

export function EditorialSpreads({
  moments,
  canEdit,
  onOpenMoment,
  onToggleFavorite,
}: EditorialSpreadsProps) {
  return (
    <div data-testid="moments-editorial" className="space-y-4 md:space-y-5">
      <AnimatePresence mode="popLayout">
        {moments.map((item, index) => {
          const isImageRight = index % 2 === 1;
          return (
            <motion.article
              layout
              key={item.id}
              data-testid="editorial-spread"
              initial={{
                opacity: 0,
                x: isImageRight ? 34 : -34,
                y: 26,
                scale: 0.97,
              }}
              whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.12 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{
                duration: 0.52,
                delay: Math.min((index % 2) * 0.06, 0.14),
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -4 }}
              className="grid grid-cols-1 lg:grid-cols-12 border border-white/12 rounded-2xl bg-[#08080B] overflow-hidden shadow-[0_18px_44px_-24px_rgba(0,0,0,0.9)] hover:border-[#38BDF8]/50 hover:shadow-[0_24px_56px_-22px_rgba(56,189,248,0.28)] transition-all duration-300 group"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => onOpenMoment(item)}
                aria-label={`Xem chi tiết '${item.title}'`}
                className={`relative lg:col-span-7 aspect-[16/9] lg:aspect-auto lg:min-h-[275px] overflow-hidden bg-[#050507] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#38BDF8] ${
                  isImageRight ? 'lg:order-2' : 'lg:order-1'
                }`}
              >
                <MomentImage
                  imageUrl={item.imageUrl}
                  localMediaKey={item.localMediaKey}
                  alt={item.title}
                  title={item.title}
                  className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.06] group-hover:brightness-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-5"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/95 translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                    Mở khung hình &rarr;
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/22 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full"
                />
              </motion.button>

              <div
                className={`lg:col-span-5 bg-[#08080B] p-5 md:p-7 flex flex-col items-center justify-center text-center relative ${
                  isImageRight ? 'lg:order-1' : 'lg:order-2'
                }`}
              >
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
                    className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-slate-400 hover:text-[#38BDF8] hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        item.isFavorite ? 'fill-[#38BDF8] text-[#38BDF8]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </motion.button>
                ) : item.isFavorite ? (
                  <span
                    aria-label="Khoảnh khắc yêu thích"
                    className="absolute top-3.5 right-3.5 p-1.5 text-[#38BDF8]"
                  >
                    <Heart className="w-4 h-4 fill-[#38BDF8]" aria-hidden="true" />
                  </span>
                ) : null}

                <div className="max-w-sm flex flex-col items-center space-y-2.5">
                  <BotanicalOrnament
                    category={item.category}
                    className="w-9 h-9 text-slate-500 transition-all duration-500 group-hover:scale-105 group-hover:text-[#4ADE80]"
                  />

                  <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400 tabular-nums">
                    {item.category} · {formatVietnameseDate(item.date)}
                  </p>

                  <button
                    type="button"
                    onClick={() => onOpenMoment(item)}
                    className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#38BDF8] rounded-sm"
                  >
                    <h3 className="font-display text-xl md:text-2xl font-bold text-white group-hover:text-[#38BDF8] transition-colors leading-snug tracking-tight">
                      {item.title}
                    </h3>
                  </button>

                  <div className="w-16 h-px bg-white/12" />

                  <p className="text-sm text-slate-300 leading-relaxed line-clamp-2">
                    {item.story}
                  </p>

                  {(item.location || item.mood) && (
                    <p className="text-xs text-slate-400">
                      {[item.location, item.mood ? `Cảm xúc: ${item.mood}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => onOpenMoment(item)}
                    className="mt-0.5 inline-block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4ADE80] border-b border-[#4ADE80]/60 pb-0.5 hover:text-[#38BDF8] hover:border-[#38BDF8] transition-colors cursor-pointer"
                  >
                    Xem khoảnh khắc
                  </motion.button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
