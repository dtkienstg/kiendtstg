import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import type { MomentCategory, MomentItem } from '../types/moment';
import type { SiteCopy, SiteEditorSection } from '../types/siteCopy';
import { getCategoryCounts, MOMENT_CATEGORIES } from '../utils/moments';
import { DEFAULT_SITE_COPY } from '../utils/siteCopy';
import { BotanicalOrnament } from './BotanicalOrnament';
import { MotionButton } from './MotionButton';

interface CollectionsAndAboutProps {
  copy: SiteCopy;
  moments: MomentItem[];
  canEdit: boolean;
  onSelectCategoryAndScroll: (category: MomentCategory) => void;
  onOpenCreate: () => void;
  onEditSection: (section: SiteEditorSection) => void;
}

const CATEGORY_NOTES: Record<MomentCategory, string> = {
  'Buổi sáng': 'Ánh nắng đầu ngày, ly cà phê bên hiên và khoảng tĩnh lặng trước giờ làm.',
  'Phố phường': 'Những con hẻm quen, mảng tường rêu cũ và nhịp sống chậm rãi sau cơn mưa.',
  'Gia đình & Bạn bè': 'Tiếng cười cuối tuần, buổi dạo bộ chiều tà bên những người thân thương.',
  'Bữa cơm': 'Mâm cơm nóng hổi, hương vị quen thuộc giữ lại hơi ấm căn bếp nhà.',
  'Du ngoạn': 'Những chuyến đi xa gần, biển sương sớm và chân trời mới mẻ.',
};

export function CollectionsAndAbout({
  copy,
  moments,
  canEdit,
  onSelectCategoryAndScroll,
  onOpenCreate,
  onEditSection,
}: CollectionsAndAboutProps) {
  const counts = getCategoryCounts(moments);
  const isDefaultThemesTitle = copy.themesTitle === DEFAULT_SITE_COPY.themesTitle;
  const [cardBurst, setCardBurst] = useState<{ id: string; key: number } | null>(null);

  const scrollToGallery = () => {
    const el = document.getElementById('thu-vien');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <section id="chu-de" className="scroll-mt-14 bg-[#050507] border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-5 md:px-8 py-8 sm:py-9 md:py-10">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            onDoubleClick={canEdit ? () => onEditSection('about') : undefined}
            title={canEdit ? 'Nhấp đúp để chỉnh sửa tiêu đề mục chủ đề' : undefined}
            className="flex flex-col md:flex-row md:items-end justify-between gap-2.5 sm:gap-3 mb-5 sm:mb-6 select-none"
          >
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#38BDF8]">
                {copy.themesKicker}
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-white tracking-tight">
                {isDefaultThemesTitle ? (
                  <>
                    Chủ đề <span className="font-light text-slate-400">đời thường</span>
                  </>
                ) : (
                  copy.themesTitle
                )}
              </h2>
            </div>
            <p className="text-xs md:text-sm text-slate-400 max-w-[42ch]">
              {copy.themesSubtitle}
            </p>
          </motion.div>

          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-5 gap-3 overflow-x-auto sm:overflow-visible snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 sm:pb-0 no-scrollbar">
            {MOMENT_CATEGORIES.map((category, idx) => {
              const isBursting = cardBurst?.id === category;
              return (
                <motion.button
                  key={category}
                  type="button"
                  initial={{ opacity: 0, y: 24, scale: 0.94 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.1 }}
                  whileHover={{ y: -6, scale: 1.02 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{
                    duration: 0.42,
                    delay: idx * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onClick={() => {
                    setCardBurst({ id: category, key: Date.now() });
                    onSelectCategoryAndScroll(category);
                  }}
                  className="relative overflow-hidden text-left w-[72vw] max-w-[260px] sm:w-auto shrink-0 snap-start bg-[#09090C] border border-white/12 rounded-2xl p-4 flex flex-col justify-between gap-3.5 hover:border-[#38BDF8]/55 active:border-[#38BDF8]/70 hover:bg-[#101218] hover:shadow-[0_20px_44px_-22px_rgba(56,189,248,0.35)] transition-all duration-300 cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
                >
                  {isBursting && (
                    <motion.span
                      key={cardBurst.key}
                      aria-hidden="true"
                      initial={{ scale: 0.3, opacity: 0.8 }}
                      animate={{ scale: 1.7, opacity: 0 }}
                      transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute inset-0 rounded-2xl bg-[#38BDF8]/30"
                    />
                  )}
                  <div className="space-y-2.5 relative z-10">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
                      <span>0{idx + 1}</span>
                      <span>{counts[category]} mục</span>
                    </div>
                    <BotanicalOrnament
                      category={category}
                      className="w-8 h-8 text-slate-500 group-hover:text-[#38BDF8] transition-colors duration-300"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-[15px] font-bold text-white group-hover:text-[#38BDF8] transition-colors">
                        {category}
                      </h3>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#38BDF8] opacity-75 sm:opacity-0 sm:-translate-x-1.5 sm:group-hover:opacity-100 sm:group-hover:translate-x-0 transition-all duration-200 shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                  <p className="relative z-10 text-xs text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors">
                    {CATEGORY_NOTES[category]}
                  </p>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="gioi-thieu"
        onDoubleClick={
          canEdit
            ? (e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                onEditSection('about');
              }
            : undefined
        }
        title={canEdit ? 'Nhấp đúp để chỉnh sửa phần giới thiệu' : undefined}
        className="scroll-mt-14 bg-[#000000] border-t border-white/10 select-none overflow-x-clip"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-5 md:px-8 py-8 sm:py-9 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#38BDF8] mb-1.5">
              {copy.aboutKicker}
            </p>
            <h2
              className="font-display text-2xl md:text-3xl font-bold text-white leading-snug tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              {copy.aboutTitle}
            </h2>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.48, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 lg:border-l lg:border-white/10 lg:pl-8 space-y-3 text-sm text-slate-300 leading-relaxed"
          >
            <p>{copy.aboutParagraph1}</p>
            <p>{copy.aboutParagraph2}</p>
            <div className="pt-1.5">
              {canEdit ? (
                <MotionButton
                  onClick={onOpenCreate}
                  withSheen
                  className="group min-h-[42px] px-5 py-2 text-xs font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-full hover:brightness-110 shadow-[0_10px_24px_-10px_rgba(37,99,235,0.55)] transition-all cursor-pointer"
                >
                  <span>Bắt đầu ghi lại khoảnh khắc hôm nay</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </MotionButton>
              ) : (
                <MotionButton
                  onClick={scrollToGallery}
                  withSheen
                  className="group min-h-[42px] px-5 py-2 text-xs font-semibold bg-white/10 border border-white/15 text-white rounded-full hover:bg-[#2563EB] hover:border-[#38BDF8]/60 transition-colors cursor-pointer"
                >
                  <span>Khám phá thư viện ảnh</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </MotionButton>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <footer
        onDoubleClick={canEdit ? () => onEditSection('about') : undefined}
        title={canEdit ? 'Nhấp đúp để chỉnh sửa chân trang' : undefined}
        className="border-t border-white/10 bg-[#000000] text-slate-400 select-none"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-5 md:px-8 pt-5 pb-20 md:pb-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-center sm:text-left">
          <p className="font-display font-medium text-sm text-white">
            {copy.footerLeft}
          </p>
          <p className="font-mono tabular-nums text-slate-400">{copy.footerRight}</p>
        </div>
      </footer>
    </>
  );
}
