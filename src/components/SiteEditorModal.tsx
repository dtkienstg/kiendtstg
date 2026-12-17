import { useEffect, useState, type FormEvent } from 'react';
import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { SiteCopy, SiteEditorSection } from '../types/siteCopy';
import {
  DEFAULT_SITE_COPY,
  SITE_COPY_LIMITS,
  sanitizeSiteCopy,
} from '../utils/siteCopy';
import { MotionButton } from './MotionButton';

interface SiteEditorModalProps {
  isOpen: boolean;
  initialSection?: SiteEditorSection;
  currentCopy: SiteCopy;
  onClose: () => void;
  onSave: (nextCopy: SiteCopy) => Promise<void> | void;
  onReset: () => Promise<void> | void;
}

const SECTION_TABS: Array<{ id: SiteEditorSection; label: string }> = [
  { id: 'marquee', label: 'Chữ chạy' },
  { id: 'hero', label: 'Đầu trang' },
  { id: 'welcome', label: 'Lời chào & Thư viện' },
  { id: 'about', label: 'Chủ đề & Giới thiệu' },
];

export function SiteEditorModal({
  isOpen,
  initialSection = 'marquee',
  currentCopy,
  onClose,
  onSave,
  onReset,
}: SiteEditorModalProps) {
  const [activeTab, setActiveTab] = useState<SiteEditorSection>(initialSection);
  const [draft, setDraft] = useState<SiteCopy>(currentCopy);
  const [newPhrase, setNewPhrase] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialSection);
    setDraft(sanitizeSiteCopy(currentCopy));
    setNewPhrase('');
    setErrorMsg('');
  }, [isOpen, initialSection, currentCopy]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleUpdatePhrase = (index: number, value: string) => {
    setDraft((prev) => {
      const next = [...prev.marqueePhrases];
      next[index] = value;
      return { ...prev, marqueePhrases: next };
    });
  };

  const handleRemovePhrase = (index: number) => {
    setDraft((prev) => {
      if (prev.marqueePhrases.length <= 1) return prev;
      return {
        ...prev,
        marqueePhrases: prev.marqueePhrases.filter((_, idx) => idx !== index),
      };
    });
  };

  const handleAddPhrase = () => {
    const trimmed = newPhrase.trim().slice(0, SITE_COPY_LIMITS.MARQUEE_PHRASE_MAX);
    if (!trimmed) return;
    if (draft.marqueePhrases.length >= SITE_COPY_LIMITS.MARQUEE_COUNT_MAX) return;
    setDraft((prev) => ({
      ...prev,
      marqueePhrases: [...prev.marqueePhrases, trimmed],
    }));
    setNewPhrase('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const cleaned = sanitizeSiteCopy(draft);
      await onSave(cleaned);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể lưu nội dung trang web. Vui lòng thử lại.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetAll = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      setDraft(sanitizeSiteCopy(DEFAULT_SITE_COPY));
      await onReset();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể khôi phục mặc định.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="site-editor-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="site-editor-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            key="site-editor-panel"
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
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2563EB]">
                  Tùy chỉnh trực tiếp trên web
                </p>
                <h2
                  id="site-editor-title"
                  className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] mt-0.5 tracking-tight"
                >
                  Chỉnh sửa chữ chạy & tiêu đề trang
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Mẹo: Nhấp đúp trực tiếp vào tiêu đề, dải chữ chạy hoặc chân trang bất kỳ để mở nhanh mục sửa tương ứng (hoặc nhấn Alt + E).
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng trình chỉnh sửa nội dung"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 sm:px-6 pt-3 border-b border-slate-200 bg-[#F8FAFC] flex overflow-x-auto no-scrollbar gap-1.5">
              {SECTION_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[#2563EB]'
                        : 'text-slate-500 hover:text-[#0F172A]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="site-editor-tab-line"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2563EB]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
              {activeTab === 'marquee' && (
                <div className="space-y-4">
                  <div className="p-3.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl space-y-1">
                    <p className="text-xs font-semibold text-[#0F172A]">
                      Các dòng chữ chạy ngang bên dưới phần mở đầu
                    </p>
                    <p className="text-xs text-slate-600">
                      Bạn có thể sửa từng cụm từ, xóa bớt hoặc thêm câu mới (tối đa{' '}
                      {SITE_COPY_LIMITS.MARQUEE_COUNT_MAX} cụm). Sau khi bấm Lưu, dải chữ chạy trên web sẽ đổi ngay lập tức.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {draft.marqueePhrases.map((phrase, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-400 w-5 text-right shrink-0">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={phrase}
                          maxLength={SITE_COPY_LIMITS.MARQUEE_PHRASE_MAX}
                          aria-label={`Cụm chữ chạy ${idx + 1}`}
                          onChange={(e) => handleUpdatePhrase(idx, e.target.value)}
                          placeholder="Nhập dòng chữ chạy..."
                          className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePhrase(idx)}
                          disabled={draft.marqueePhrases.length <= 1}
                          aria-label={`Xóa dòng chữ chạy ${idx + 1}`}
                          className="p-2 text-slate-400 hover:text-[#BE123C] disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {draft.marqueePhrases.length < SITE_COPY_LIMITS.MARQUEE_COUNT_MAX && (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={newPhrase}
                        maxLength={SITE_COPY_LIMITS.MARQUEE_PHRASE_MAX}
                        onChange={(e) => setNewPhrase(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddPhrase();
                          }
                        }}
                        placeholder="Thêm cụm chữ chạy mới..."
                        aria-label="Thêm cụm chữ chạy mới"
                        className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                      <MotionButton
                        onClick={handleAddPhrase}
                        rippleColor="rgba(37, 99, 235, 0.14)"
                        className="px-3.5 py-2 text-xs font-semibold bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] rounded-full hover:bg-[#DBEAFE] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Thêm dòng</span>
                      </MotionButton>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'hero' && (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="edit-brand-name" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Tên thương hiệu trên thanh đầu trang
                    </label>
                    <input
                      id="edit-brand-name"
                      type="text"
                      maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                      value={draft.brandName}
                      onChange={(e) => setDraft((p) => ({ ...p, brandName: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-hero-kicker" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Nhãn phụ trên tiêu đề chính
                    </label>
                    <input
                      id="edit-hero-kicker"
                      type="text"
                      maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                      value={draft.heroKicker}
                      onChange={(e) => setDraft((p) => ({ ...p, heroKicker: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-hero-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Tiêu đề lớn đầu trang
                    </label>
                    <input
                      id="edit-hero-title"
                      type="text"
                      maxLength={SITE_COPY_LIMITS.TITLE_MAX}
                      value={draft.heroTitle}
                      onChange={(e) => setDraft((p) => ({ ...p, heroTitle: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-hero-subtitle" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Đoạn mô tả mở đầu
                    </label>
                    <textarea
                      id="edit-hero-subtitle"
                      rows={3}
                      maxLength={SITE_COPY_LIMITS.BODY_MAX}
                      value={draft.heroSubtitle}
                      onChange={(e) => setDraft((p) => ({ ...p, heroSubtitle: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'welcome' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="edit-welcome-eyebrow" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Dòng dẫn lời chào
                      </label>
                      <input
                        id="edit-welcome-eyebrow"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.welcomeEyebrow}
                        onChange={(e) => setDraft((p) => ({ ...p, welcomeEyebrow: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-welcome-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Tên dải chào mừng
                      </label>
                      <input
                        id="edit-welcome-title"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.welcomeTitle}
                        onChange={(e) => setDraft((p) => ({ ...p, welcomeTitle: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-welcome-subtitle" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Phụ đề chào mừng
                      </label>
                      <input
                        id="edit-welcome-subtitle"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.welcomeSubtitle}
                        onChange={(e) => setDraft((p) => ({ ...p, welcomeSubtitle: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="edit-welcome-body" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Đoạn văn chào mừng
                    </label>
                    <textarea
                      id="edit-welcome-body"
                      rows={3}
                      maxLength={SITE_COPY_LIMITS.BODY_MAX}
                      value={draft.welcomeBody}
                      onChange={(e) => setDraft((p) => ({ ...p, welcomeBody: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="edit-welcome-cta" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Chữ liên kết khám phá
                      </label>
                      <input
                        id="edit-welcome-cta"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.welcomeCta}
                        onChange={(e) => setDraft((p) => ({ ...p, welcomeCta: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-gallery-kicker" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Nhãn phụ mục thư viện
                      </label>
                      <input
                        id="edit-gallery-kicker"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.galleryKicker}
                        onChange={(e) => setDraft((p) => ({ ...p, galleryKicker: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="edit-gallery-editorial" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Tiêu đề chế độ Tạp chí
                      </label>
                      <input
                        id="edit-gallery-editorial"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.galleryTitleEditorial}
                        onChange={(e) => setDraft((p) => ({ ...p, galleryTitleEditorial: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-gallery-grid" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Tiêu đề chế độ Lưới ảnh
                      </label>
                      <input
                        id="edit-gallery-grid"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.galleryTitleGrid}
                        onChange={(e) => setDraft((p) => ({ ...p, galleryTitleGrid: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-gallery-timeline" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Tiêu đề Dòng thời gian
                      </label>
                      <input
                        id="edit-gallery-timeline"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.galleryTitleTimeline}
                        onChange={(e) => setDraft((p) => ({ ...p, galleryTitleTimeline: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'about' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="edit-themes-kicker" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Nhãn phụ mục chủ đề
                      </label>
                      <input
                        id="edit-themes-kicker"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.themesKicker}
                        onChange={(e) => setDraft((p) => ({ ...p, themesKicker: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-themes-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Tiêu đề mục chủ đề
                      </label>
                      <input
                        id="edit-themes-title"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.TITLE_MAX}
                        value={draft.themesTitle}
                        onChange={(e) => setDraft((p) => ({ ...p, themesTitle: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="edit-themes-subtitle" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Mô tả mục chủ đề
                    </label>
                    <input
                      id="edit-themes-subtitle"
                      type="text"
                      maxLength={SITE_COPY_LIMITS.BODY_MAX}
                      value={draft.themesSubtitle}
                      onChange={(e) => setDraft((p) => ({ ...p, themesSubtitle: e.target.value }))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="edit-about-kicker" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Nhãn phụ phần giới thiệu
                      </label>
                      <input
                        id="edit-about-kicker"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.aboutKicker}
                        onChange={(e) => setDraft((p) => ({ ...p, aboutKicker: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-about-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Tiêu đề phần giới thiệu
                      </label>
                      <input
                        id="edit-about-title"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.TITLE_MAX}
                        value={draft.aboutTitle}
                        onChange={(e) => setDraft((p) => ({ ...p, aboutTitle: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="edit-about-p1" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Đoạn giới thiệu 1
                    </label>
                    <textarea
                      id="edit-about-p1"
                      rows={2}
                      maxLength={SITE_COPY_LIMITS.BODY_MAX}
                      value={draft.aboutParagraph1}
                      onChange={(e) => setDraft((p) => ({ ...p, aboutParagraph1: e.target.value }))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-about-p2" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Đoạn giới thiệu 2
                    </label>
                    <textarea
                      id="edit-about-p2"
                      rows={2}
                      maxLength={SITE_COPY_LIMITS.BODY_MAX}
                      value={draft.aboutParagraph2}
                      onChange={(e) => setDraft((p) => ({ ...p, aboutParagraph2: e.target.value }))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="edit-footer-left" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Chân trang bên trái
                      </label>
                      <input
                        id="edit-footer-left"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.TITLE_MAX}
                        value={draft.footerLeft}
                        onChange={(e) => setDraft((p) => ({ ...p, footerLeft: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-footer-right" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Chân trang bên phải
                      </label>
                      <input
                        id="edit-footer-right"
                        type="text"
                        maxLength={SITE_COPY_LIMITS.SHORT_TEXT_MAX}
                        value={draft.footerRight}
                        onChange={(e) => setDraft((p) => ({ ...p, footerRight: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-[#BE123C]" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="sticky bottom-0 -mx-6 -mb-6 px-6 py-4 bg-[#F8FAFC]/95 backdrop-blur-xs flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
                <MotionButton
                  onClick={handleResetAll}
                  disabled={saving}
                  rippleColor="rgba(15, 23, 42, 0.1)"
                  className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-600 rounded-full hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Khôi phục mặc định</span>
                </MotionButton>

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
                    disabled={saving}
                    withSheen
                    className="group px-5 py-2 text-xs font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-full hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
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
