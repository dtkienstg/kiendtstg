import { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, Plus } from 'lucide-react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import type { ArchiveStats, MomentItem } from '../types/moment';
import type { SiteCopy, SiteEditorSection } from '../types/siteCopy';
import { formatVietnameseDate } from '../utils/moments';
import { DEFAULT_SITE_COPY } from '../utils/siteCopy';
import { MomentImage } from './MomentImage';
import { MotionButton } from './MotionButton';

interface HeroSectionProps {
  copy: SiteCopy;
  showcaseMoments: MomentItem[];
  stats: ArchiveStats;
  canEdit: boolean;
  onOpenCreate: () => void;
  onOpenTimeline: () => void;
  onOpenMoment: (moment: MomentItem) => void;
  onEditSection: (section: SiteEditorSection) => void;
}

export function HeroSection({
  copy,
  showcaseMoments,
  stats,
  canEdit,
  onOpenCreate,
  onOpenTimeline,
  onOpenMoment,
  onEditSection,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  const mosaicY = useTransform(smoothProgress, [0, 1], [0, isDesktop ? 48 : 0]);
  const mosaicScale = useTransform(smoothProgress, [0, 1], [1, 0.965]);
  const copyY = useTransform(smoothProgress, [0, 1], [0, isDesktop ? -22 : 0]);
  const statsY = useTransform(smoothProgress, [0, 1], [0, isDesktop ? -10 : 0]);

  const scrollToGallery = () => {
    const el = document.getElementById('thu-vien');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const isDefaultHeroTitle = copy.heroTitle === DEFAULT_SITE_COPY.heroTitle;

  const renderHeroHeadline = () => {
    if (isDefaultHeroTitle) {
      return (
        <>
          <span className="font-light text-white/95">Những mảnh ghép </span>
          <span className="font-extrabold bg-gradient-to-r from-[#4ADE80] via-[#2DD4BF] to-[#38BDF8] bg-clip-text text-transparent">
            bình dị
          </span>
          <span className="font-bold text-white"> của ngày hôm qua.</span>
        </>
      );
    }

    const words = copy.heroTitle.trim().split(/\s+/);
    if (words.length <= 2) {
      return (
        <span className="font-extrabold bg-gradient-to-r from-[#4ADE80] via-[#2DD4BF] to-[#38BDF8] bg-clip-text text-transparent">
          {copy.heroTitle}
        </span>
      );
    }
    const lead = words.slice(0, -2).join(' ');
    const tail = words.slice(-2).join(' ');
    return (
      <>
        <span className="font-light text-white/95">{lead} </span>
        <span className="font-extrabold bg-gradient-to-r from-[#4ADE80] via-[#2DD4BF] to-[#38BDF8] bg-clip-text text-transparent">
          {tail}
        </span>
      </>
    );
  };

  const visibleShowcase = showcaseMoments.slice(0, 4);

  return (
    <section ref={heroRef} id="top" className="relative bg-[#000000] text-white overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-8%] w-[360px] sm:w-[560px] h-[360px] sm:h-[560px] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.18)_0%,rgba(74,222,128,0.1)_45%,transparent_72%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 left-[-10%] w-[280px] sm:w-[420px] h-[280px] sm:h-[420px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.14)_0%,transparent_70%)] blur-2xl"
      />

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-5 md:px-8 pt-5 sm:pt-6 md:pt-8 pb-5 sm:pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          <motion.div
            style={{ y: copyY }}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            onDoubleClick={
              canEdit
                ? (e) => {
                    if ((e.target as HTMLElement).closest('button')) return;
                    onEditSection('hero');
                  }
                : undefined
            }
            title={canEdit ? 'Nhấp đúp để chỉnh sửa tiêu đề đầu trang' : undefined}
            className="lg:col-span-6 flex flex-col justify-between py-0.5 sm:py-1 select-none"
          >
            <div className="space-y-3 sm:space-y-3.5">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.05 }}
                className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#4ADE80]"
              >
                {copy.heroKicker}
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="font-display tracking-[-0.025em] leading-[1.08]"
                style={{
                  fontSize: 'clamp(1.95rem, 4.8vw, 3.4rem)',
                  textWrap: 'balance',
                }}
              >
                {renderHeroHeadline()}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="text-sm md:text-[15px] text-slate-300 leading-[1.65] max-w-[50ch]"
              >
                {copy.heroSubtitle}
              </motion.p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.22 }}
              className="flex flex-wrap items-center gap-2.5 pt-4 sm:pt-5"
            >
              {canEdit ? (
                <MotionButton
                  onClick={onOpenCreate}
                  withSheen
                  className="group min-h-[42px] px-4 sm:px-5 py-2 text-xs font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-full hover:brightness-110 shadow-[0_12px_28px_-10px_rgba(37,99,235,0.75)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ghi lại khoảnh khắc mới</span>
                </MotionButton>
              ) : (
                <MotionButton
                  onClick={scrollToGallery}
                  withSheen
                  className="group min-h-[42px] px-4 sm:px-5 py-2 text-xs font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-full hover:brightness-110 shadow-[0_12px_28px_-10px_rgba(37,99,235,0.75)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
                >
                  <span>Khám phá thư viện</span>
                  <ArrowDownRight
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                    aria-hidden="true"
                  />
                </MotionButton>
              )}

              <MotionButton
                onClick={onOpenTimeline}
                rippleColor="rgba(56, 189, 248, 0.25)"
                className="group min-h-[42px] px-4 py-2 text-xs font-semibold bg-white/6 border border-white/15 text-white rounded-full hover:border-[#38BDF8]/60 hover:bg-white/12 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
              >
                <span>Xem dòng thời gian</span>
                <ArrowDownRight
                  className="w-3.5 h-3.5 text-[#38BDF8] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </MotionButton>
            </motion.div>
          </motion.div>

          <motion.div
            style={{ y: mosaicY, scale: mosaicScale }}
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.58, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            {visibleShowcase.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 items-start">
                {visibleShowcase.map((item, idx) => {
                  const isOffsetColumn = idx % 2 === 1;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      initial={{ opacity: 0, y: 18, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      whileHover={{ y: -7, scale: 1.02 }}
                      whileTap={{ scale: 0.94 }}
                      transition={{
                        type: 'spring',
                        stiffness: 340,
                        damping: 25,
                        delay: 0.12 + idx * 0.06,
                      }}
                      onClick={() => onOpenMoment(item)}
                      aria-label={`Xem khoảnh khắc '${item.title}'`}
                      className={`group relative rounded-xl overflow-hidden bg-[#08080B] border border-white/12 shadow-[0_24px_54px_-26px_rgba(14,165,233,0.4)] hover:border-[#38BDF8]/55 active:border-[#38BDF8]/70 hover:shadow-[0_28px_60px_-22px_rgba(56,189,248,0.45)] transition-colors duration-300 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] ${
                        isOffsetColumn ? 'sm:mt-3' : ''
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0D0D12]">
                        <MomentImage
                          imageUrl={item.imageUrl}
                          localMediaKey={item.localMediaKey}
                          alt={item.title}
                          title={item.title}
                          className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.08] group-hover:brightness-105 group-active:scale-[1.05]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-60 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300"
                        />
                      </div>
                      <div className="px-2.5 sm:px-3.5 py-2 sm:py-2.5 bg-[#08080B] border-t border-white/10">
                        <p className="font-display text-[11px] sm:text-xs font-semibold text-white truncate group-hover:text-[#38BDF8] transition-colors">
                          {item.title}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400 truncate tabular-nums">
                          {item.category} · {formatVietnameseDate(item.date)}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full"
                      />
                    </motion.button>
                  );
                })}
              </div>
            ) : (
              <div className="min-h-[240px] sm:min-h-[320px] rounded-2xl bg-[#0D111A] border border-white/12 flex items-center justify-center p-6 sm:p-8 text-center">
                <p className="font-display text-base sm:text-lg text-slate-300">
                  Khung hình đầu tiên của bạn đang chờ được ghi lại.
                </p>
              </div>
            )}
          </motion.div>
        </div>

        <motion.div
          style={{ y: statsY }}
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          data-testid="archive-stats"
          className="mt-6 sm:mt-7 grid grid-cols-2 md:grid-cols-4 border-t border-b border-white/10"
        >
          <div className="py-2.5 sm:py-3 pr-4 md:pr-6 border-b md:border-b-0 border-r border-white/10">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-400">Tổng khoảnh khắc</p>
            <p data-testid="stat-total" className="mt-0.5 font-mono text-lg sm:text-xl font-medium tabular-nums text-white">
              {String(stats.totalMoments).padStart(2, '0')}
            </p>
          </div>
          <div className="py-2.5 sm:py-3 pl-4 sm:pl-5 md:px-6 border-b md:border-b-0 md:border-r border-white/10">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-400">Yêu thích</p>
            <p data-testid="stat-favorites" className="mt-0.5 font-mono text-lg sm:text-xl font-medium tabular-nums text-[#4ADE80]">
              {String(stats.favoriteCount).padStart(2, '0')}
            </p>
          </div>
          <div className="py-2.5 sm:py-3 pr-4 md:px-6 border-r border-white/10">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-400">Địa điểm đã ghé</p>
            <p data-testid="stat-locations" className="mt-0.5 font-mono text-lg sm:text-xl font-medium tabular-nums text-[#38BDF8]">
              {String(stats.uniqueLocations).padStart(2, '0')}
            </p>
          </div>
          <div className="py-2.5 sm:py-3 pl-4 sm:pl-5 md:pl-6">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-400">Niên giám</p>
            <p className="mt-0.5 font-mono text-lg sm:text-xl font-medium tabular-nums text-white">
              {stats.activeYearRange}
            </p>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
        onDoubleClick={
          canEdit
            ? (e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                onEditSection('welcome');
              }
            : undefined
        }
        title={canEdit ? 'Nhấp đúp để chỉnh sửa lời chào' : undefined}
        className="relative bg-[#070709] border-t border-b border-white/10 select-none"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#38BDF8]/50 to-transparent"
        />
        <div className="max-w-[1200px] mx-auto px-4 sm:px-5 md:px-8 py-5 sm:py-6 md:py-7 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-center">
          <div className="lg:col-span-5 space-y-1">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-[#38BDF8]">
              {copy.welcomeEyebrow}
            </p>
            <h2 className="font-display text-xl sm:text-2xl md:text-[28px] font-bold tracking-tight text-white uppercase leading-tight">
              {copy.welcomeTitle}
              <span className="block text-sm sm:text-base md:text-lg font-normal text-slate-400 mt-0.5 normal-case">
                {copy.welcomeSubtitle}
              </span>
            </h2>
          </div>

          <div className="lg:col-span-7 lg:border-l lg:border-white/10 lg:pl-8 space-y-2.5">
            <p className="text-sm text-slate-300 leading-relaxed">
              {copy.welcomeBody}
            </p>
            <motion.button
              type="button"
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.92 }}
              onClick={scrollToGallery}
              className="inline-flex items-center min-h-[36px] text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4ADE80] border-b border-[#4ADE80]/60 pb-0.5 hover:text-[#38BDF8] hover:border-[#38BDF8] transition-colors cursor-pointer"
            >
              {copy.welcomeCta}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
