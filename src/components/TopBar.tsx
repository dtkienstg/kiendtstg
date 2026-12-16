import { useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import { LogIn, LogOut, Plus } from 'lucide-react';
import type { ViewMode } from '../types/moment';
import { BotanicalOrnament } from './BotanicalOrnament';
import { MotionButton } from './MotionButton';

interface TopBarProps {
  brandName: string;
  isSignedIn: boolean;
  isOwner: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenCreate: () => void;
  onSelectView: (mode: ViewMode) => void;
  onEditBrand: () => void;
}

export function TopBar({
  brandName,
  isSignedIn,
  isOwner,
  authBusy,
  onSignIn,
  onSignOut,
  onOpenCreate,
  onSelectView,
  onEditBrand,
}: TopBarProps) {
  const { scrollY, scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState<'editorial' | 'timeline' | 'chu-de' | 'gioi-thieu'>('editorial');
  const [clickBurst, setClickBurst] = useState<{ id: string; key: number } | null>(null);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setScrolled(latest > 24);
  });

  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  const triggerBurst = (id: 'editorial' | 'timeline' | 'chu-de' | 'gioi-thieu') => {
    setActiveNav(id);
    setClickBurst({ id, key: Date.now() });
  };

  const handleNavGallery = (mode: ViewMode) => {
    triggerBurst(mode === 'timeline' ? 'timeline' : 'editorial');
    onSelectView(mode);
    const el = document.getElementById('thu-vien');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navItems: Array<
    | { id: 'editorial' | 'timeline'; type: 'button'; label: string; mode: ViewMode }
    | { id: 'chu-de' | 'gioi-thieu'; type: 'link'; label: string; href: string }
  > = [
    { id: 'editorial', type: 'button', label: 'Thư viện', mode: 'editorial' },
    { id: 'timeline', type: 'button', label: 'Dòng thời gian', mode: 'timeline' },
    { id: 'chu-de', type: 'link', label: 'Chủ đề', href: '#chu-de' },
    { id: 'gioi-thieu', type: 'link', label: 'Giới thiệu', href: '#gioi-thieu' },
  ];

  return (
    <header
      className={`sticky top-0 z-30 transition-all duration-300 border-b ${
        scrolled
          ? 'bg-[#000000]/92 backdrop-blur-md border-white/15 shadow-[0_12px_36px_-18px_rgba(0,0,0,0.9)]'
          : 'bg-[#000000]/98 backdrop-blur-sm border-white/10'
      }`}
    >
      <motion.div
        aria-hidden="true"
        style={{ scaleX, transformOrigin: 'left' }}
        className="h-[2px] w-full bg-gradient-to-r from-[#4ADE80] via-[#2DD4BF] to-[#2563EB] absolute top-0 left-0 right-0"
      />
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 h-14 flex items-center justify-between gap-8">
        <motion.a
          href="#top"
          whileHover={{ x: 2 }}
          whileTap={{ scale: 0.92 }}
          onDoubleClick={
            isOwner
              ? (e) => {
                  e.preventDefault();
                  onEditBrand();
                }
              : undefined
          }
          title={isOwner ? 'Nhấp đúp để đổi tên thương hiệu' : undefined}
          className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#38BDF8] rounded-sm"
        >
          <BotanicalOrnament category="crest" className="w-5 h-5 text-[#4ADE80]" />
          <span>{brandName}</span>
        </motion.a>

        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-6 text-[11px] font-semibold uppercase tracking-[0.15em]"
        >
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            const isBursting = clickBurst?.id === item.id;
            const inner = (
              <>
                {isBursting && (
                  <motion.span
                    key={clickBurst.key}
                    aria-hidden="true"
                    initial={{ scale: 0.5, opacity: 0.85 }}
                    animate={{ scale: 1.55, opacity: 0 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-0 rounded-full bg-[#38BDF8]/35 border border-[#38BDF8]/60"
                  />
                )}
                {isActive && (
                  <motion.span
                    layoutId="topbar-nav-active"
                    transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full bg-white/[0.08] border border-[#38BDF8]/35 shadow-[0_0_16px_-4px_rgba(56,189,248,0.45)]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-0.5 left-3 right-3 h-[1.5px] bg-gradient-to-r from-[#4ADE80] to-[#38BDF8] origin-left transition-transform duration-200 ease-out ${
                    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </>
            );

            if (item.type === 'button') {
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.86, y: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                  onClick={() => handleNavGallery(item.mode)}
                  className={`group relative uppercase px-3 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#38BDF8] ${
                    isActive ? 'text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {inner}
                </motion.button>
              );
            }

            return (
              <motion.a
                key={item.id}
                href={item.href}
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.86, y: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                onClick={() => triggerBurst(item.id)}
                className={`group relative uppercase px-3 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#38BDF8] ${
                  isActive ? 'text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {inner}
              </motion.a>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          {isOwner ? (
            <MotionButton
              onClick={onOpenCreate}
              withSheen
              className="group px-4 py-1.5 text-xs font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-full hover:brightness-110 shadow-[0_10px_26px_-10px_rgba(37,99,235,0.7)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lưu khoảnh khắc</span>
            </MotionButton>
          ) : isSignedIn ? (
            <MotionButton
              onClick={onSignOut}
              disabled={authBusy}
              rippleColor="rgba(255, 255, 255, 0.16)"
              className="px-4 py-1.5 text-xs font-semibold bg-white/8 border border-white/15 text-slate-200 rounded-full hover:bg-white/14 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </MotionButton>
          ) : (
            <MotionButton
              onClick={onSignIn}
              disabled={authBusy}
              rippleColor="rgba(56, 189, 248, 0.25)"
              className="px-4 py-1.5 text-xs font-semibold bg-white/8 border border-white/15 text-slate-200 rounded-full hover:border-[#38BDF8]/60 hover:bg-white/14 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>{authBusy ? 'Đang kết nối...' : 'Đăng nhập'}</span>
            </MotionButton>
          )}
        </div>
      </div>
    </header>
  );
}
