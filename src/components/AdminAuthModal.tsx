import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getApiUrl, isStaticHostWithoutApi } from '../utils/apiBase';
import { SITE_OWNER_EMAIL } from '../utils/ownerAuth';
import { MotionButton } from './MotionButton';

export interface AdminSessionInfo {
  token: string;
  username: string;
}

interface AdminAuthModalProps {
  isOpen: boolean;
  googleBusy: boolean;
  externalError?: string | null;
  onClose: () => void;
  onAdminAuthenticated: (session: AdminSessionInfo) => void;
  onGoogleSignIn: () => Promise<boolean>;
}

type ServerAuthMode =
  | 'loading'
  | 'setup_required'
  | 'configured'
  | 'claimed'
  | 'static_firebase';

export function AdminAuthModal({
  isOpen,
  googleBusy,
  externalError = null,
  onClose,
  onAdminAuthenticated,
  onGoogleSignIn,
}: AdminAuthModalProps) {
  const [mode, setMode] = useState<ServerAuthMode>('loading');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setPassword('');
    setConfirmPassword('');
    setErrorMsg(null);
    setShowPassword(false);

    if (isStaticHostWithoutApi()) {
      setMode('static_firebase');
      return () => {
        active = false;
      };
    }

    setMode('loading');

    fetch(getApiUrl('/api/admin/status'))
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('STATIC_HOST');
        }
        return (await res.json()) as {
          mode: 'setup_required' | 'configured' | 'claimed';
          defaultUsername?: string;
        };
      })
      .then((data) => {
        if (!active) return;
        setMode(data.mode);
        if (data.defaultUsername) {
          setUsername(data.defaultUsername);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof Error && err.message === 'STATIC_HOST') {
          setMode('static_firebase');
          setErrorMsg(null);
          return;
        }
        setMode('static_firebase');
        setErrorMsg(null);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || mode === 'loading' || mode === 'static_firebase') return;
    setErrorMsg(null);

    const trimmedUser = username.trim();
    if (!trimmedUser) {
      setErrorMsg('Vui lòng nhập tên đăng nhập.');
      return;
    }

    if (mode === 'setup_required') {
      if (password.length < 8) {
        setErrorMsg('Mật khẩu quản trị cần ít nhất 8 ký tự.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Mật khẩu xác nhận chưa trùng khớp.');
        return;
      }
    } else if (!password) {
      setErrorMsg('Vui lòng nhập mật khẩu quản trị.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        mode === 'setup_required' ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(getApiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setMode('static_firebase');
        setErrorMsg(null);
        return;
      }

      const payload = (await res.json().catch(() => ({}))) as {
        token?: string;
        username?: string;
        error?: string;
      };

      if (!res.ok || !payload.token) {
        if (res.status === 409 && mode === 'setup_required') {
          setMode('claimed');
        }
        setErrorMsg(payload.error || 'Đăng nhập thất bại. Vui lòng kiểm tra lại.');
        return;
      }

      onAdminAuthenticated({
        token: payload.token,
        username: payload.username || trimmedUser,
      });
      onClose();
    } catch {
      setMode('static_firebase');
      setErrorMsg(
        'Máy chủ đăng nhập bằng mật khẩu chưa khả dụng trên tên miền này. Vui lòng dùng nút Đăng nhập bằng Google bên dưới.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setErrorMsg(null);
    const ok = await onGoogleSignIn();
    if (ok) {
      onClose();
    }
  };

  const visibleError = errorMsg || externalError;
  const isStaticMode = mode === 'static_firebase';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-auth-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 48, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 48, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0B0B10] rounded-t-3xl sm:rounded-2xl border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.95)] overflow-hidden text-white max-h-[92vh] overflow-y-auto"
          >
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
            </div>

            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-white/10 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#38BDF8] inline-flex items-center gap-1.5">
                  {mode === 'setup_required' ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Thiết lập lần đầu</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isStaticMode ? 'Xác thực Firebase' : 'Quyền quản trị'}</span>
                    </>
                  )}
                </p>
                <h2
                  id="admin-auth-title"
                  className="font-display text-xl sm:text-2xl font-bold text-white mt-1"
                >
                  {mode === 'setup_required'
                    ? 'Tạo mật khẩu quản trị'
                    : isStaticMode
                    ? 'Đăng nhập chủ sở hữu'
                    : 'Đăng nhập quản trị'}
                </h2>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={onClose}
                aria-label="Đóng cửa sổ đăng nhập"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </motion.button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {visibleError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#2A0B12] border border-[#FB7185]/40 text-xs text-[#FECDD3] leading-relaxed"
                >
                  {visibleError}
                </div>
              )}

              {isStaticMode ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-[#0D1624] border border-[#38BDF8]/30 text-xs text-slate-200 leading-relaxed space-y-2">
                    <p>
                      Phiên bản trên <strong>GitHub Pages</strong> là web tĩnh (không chạy máy chủ Node.js{' '}
                      <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-black/50 text-[#38BDF8]">
                        /api/admin
                      </code>
                      ).
                    </p>
                    <p className="text-slate-300">
                      Hãy nhấn nút bên dưới để đăng nhập bằng Google chủ sở hữu (
                      <span className="text-[#4ADE80] font-medium">{SITE_OWNER_EMAIL}</span>) và chỉnh sửa, lưu ảnh trực tiếp qua Firebase.
                    </p>
                  </div>

                  <MotionButton
                    onClick={handleGoogleClick}
                    disabled={googleBusy}
                    withSheen
                    className="group w-full min-h-[46px] justify-center py-2.5 px-4 text-sm font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-xl hover:brightness-110 shadow-[0_12px_28px_-10px_rgba(37,99,235,0.75)] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {googleBusy
                        ? 'Đang kết nối Google...'
                        : 'Đăng nhập bằng Google chủ sở hữu'}
                    </span>
                  </MotionButton>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Nếu Google báo chưa cấp phép tên miền, hãy thêm{' '}
                    <code className="font-mono text-slate-200">
                      {typeof window !== 'undefined' ? window.location.hostname : 'dtkienstg.github.io'}
                    </code>{' '}
                    vào mục <strong>Firebase Console &rarr; Authentication &rarr; Settings &rarr; Authorized domains</strong>.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'setup_required' ? (
                    <p className="text-xs text-slate-200 leading-relaxed bg-[#0D1624] border border-[#38BDF8]/30 rounded-xl p-3">
                      Máy chủ chưa có mật khẩu quản trị. Hãy thiết lập tên đăng nhập và mật khẩu của bạn ngay tại đây (hoặc cấu hình biến{' '}
                      <code className="font-mono text-[11px] bg-black/50 px-1 py-0.5 rounded border border-white/15">
                        ADMIN_PASSWORD
                      </code>{' '}
                      trong <strong>Settings &rarr; Secrets</strong>).
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Khách truy cập chỉ có thể xem nội dung. Đăng nhập tài khoản quản trị để thêm khoảnh khắc và chỉnh sửa trang web.
                    </p>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="admin-username"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Tên đăng nhập
                    </label>
                    <input
                      id="admin-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      disabled={submitting || mode === 'loading'}
                      placeholder="admin"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#050508] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      {mode === 'setup_required' ? 'Mật khẩu mới' : 'Mật khẩu'}
                    </label>
                    <div className="relative">
                      <input
                        id="admin-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={
                          mode === 'setup_required' ? 'new-password' : 'current-password'
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={submitting || mode === 'loading'}
                        placeholder="Nhập mật khẩu quản trị"
                        className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 text-sm bg-[#050508] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {mode === 'setup_required' && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="admin-password-confirm"
                        className="block text-xs font-semibold text-slate-200"
                      >
                        Xác nhận mật khẩu
                      </label>
                      <input
                        id="admin-password-confirm"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        disabled={submitting}
                        placeholder="Nhập lại mật khẩu"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#050508] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] transition-colors"
                      />
                    </div>
                  )}

                  <MotionButton
                    type="submit"
                    withSheen
                    disabled={submitting || mode === 'loading'}
                    className="group w-full min-h-[46px] justify-center py-2.5 px-4 text-sm font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-xl hover:brightness-110 shadow-[0_10px_24px_-10px_rgba(37,99,235,0.65)] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {mode === 'loading'
                        ? 'Đang kiểm tra...'
                        : submitting
                        ? 'Đang xác thực...'
                        : mode === 'setup_required'
                        ? 'Lưu mật khẩu & đăng nhập'
                        : 'Đăng nhập quản trị'}
                    </span>
                  </MotionButton>

                  <div className="relative py-1 flex items-center gap-3">
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="text-[11px] uppercase tracking-wider text-slate-500">
                      hoặc
                    </span>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>

                  <MotionButton
                    disabled={googleBusy || submitting}
                    onClick={handleGoogleClick}
                    rippleColor="rgba(56, 189, 248, 0.2)"
                    className="w-full min-h-[44px] justify-center py-2.5 px-4 text-xs font-semibold bg-white/8 border border-white/15 rounded-xl text-slate-200 hover:border-[#38BDF8]/60 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {googleBusy ? 'Đang kết nối Google...' : 'Đăng nhập bằng Google chủ sở hữu'}
                  </MotionButton>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
