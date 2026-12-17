import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  getApiUrl,
  getCustomApiBaseUrl,
  isStaticHostWithoutApi,
  setCustomApiBaseUrl,
} from '../utils/apiBase';
import { isInAppBrowser, SITE_OWNER_EMAIL } from '../utils/ownerAuth';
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
  const [serverUrlInput, setServerUrlInput] = useState('');
  const [connectedCustomServer, setConnectedCustomServer] = useState('');
  const [inAppBrowser] = useState(() => isInAppBrowser());

  const loadServerStatus = useCallback(async () => {
    setConnectedCustomServer(getCustomApiBaseUrl());

    if (isStaticHostWithoutApi()) {
      setMode('static_firebase');
      return;
    }

    setMode('loading');
    try {
      const res = await fetch(getApiUrl('/api/admin/status'));
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('STATIC_HOST');
      }
      const data = (await res.json()) as {
        mode: 'setup_required' | 'configured' | 'claimed';
        defaultUsername?: string;
      };
      setMode(data.mode);
      if (data.defaultUsername) {
        setUsername(data.defaultUsername);
      }
    } catch {
      setMode('static_firebase');
      if (getCustomApiBaseUrl()) {
        setErrorMsg(
          'Không kết nối được tới máy chủ đã lưu. Vui lòng kiểm tra lại địa chỉ HTTPS hoặc dùng Google chủ sở hữu.',
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setPassword('');
    setConfirmPassword('');
    setErrorMsg(null);
    setShowPassword(false);
    setServerUrlInput(getCustomApiBaseUrl());
    void loadServerStatus();
  }, [isOpen, loadServerStatus]);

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

  const handleConnectCustomServer = () => {
    setErrorMsg(null);
    const saved = setCustomApiBaseUrl(serverUrlInput);
    if (!saved) {
      setErrorMsg('Vui lòng nhập đường dẫn máy chủ hợp lệ bắt đầu bằng https://');
      return;
    }
    void loadServerStatus();
  };

  const handleDisconnectCustomServer = () => {
    setErrorMsg(null);
    setCustomApiBaseUrl('');
    setServerUrlInput('');
    setConnectedCustomServer('');
    setMode('static_firebase');
  };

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
      setErrorMsg(
        'Không kết nối được máy chủ đăng nhập mật khẩu. Bạn có thể dùng nút Đăng nhập bằng Google chủ sở hữu bên dưới.',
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
            className="w-full max-w-md bg-[#0B0B10] rounded-t-3xl sm:rounded-2xl border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.95)] overflow-hidden text-white max-h-[92vh] overflow-y-auto pb-safe"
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
              {inAppBrowser && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-[#271B07] border border-[#FBBF24]/45 text-xs text-[#FDE68A] leading-relaxed flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FBBF24]" aria-hidden="true" />
                  <span>
                    Bạn đang mở trang bên trong ứng dụng (Zalo / Facebook / TikTok). Google chặn đăng nhập ở trình duyệt tích hợp — hãy chạm nút <strong>⋯</strong> và chọn <strong>Mở bằng Safari hoặc Chrome</strong>.
                  </span>
                </div>
              )}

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
                      Trên điện thoại khi mở từ <strong>GitHub Pages</strong>, hệ thống luôn bật bảng chọn tài khoản Google để bạn chọn đúng Gmail quản trị:
                    </p>
                    <p className="text-[#4ADE80] font-semibold break-all">
                      {SITE_OWNER_EMAIL}
                    </p>
                    <p className="text-slate-400">
                      Lưu ý: Nếu điện thoại đang đăng nhập sẵn một Gmail khác, hãy chọn đúng địa chỉ phía trên hoặc bấm <em>Dùng một tài khoản khác</em>.
                    </p>
                  </div>

                  <MotionButton
                    onClick={handleGoogleClick}
                    disabled={googleBusy}
                    withSheen
                    className="group w-full min-h-[48px] justify-center py-2.5 px-4 text-sm font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-xl hover:brightness-110 shadow-[0_12px_28px_-10px_rgba(37,99,235,0.75)] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {googleBusy
                        ? 'Đang mở bảng chọn Google...'
                        : 'Chọn tài khoản Google quản trị'}
                    </span>
                  </MotionButton>

                  <details className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-300">
                    <summary className="cursor-pointer font-medium text-slate-200 select-none py-1">
                      Muốn đăng nhập bằng tên &quot;admin&quot; + mật khẩu?
                    </summary>
                    <div className="pt-2.5 space-y-2.5 text-slate-400 leading-relaxed border-t border-white/10 mt-2">
                      <p>
                        Tài khoản <code className="font-mono text-slate-200">admin</code> cần máy chủ Node.js (GitHub Pages là web tĩnh nên không có máy chủ kèm theo). Bạn có thể nhập địa chỉ máy chủ AI Studio / Node.js để đăng nhập bằng mật khẩu ngay tại đây:
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="url"
                          value={serverUrlInput}
                          onChange={(e) => setServerUrlInput(e.target.value)}
                          placeholder="https://...run.app"
                          className="flex-1 min-h-[40px] px-3 py-1.5 text-xs bg-[#050508] border border-white/15 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                        />
                        <button
                          type="button"
                          onClick={handleConnectCustomServer}
                          className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg text-white transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5"
                        >
                          <Server className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kết nối</span>
                        </button>
                      </div>
                    </div>
                  </details>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'setup_required' ? (
                    <p className="text-xs text-slate-200 leading-relaxed bg-[#0D1624] border border-[#38BDF8]/30 rounded-xl p-3">
                      Máy chủ chưa có mật khẩu quản trị. Hãy thiết lập tên đăng nhập và mật khẩu của bạn ngay tại đây.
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
                    {googleBusy ? 'Đang mở bảng chọn Google...' : 'Đăng nhập bằng Google chủ sở hữu'}
                  </MotionButton>

                  {connectedCustomServer && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
                      <span className="truncate">Máy chủ: {connectedCustomServer}</span>
                      <button
                        type="button"
                        onClick={handleDisconnectCustomServer}
                        className="text-[#38BDF8] hover:underline shrink-0 cursor-pointer"
                      >
                        Ngắt kết nối
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
