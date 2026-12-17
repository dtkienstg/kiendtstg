import { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Heart,
  LayoutGrid,
  LogOut,
  Search,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { User } from 'firebase/auth';
import type { MomentCategory, ViewMode } from '../types/moment';
import { MOMENT_CATEGORIES } from '../utils/moments';

interface WorkspaceToolbarProps {
  selectedCategory: MomentCategory | 'Tất cả';
  onSelectCategory: (category: MomentCategory | 'Tất cả') => void;
  favoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  user: User | null;
  adminUsername?: string | null;
  isOwner: boolean;
  authBusy: boolean;
  onSignOut: () => void;
}

export function WorkspaceToolbar({
  selectedCategory,
  onSelectCategory,
  favoritesOnly,
  onToggleFavoritesOnly,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  user,
  adminUsername = null,
  isOwner,
  authBusy,
  onSignOut,
}: WorkspaceToolbarProps) {
  const allCategories: Array<MomentCategory | 'Tất cả'> = ['Tất cả', ...MOMENT_CATEGORIES];
  const [catBurst, setCatBurst] = useState<{ id: string; key: number } | null>(null);
  const [viewBurst, setViewBurst] = useState<{ id: string; key: number } | null>(null);
  const [favBurstKey, setFavBurstKey] = useState(0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-3 pb-4 border-b border-white/10"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Lọc theo chủ đề"
          className="flex md:flex-wrap items-center gap-1.5 overflow-x-auto md:overflow-visible no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 py-0.5 snap-x"
        >
          {allCategories.map((category) => {
            const isSelected = selectedCategory === category;
            const isBursting = catBurst?.id === category;
            return (
              <motion.button
                key={category}
                type="button"
                role="tab"
                aria-selected={isSelected}
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.86 }}
                transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                onClick={() => {
                  setCatBurst({ id: category, key: Date.now() });
                  onSelectCategory(category);
                }}
                className={`relative overflow-hidden snap-start min-h-[38px] md:min-h-0 px-3.5 md:px-3 py-1.5 md:py-1 text-xs font-medium rounded-full border transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'text-white border-transparent'
                    : 'bg-[#0A0A0D] border-white/10 text-slate-300 hover:text-white hover:border-[#38BDF8]/50 hover:bg-[#13151C] hover:shadow-[0_6px_18px_-8px_rgba(56,189,248,0.45)]'
                }`}
              >
                {isBursting && (
                  <motion.span
                    key={catBurst.key}
                    aria-hidden="true"
                    initial={{ scale: 0.2, opacity: 0.85 }}
                    animate={{ scale: 1.8, opacity: 0 }}
                    transition={{ duration: 0.46, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-0 rounded-full bg-[#38BDF8]/40"
                  />
                )}
                {isSelected && (
                  <motion.span
                    layoutId="workspace-category-bg"
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className="absolute inset-0 bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] rounded-full shadow-[0_0_22px_-4px_rgba(56,189,248,0.7)]"
                  />
                )}
                <span className="relative z-10">{category}</span>
              </motion.button>
            );
          })}
        </div>

        {(user || adminUsername) && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-0.5 min-h-[36px] bg-[#0B0B0F] border border-white/15 rounded-full shrink-0">
              <span className="text-xs text-slate-200 max-w-[220px] truncate">
                {adminUsername
                  ? `Quản trị viên (${adminUsername})`
                  : `${user?.displayName || user?.email}${isOwner ? '' : ' (Chỉ xem)'}`}
              </span>
              <motion.button
                type="button"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.84 }}
                onClick={onSignOut}
                disabled={authBusy}
                aria-label="Đăng xuất tài khoản quản trị"
                className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </motion.button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative w-full sm:w-68">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm tiêu đề, địa điểm, cảm xúc..."
            aria-label="Tìm kiếm khoảnh khắc"
            className="w-full min-h-[42px] sm:min-h-0 pl-9 pr-9 py-2 sm:py-1 text-sm sm:text-xs bg-[#0A0A0D] border border-white/15 rounded-full text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] transition-colors"
          />
          {searchQuery && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.8 }}
              onClick={() => onSearchChange('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </motion.button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 overflow-x-auto no-scrollbar py-0.5">
          <motion.button
            type="button"
            whileHover={{ y: -1.5, scale: 1.03 }}
            whileTap={{ scale: 0.86 }}
            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
            aria-pressed={favoritesOnly}
            onClick={() => {
              setFavBurstKey((k) => k + 1);
              onToggleFavoritesOnly();
            }}
            className={`relative overflow-hidden inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-full border transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
              favoritesOnly
                ? 'bg-[#2563EB]/25 border-[#38BDF8]/70 text-[#38BDF8] shadow-[0_0_20px_-6px_rgba(56,189,248,0.65)]'
                : 'bg-[#0A0A0D] border-white/15 text-slate-300 hover:text-white hover:border-[#38BDF8]/50 hover:bg-[#13151C]'
            }`}
          >
            {favBurstKey > 0 && (
              <motion.span
                key={favBurstKey}
                aria-hidden="true"
                initial={{ scale: 0.25, opacity: 0.8 }}
                animate={{ scale: 1.85, opacity: 0 }}
                transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0 rounded-full bg-[#38BDF8]/40"
              />
            )}
            <Heart
              className={`w-3.5 h-3.5 relative z-10 ${favoritesOnly ? 'fill-[#38BDF8] text-[#38BDF8]' : ''}`}
              aria-hidden="true"
            />
            <span className="relative z-10">Yêu thích</span>
          </motion.button>

          <div className="flex items-center p-0.5 bg-[#0A0A0D] border border-white/12 rounded-full shrink-0">
            {(
              [
                { id: 'editorial' as ViewMode, label: 'Tạp chí', Icon: BookOpen },
                { id: 'grid' as ViewMode, label: 'Lưới ảnh', Icon: LayoutGrid },
                { id: 'timeline' as ViewMode, label: 'Dòng thời gian', Icon: CalendarDays },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = viewMode === id;
              const bursting = viewBurst?.id === id;
              return (
                <motion.button
                  key={id}
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.86 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  aria-pressed={active}
                  onClick={() => {
                    setViewBurst({ id, key: Date.now() });
                    onViewModeChange(id);
                  }}
                  className={`relative overflow-hidden inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {bursting && (
                    <motion.span
                      key={viewBurst.key}
                      aria-hidden="true"
                      initial={{ scale: 0.25, opacity: 0.85 }}
                      animate={{ scale: 1.75, opacity: 0 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute inset-0 rounded-full bg-[#38BDF8]/40"
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId="workspace-viewmode-bg"
                      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                      className="absolute inset-0 bg-[#1B2230] border border-[#38BDF8]/45 rounded-full shadow-[0_0_16px_-4px_rgba(56,189,248,0.5)]"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
