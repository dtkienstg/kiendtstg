import { Heart } from 'lucide-react';
import { motion } from 'motion/react';
import type { MomentItem } from '../types/moment';
import { formatVietnameseDate, groupMomentsByMonth } from '../utils/moments';
import { MomentImage } from './MomentImage';

interface TimelineViewProps {
  moments: MomentItem[];
  canEdit: boolean;
  onOpenMoment: (moment: MomentItem) => void;
  onToggleFavorite: (moment: MomentItem) => void;
}

export function TimelineView({
  moments,
  canEdit,
  onOpenMoment,
  onToggleFavorite,
}: TimelineViewProps) {
  const monthGroups = groupMomentsByMonth(moments);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      data-testid="moments-timeline"
      className="space-y-6 sm:space-y-7"
    >
      {monthGroups.map((group) => (
        <section key={group.monthKey} className="space-y-3 sm:space-y-4">
          <div className="relative pb-2.5">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-baseline justify-between"
            >
              <h3 className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
                {group.label}
              </h3>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {group.items.length} khoảnh khắc
              </span>
            </motion.div>
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left' }}
              className="absolute bottom-0 left-0 right-0 h-px bg-white/12"
            />
          </div>

          <div className="divide-y divide-white/10">
            {group.items.map((item, idx) => (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, x: -18, y: 12 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.44,
                  delay: Math.min(idx * 0.05, 0.2),
                  ease: [0.16, 1, 0.3, 1],
                }}
                data-testid="timeline-item"
                className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-start group"
              >
                <div className="md:col-span-3 flex md:block items-center justify-between gap-2 md:space-y-1 pt-0.5">
                  <p className="font-mono text-xs tabular-nums text-slate-200 font-medium">
                    {formatVietnameseDate(item.date)}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {item.category}
                    {item.location ? ` · ${item.location}` : ''}
                  </p>
                </div>

                <div className="md:col-span-3">
                  <motion.button
                    type="button"
                    whileHover={{ y: -3, scale: 1.015 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                    onClick={() => onOpenMoment(item)}
                    aria-label={`Xem chi tiết '${item.title}'`}
                    className="relative w-full aspect-[16/10] sm:aspect-[4/3] overflow-hidden rounded-xl bg-[#050507] border border-white/12 group-hover:border-[#38BDF8]/55 active:border-[#38BDF8]/70 group-hover:shadow-[0_18px_36px_-18px_rgba(56,189,248,0.38)] transition-all duration-300 block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
                  >
                    <MomentImage
                      imageUrl={item.imageUrl}
                      localMediaKey={item.localMediaKey}
                      alt={item.title}
                      title={item.title}
                      className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.07] group-hover:brightness-105 group-active:scale-[1.04]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-75 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/75 border border-white/20 text-[10px] font-medium text-white opacity-90 lg:opacity-0 lg:translate-y-1 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 transition-all duration-300"
                    >
                      Mở ảnh
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full"
                    />
                  </motion.button>
                </div>

                <div className="md:col-span-6 flex items-start justify-between gap-3 sm:gap-4">
                  <div className="space-y-1.5 sm:space-y-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenMoment(item)}
                      className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] rounded-sm"
                    >
                      <h4 className="font-display text-lg sm:text-xl font-bold text-white group-hover:text-[#38BDF8] transition-colors tracking-tight">
                        {item.title}
                      </h4>
                    </button>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {item.story}
                    </p>
                    {item.mood ? (
                      <p className="text-xs text-slate-400">
                        Cảm xúc: <span className="text-slate-200 font-medium">{item.mood}</span>
                      </p>
                    ) : null}
                  </div>

                  {canEdit ? (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.12 }}
                      whileTap={{ scale: 0.72 }}
                      animate={item.isFavorite ? { scale: [1, 1.24, 1] } : { scale: 1 }}
                      transition={{ duration: 0.22 }}
                      onClick={() => onToggleFavorite(item)}
                      aria-label={
                        item.isFavorite
                          ? `Bỏ yêu thích '${item.title}'`
                          : `Yêu thích '${item.title}'`
                      }
                      aria-pressed={item.isFavorite}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 -mt-2 rounded-full text-slate-400 hover:text-[#38BDF8] hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          item.isFavorite ? 'fill-[#38BDF8] text-[#38BDF8]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </motion.button>
                  ) : item.isFavorite ? (
                    <span className="p-1.5 text-[#38BDF8] shrink-0">
                      <Heart className="w-4 h-4 fill-[#38BDF8]" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
              </motion.article>
            ))}
          </div>
        </section>
      ))}
    </motion.div>
  );
}
