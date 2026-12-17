import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { ArrowUp, Lock } from 'lucide-react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useScroll,
} from 'motion/react';
import {
  AdminAuthModal,
  type AdminSessionInfo,
} from './components/AdminAuthModal';
import { BentoGallery } from './components/BentoGallery';
import { CollectionsAndAbout } from './components/CollectionsAndAbout';
import { EditorialMarquee } from './components/EditorialMarquee';
import { EditorialSpreads } from './components/EditorialSpreads';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroSection } from './components/HeroSection';
import { MomentFormModal } from './components/MomentFormModal';
import { MomentLightboxModal } from './components/MomentLightboxModal';
import { MotionButton } from './components/MotionButton';
import { SiteEditorModal } from './components/SiteEditorModal';
import { TimelineView } from './components/TimelineView';
import { TopBar } from './components/TopBar';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { SEED_MOMENTS } from './data/seedMoments';
import { auth, googleProvider, testConnection } from './firebase/config';
import {
  createPublicMomentInFirestore,
  deletePublicMomentInFirestore,
  ensureUserProfile,
  migrateLegacyUserDocsToPublicIfEmpty,
  resetPublicSiteCopyInFirestore,
  savePublicSiteCopyInFirestore,
  subscribePublicMoments,
  subscribePublicSiteCopy,
  togglePublicFavoriteInFirestore,
  updatePublicMomentInFirestore,
} from './firebase/momentsService';
import type {
  MomentCategory,
  MomentInput,
  MomentItem,
  ViewMode,
} from './types/moment';
import type { SiteCopy, SiteEditorSection } from './types/siteCopy';
import { getApiUrl, isStaticHostWithoutApi } from './utils/apiBase';
import {
  EMPTY_ARCHIVE_OVERLAY,
  mergePublicMoments,
  resolveActiveSiteCopy,
  type ArchiveOverlayState,
} from './utils/archiveMerge';
import { deleteLocalMedia } from './utils/mediaStorage';
import {
  computeArchiveStats,
  filterMoments,
  generateMomentId,
  sortMomentsDescending,
} from './utils/moments';
import { isSiteOwnerUser, SITE_OWNER_EMAIL } from './utils/ownerAuth';
import { DEFAULT_SITE_COPY, sanitizeSiteCopy } from './utils/siteCopy';

function MomentArchiveApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [adminSession, setAdminSession] = useState<AdminSessionInfo | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalError, setAuthModalError] = useState<string | null>(null);

  const [publicMoments, setPublicMoments] = useState<MomentItem[]>([]);
  const [publicLoaded, setPublicLoaded] = useState(false);
  const [serverOverlay, setServerOverlay] = useState<ArchiveOverlayState>(
    EMPTY_ARCHIVE_OVERLAY,
  );
  const [seedingCloud, setSeedingCloud] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [firestoreSiteCopy, setFirestoreSiteCopy] = useState<SiteCopy | null>(null);
  const [siteEditorOpen, setSiteEditorOpen] = useState(false);
  const [siteEditorSection, setSiteEditorSection] =
    useState<SiteEditorSection>('marquee');

  const [selectedCategory, setSelectedCategory] = useState<
    MomentCategory | 'Tất cả'
  >('Tất cả');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('editorial');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingMoment, setEditingMoment] = useState<MomentItem | null>(null);
  const [activeLightboxId, setActiveLightboxId] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const migratedForUidRef = useRef<string | null>(null);
  const { scrollY } = useScroll();

  const isGoogleOwner = useMemo(() => isSiteOwnerUser(user), [user]);
  const isOwner = useMemo(
    () => isGoogleOwner || Boolean(adminSession?.token),
    [isGoogleOwner, adminSession],
  );

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setShowScrollTop(latest > 420);
  });

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isOwner) return;
      if (e.altKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setSiteEditorOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOwner]);

  useEffect(() => {
    if (!isOwner) {
      setSiteEditorOpen(false);
      setFormModalOpen(false);
      setEditingMoment(null);
    }
  }, [isOwner]);

  useEffect(() => {
    void getRedirectResult(auth)
      .then(async (result) => {
        if (result?.user && !isSiteOwnerUser(result.user)) {
          const pickedEmail = result.user.email || 'chưa xác định';
          await signOut(auth).catch(() => {});
          const msg = `Tài khoản Google "${pickedEmail}" không phải chủ sở hữu. Vui lòng chọn đúng Gmail ${SITE_OWNER_EMAIL}.`;
          setAuthModalError(msg);
          setStatusError(msg);
          setAuthModalOpen(true);
        }
      })
      .catch((err) => {
        const code = (err as { code?: string })?.code;
        let msg = '';
        if (code === 'auth/unauthorized-domain') {
          msg = `Tên miền ${window.location.hostname} chưa được thêm vào Authorized domains trong Firebase Authentication.`;
        } else if (code === 'auth/disallowed-useragent') {
          msg =
            'Google chặn đăng nhập trong trình duyệt tích hợp (Zalo/Facebook/TikTok). Hãy mở liên kết này bằng Safari hoặc Chrome.';
        }
        if (msg) {
          setAuthModalError(msg);
          setStatusError(msg);
          setAuthModalOpen(true);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserProfile(
            nextUser.uid,
            nextUser.displayName || 'Người lưu giữ',
          );
        } catch (err) {
          setStatusError(
            err instanceof Error
              ? err.message
              : 'Không thể đồng bộ hồ sơ người dùng.',
          );
        }
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubMoments = subscribePublicMoments(
      (items) => {
        setPublicMoments(sortMomentsDescending(items));
        setPublicLoaded(true);
      },
      (err) => {
        setStatusError(err.message);
        setPublicLoaded(true);
      },
    );

    const unsubCopy = subscribePublicSiteCopy(
      (remoteCopy) => {
        setFirestoreSiteCopy(remoteCopy ? sanitizeSiteCopy(remoteCopy) : null);
      },
      () => {
        // Keep default copy if public_site/siteCopy is unavailable
      },
    );

    if (!isStaticHostWithoutApi()) {
      fetch(getApiUrl('/api/archive'))
        .then(async (res) => {
          const contentType = res.headers.get('content-type') || '';
          if (!res.ok || !contentType.includes('application/json')) return null;
          return (await res.json()) as ArchiveOverlayState;
        })
        .then((overlay) => {
          if (overlay) {
            setServerOverlay(overlay);
          }
        })
        .catch(() => {
          // Ignore transient archive overlay read failures
        });
    }

    return () => {
      unsubMoments();
      unsubCopy();
    };
  }, []);

  useEffect(() => {
    if (!authReady || !isGoogleOwner || !user || !publicLoaded) return;
    if (publicMoments.length > 0) return;
    if (migratedForUidRef.current === user.uid) return;
    migratedForUidRef.current = user.uid;
    void migrateLegacyUserDocsToPublicIfEmpty(user.uid);
  }, [authReady, isGoogleOwner, user, publicLoaded, publicMoments.length]);

  const moments = useMemo(
    () =>
      mergePublicMoments(
        publicMoments,
        SEED_MOMENTS,
        serverOverlay,
        publicLoaded,
        isGoogleOwner,
      ),
    [publicMoments, serverOverlay, publicLoaded, isGoogleOwner],
  );

  const siteCopy = useMemo(
    () =>
      resolveActiveSiteCopy(
        firestoreSiteCopy,
        serverOverlay.siteCopy,
        DEFAULT_SITE_COPY,
      ),
    [firestoreSiteCopy, serverOverlay.siteCopy],
  );

  const filteredMoments = useMemo(
    () =>
      filterMoments(moments, {
        category: selectedCategory,
        searchQuery,
        favoritesOnly,
      }),
    [moments, selectedCategory, searchQuery, favoritesOnly],
  );

  const stats = useMemo(() => computeArchiveStats(moments), [moments]);

  const showcaseMoments = useMemo(() => {
    if (moments.length === 0) return [];
    const favorites = moments.filter((m) => m.isFavorite);
    const rest = moments.filter((m) => !m.isFavorite);
    return [...favorites, ...rest].slice(0, 4);
  }, [moments]);

  const activeLightboxIndex = useMemo(() => {
    if (!activeLightboxId) return -1;
    return filteredMoments.findIndex((m) => m.id === activeLightboxId);
  }, [activeLightboxId, filteredMoments]);

  const activeLightboxMoment =
    activeLightboxIndex >= 0 ? filteredMoments[activeLightboxIndex] : null;

  const callAdminArchiveApi = useCallback(
    async (
      url: string,
      method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
      body?: unknown,
    ): Promise<ArchiveOverlayState> => {
      const token = adminSession?.token;
      if (!token) {
        throw new Error('Phiên đăng nhập quản trị không còn hiệu lực.');
      }
      const res = await fetch(getApiUrl(url), {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const payload = (await res.json().catch(() => ({}))) as Partial<
        ArchiveOverlayState & { error?: string }
      >;
      if (res.status === 401) {
        setAdminSession(null);
        throw new Error(
          payload.error || 'Phiên đăng nhập quản trị đã hết hạn. Vui lòng đăng nhập lại.',
        );
      }
      if (!res.ok) {
        throw new Error(payload.error || 'Không thể lưu thay đổi lên máy chủ.');
      }
      const nextOverlay: ArchiveOverlayState = {
        upsertedMoments: Array.isArray(payload.upsertedMoments)
          ? payload.upsertedMoments
          : [],
        deletedMomentIds: Array.isArray(payload.deletedMomentIds)
          ? payload.deletedMomentIds
          : [],
        siteCopy: payload.siteCopy ?? null,
        updatedAtMs:
          typeof payload.updatedAtMs === 'number' ? payload.updatedAtMs : Date.now(),
      };
      setServerOverlay(nextOverlay);
      return nextOverlay;
    },
    [adminSession],
  );

  const handleGoogleSignIn = async (): Promise<boolean> => {
    setAuthBusy(true);
    setStatusError(null);
    setAuthModalError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isSiteOwnerUser(cred.user)) {
        const pickedEmail = cred.user.email || 'chưa xác định';
        await signOut(auth).catch(() => {});
        const msg = `Tài khoản Google "${pickedEmail}" không có quyền quản trị. Vui lòng chọn đúng Gmail ${SITE_OWNER_EMAIL}.`;
        setAuthModalError(msg);
        return false;
      }
      return true;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return true;
        } catch (redirectErr) {
          const msg =
            redirectErr instanceof Error
              ? redirectErr.message
              : 'Không thể chuyển hướng đăng nhập Google.';
          setAuthModalError(msg);
          return false;
        }
      }

      let message = 'Không thể đăng nhập Google. Vui lòng thử lại.';
      if (code === 'auth/unauthorized-domain') {
        message = `Tên miền "${window.location.hostname}" chưa được cấp phép trong Firebase Authentication (Authorized domains).`;
      } else if (code === 'auth/disallowed-useragent') {
        message =
          'Google chặn đăng nhập trong trình duyệt tích hợp (Zalo / Facebook / TikTok). Vui lòng mở bằng Safari hoặc Chrome.';
      } else if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        message = 'Bạn đã đóng bảng chọn tài khoản Google trước khi hoàn tất.';
      } else if (code === 'auth/network-request-failed') {
        message = 'Kết nối mạng bị gián đoạn khi liên hệ Google. Vui lòng thử lại.';
      } else if (err instanceof Error && err.message) {
        message = err.message;
      }

      setAuthModalError(message);
      setStatusError(message);
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      setAdminSession(null);
      if (user) {
        await signOut(auth);
      }
      setActiveLightboxId(null);
      setFormModalOpen(false);
      setSiteEditorOpen(false);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleOpenCreate = useCallback(() => {
    if (!isOwner) return;
    setEditingMoment(null);
    setFormModalOpen(true);
  }, [isOwner]);

  const handleOpenEdit = useCallback(
    (moment: MomentItem) => {
      if (!isOwner) return;
      setActiveLightboxId(null);
      setEditingMoment(moment);
      setFormModalOpen(true);
    },
    [isOwner],
  );

  const handleOpenSiteEditor = useCallback(
    (section: SiteEditorSection = 'marquee') => {
      if (!isOwner) return;
      window.getSelection()?.removeAllRanges();
      setSiteEditorSection(section);
      setSiteEditorOpen(true);
    },
    [isOwner],
  );

  const handleSaveSiteCopy = async (nextCopy: SiteCopy) => {
    if (!isOwner) return;
    const cleaned = sanitizeSiteCopy(nextCopy);
    if (adminSession?.token) {
      await callAdminArchiveApi('/api/archive/site-copy', 'PUT', {
        copy: cleaned,
      });
      return;
    }
    if (isGoogleOwner && user) {
      await savePublicSiteCopyInFirestore(user.uid, cleaned);
    }
  };

  const handleResetSiteCopy = async () => {
    if (!isOwner) return;
    if (adminSession?.token) {
      await callAdminArchiveApi('/api/archive/site-copy', 'DELETE');
      return;
    }
    if (isGoogleOwner) {
      await resetPublicSiteCopyInFirestore();
    }
  };

  const handleSaveMoment = async (input: MomentInput, editingId?: string) => {
    if (!isOwner) return;
    if (adminSession?.token) {
      const targetId = editingId || generateMomentId();
      const baseline = editingId
        ? moments.find((m) => m.id === editingId) ?? null
        : null;
      await callAdminArchiveApi(
        editingId
          ? `/api/archive/moments/${encodeURIComponent(targetId)}`
          : '/api/archive/moments',
        editingId ? 'PUT' : 'POST',
        { id: targetId, input, baseline },
      );
      return;
    }
    if (isGoogleOwner && user) {
      if (editingId) {
        await updatePublicMomentInFirestore(editingId, input);
      } else {
        const newId = generateMomentId();
        await createPublicMomentInFirestore(user.uid, newId, input);
      }
    }
  };

  const handleToggleFavorite = async (moment: MomentItem) => {
    if (!isOwner) return;
    if (adminSession?.token) {
      await callAdminArchiveApi(
        `/api/archive/moments/${encodeURIComponent(moment.id)}/favorite`,
        'PATCH',
        { isFavorite: !moment.isFavorite, fallbackMoment: moment },
      );
      return;
    }
    if (isGoogleOwner) {
      await togglePublicFavoriteInFirestore(moment.id, !moment.isFavorite);
    }
  };

  const handleDeleteMoment = async (moment: MomentItem) => {
    if (!isOwner) return;
    if (moment.localMediaKey) {
      await deleteLocalMedia(moment.localMediaKey);
    }
    if (adminSession?.token) {
      await callAdminArchiveApi(
        `/api/archive/moments/${encodeURIComponent(moment.id)}`,
        'DELETE',
      );
      setActiveLightboxId(null);
      return;
    }
    if (isGoogleOwner) {
      await deletePublicMomentInFirestore(moment.id);
      setActiveLightboxId(null);
    }
  };

  const handleSeedCloudSamples = async () => {
    if (!isOwner || seedingCloud) return;
    setSeedingCloud(true);
    setStatusError(null);
    try {
      for (const sample of SEED_MOMENTS) {
        const input: MomentInput = {
          title: sample.title,
          story: sample.story,
          date: sample.date,
          category: sample.category,
          location: sample.location,
          mood: sample.mood,
          imageUrl: sample.imageUrl,
          localMediaKey: sample.localMediaKey,
          aspectRatio: sample.aspectRatio,
          isFavorite: sample.isFavorite,
        };
        if (adminSession?.token) {
          await callAdminArchiveApi('/api/archive/moments', 'POST', {
            id: sample.id,
            input,
            baseline: sample,
          });
        } else if (isGoogleOwner && user) {
          await createPublicMomentInFirestore(user.uid, sample.id, input);
        }
      }
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Không thể nạp bộ ảnh mẫu.',
      );
    } finally {
      setSeedingCloud(false);
    }
  };

  const handleSelectCategoryAndScroll = (category: MomentCategory) => {
    setSelectedCategory(category);
    const el = document.getElementById('thu-vien');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenTimelineFromHero = () => {
    setViewMode('timeline');
    const el = document.getElementById('thu-vien');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const hasActiveFilters =
    selectedCategory !== 'Tất cả' || favoritesOnly || searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen bg-[#000000] text-slate-50 flex flex-col">
      <TopBar
        brandName={siteCopy.brandName}
        isSignedIn={Boolean(user || adminSession)}
        isOwner={isOwner}
        authBusy={authBusy}
        onSignIn={() => {
          setAuthModalError(null);
          setAuthModalOpen(true);
        }}
        onSignOut={handleSignOut}
        onOpenCreate={handleOpenCreate}
        onSelectView={setViewMode}
        onEditBrand={() => handleOpenSiteEditor('hero')}
      />

      <main className="flex-1 overflow-x-clip">
        {user && !isOwner && (
          <div
            role="status"
            className="bg-[#12101A] border-b border-[#FB7185]/35 px-4 py-3 text-xs text-slate-200"
          >
            <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
              <span className="inline-flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-[#FB7185] shrink-0" aria-hidden="true" />
                <span>
                  Đang đăng nhập <strong>{user.email}</strong> (chỉ xem). Chủ sở hữu:{' '}
                  <strong className="text-[#4ADE80]">{SITE_OWNER_EMAIL}</strong>.
                </span>
              </span>
              <button
                type="button"
                onClick={async () => {
                  await handleSignOut();
                  setAuthModalError(null);
                  setAuthModalOpen(true);
                }}
                className="font-semibold text-[#38BDF8] hover:underline cursor-pointer shrink-0"
              >
                Chọn lại tài khoản
              </button>
            </div>
          </div>
        )}

        <HeroSection
          copy={siteCopy}
          showcaseMoments={showcaseMoments}
          stats={stats}
          canEdit={isOwner}
          onOpenCreate={handleOpenCreate}
          onOpenTimeline={handleOpenTimelineFromHero}
          onOpenMoment={(m) => setActiveLightboxId(m.id)}
          onEditSection={handleOpenSiteEditor}
        />

        <EditorialMarquee
          phrases={siteCopy.marqueePhrases}
          canEdit={isOwner}
          onEditMarquee={() => handleOpenSiteEditor('marquee')}
        />

        <section
          id="thu-vien"
          className="scroll-mt-14 bg-[#000000] border-t border-white/10"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-5 md:px-8 py-7 sm:py-8 md:py-9 space-y-4 sm:space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              onDoubleClick={isOwner ? () => handleOpenSiteEditor('welcome') : undefined}
              title={isOwner ? 'Nhấp đúp để chỉnh sửa tiêu đề thư viện' : undefined}
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 select-none"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#38BDF8]">
                  {siteCopy.galleryKicker}
                </p>
                <h2 className="font-display text-2xl md:text-3xl font-bold text-white tracking-tight mt-0.5">
                  {viewMode === 'editorial'
                    ? siteCopy.galleryTitleEditorial
                    : viewMode === 'grid'
                    ? siteCopy.galleryTitleGrid
                    : siteCopy.galleryTitleTimeline}
                </h2>
              </div>
              <p className="text-xs font-mono tabular-nums text-slate-400">
                Hiển thị {filteredMoments.length} / {moments.length} mục
              </p>
            </motion.div>

            <WorkspaceToolbar
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              favoritesOnly={favoritesOnly}
              onToggleFavoritesOnly={() => setFavoritesOnly((prev) => !prev)}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              user={user}
              adminUsername={adminSession?.username ?? null}
              isOwner={isOwner}
              authBusy={authBusy}
              onSignOut={handleSignOut}
            />

            {user && !isOwner && (
              <div
                role="status"
                className="p-4 bg-[#0A0A0E] border border-white/15 rounded-xl text-xs text-slate-300 flex flex-wrap items-center justify-between gap-3"
              >
                <span className="inline-flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>
                    Tài khoản <strong>{user.email}</strong> đang ở chế độ chỉ xem. Chỉ chủ sở hữu (
                    {SITE_OWNER_EMAIL}) mới có quyền chỉnh sửa nội dung web.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await handleSignOut();
                    setAuthModalError(null);
                    setAuthModalOpen(true);
                  }}
                  className="font-semibold text-[#38BDF8] hover:underline cursor-pointer"
                >
                  Đổi tài khoản
                </button>
              </div>
            )}

            {statusError && (
              <div
                role="alert"
                className="p-4 bg-[#2A0B12] border border-[#FB7185]/40 rounded-xl text-sm text-[#FECDD3] flex items-center justify-between gap-4"
              >
                <span className="break-words">{statusError}</span>
                <button
                  type="button"
                  onClick={() => setStatusError(null)}
                  className="text-xs font-medium underline shrink-0 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            )}

            {!publicLoaded ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="bg-[#08080B] border border-white/10 rounded-2xl overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/3] bg-white/[0.05]" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 w-1/2 bg-white/[0.06] rounded" />
                      <div className="h-5 w-3/4 bg-white/[0.06] rounded" />
                      <div className="h-4 w-full bg-white/[0.05] rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredMoments.length === 0 ? (
              <div className="bg-[#08080B] border border-white/12 rounded-2xl p-10 md:p-14 text-center space-y-4">
                <h3 className="font-display text-2xl font-bold text-white">
                  {hasActiveFilters
                    ? 'Không tìm thấy khoảnh khắc phù hợp'
                    : 'Chưa có khoảnh khắc nào được đăng'}
                </h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  {hasActiveFilters
                    ? 'Thử đổi chủ đề, xóa từ khóa tìm kiếm hoặc tắt bộ lọc yêu thích để xem lại toàn bộ thư viện.'
                    : isOwner
                    ? 'Hãy bắt đầu đăng khoảnh khắc đầu tiên hoặc nạp bộ ảnh mẫu lên trang công khai.'
                    : 'Chủ sở hữu chưa đăng thêm khoảnh khắc mới.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {hasActiveFilters ? (
                    <MotionButton
                      onClick={() => {
                        setSelectedCategory('Tất cả');
                        setFavoritesOnly(false);
                        setSearchQuery('');
                      }}
                      className="px-4 py-2 text-xs font-semibold bg-white/10 border border-white/15 text-white rounded-full hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      Xóa bộ lọc
                    </MotionButton>
                  ) : isOwner ? (
                    <>
                      <MotionButton
                        onClick={handleOpenCreate}
                        withSheen
                        className="group px-4 py-2 text-xs font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-full hover:brightness-110 transition-all cursor-pointer"
                      >
                        Lưu khoảnh khắc đầu tiên
                      </MotionButton>
                      <MotionButton
                        onClick={handleSeedCloudSamples}
                        disabled={seedingCloud}
                        rippleColor="rgba(56, 189, 248, 0.16)"
                        className="px-4 py-2 text-xs font-semibold bg-white/10 border border-white/15 text-white rounded-full hover:border-[#38BDF8]/60 hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {seedingCloud ? 'Đang nạp...' : 'Nạp 6 khoảnh khắc mẫu'}
                      </MotionButton>
                    </>
                  ) : null}
                </div>
              </div>
            ) : viewMode === 'editorial' ? (
              <EditorialSpreads
                moments={filteredMoments}
                canEdit={isOwner}
                onOpenMoment={(m) => setActiveLightboxId(m.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            ) : viewMode === 'grid' ? (
              <BentoGallery
                moments={filteredMoments}
                canEdit={isOwner}
                onOpenMoment={(m) => setActiveLightboxId(m.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            ) : (
              <TimelineView
                moments={filteredMoments}
                canEdit={isOwner}
                onOpenMoment={(m) => setActiveLightboxId(m.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            )}
          </div>
        </section>

        <CollectionsAndAbout
          copy={siteCopy}
          moments={moments}
          canEdit={isOwner}
          onSelectCategoryAndScroll={handleSelectCategoryAndScroll}
          onOpenCreate={handleOpenCreate}
          onEditSection={handleOpenSiteEditor}
        />
      </main>

      <AdminAuthModal
        isOpen={authModalOpen}
        googleBusy={authBusy}
        externalError={authModalError}
        onClose={() => {
          setAuthModalError(null);
          setAuthModalOpen(false);
        }}
        onAdminAuthenticated={(session) => {
          setAdminSession(session);
          setAuthModalError(null);
          setStatusError(null);
        }}
        onGoogleSignIn={handleGoogleSignIn}
      />

      {isOwner && (
        <>
          <MomentFormModal
            isOpen={formModalOpen}
            editingMoment={editingMoment}
            onClose={() => {
              setFormModalOpen(false);
              setEditingMoment(null);
            }}
            onSubmit={handleSaveMoment}
          />

          <SiteEditorModal
            isOpen={siteEditorOpen}
            initialSection={siteEditorSection}
            currentCopy={siteCopy}
            onClose={() => setSiteEditorOpen(false)}
            onSave={handleSaveSiteCopy}
            onReset={handleResetSiteCopy}
          />
        </>
      )}

      <MomentLightboxModal
        moment={activeLightboxMoment}
        canEdit={isOwner}
        hasPrev={activeLightboxIndex > 0}
        hasNext={
          activeLightboxIndex >= 0 &&
          activeLightboxIndex < filteredMoments.length - 1
        }
        onClose={() => setActiveLightboxId(null)}
        onPrev={() => {
          if (activeLightboxIndex > 0) {
            setActiveLightboxId(filteredMoments[activeLightboxIndex - 1].id);
          }
        }}
        onNext={() => {
          if (
            activeLightboxIndex >= 0 &&
            activeLightboxIndex < filteredMoments.length - 1
          ) {
            setActiveLightboxId(filteredMoments[activeLightboxIndex + 1].id);
          }
        }}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteMoment}
        onToggleFavorite={handleToggleFavorite}
      />

      <AnimatePresence>
        {showScrollTop && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 16 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="fixed bottom-18 md:bottom-5 right-4 md:right-5 z-20"
          >
            <MotionButton
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Cuộn lên đầu trang"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2.5 rounded-full bg-[#121218]/95 backdrop-blur-sm text-white shadow-lg border border-white/20 hover:bg-[#2563EB] hover:border-[#38BDF8]/60 transition-colors cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </MotionButton>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <MomentArchiveApp />
      </MotionConfig>
    </ErrorBoundary>
  );
}
