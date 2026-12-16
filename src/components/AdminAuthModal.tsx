import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MotionButton } from './MotionButton';

export interface AdminSessionInfo {
  token: string;
  username: string;
}

interface AdminAuthModalProps {
  isOpen: boolean;
  googleBusy: boolean;
  onClose: () => void;
  onAdminAuthenticated: (session: AdminSessionInfo) => void;
  onGoogleSignIn: () => Promise<void>;
}

type ServerAuthMode = 'loading' | 'setup_required' | 'configured' | 'claimed';

export function AdminAuthModal({
  isOpen,
  googleBusy,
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
    setMode('loading');
    setPassword('');
    setConfirmPassword('');
    setErrorMsg(null);
    setShowPassword(false);

    fetch('/api/admin/status')
      .then(async (res) => {
        if (!res.ok) throw new Error('Không thể kết nối máy chủ xác thực.');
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
        setMode('configured');
        setErrorMsg(
          err instanceof Error ? err.message : 'Không thể kiểm tra trạng thái đăng nhập.',
        );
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
    if (submitting || mode === 'loading') return;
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
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password }),
      });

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
      setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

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
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-[#0F172A]"
          >
            <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2563EB] inline-flex items-center gap-1.5">
                  {mode === 'setup_required' ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Thiết lập lần đầu</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Quyền quản trị</span>
                    </>
                  )}
                </p>
                <h2
                  id="admin-auth-title"
                  className="font-display text-2xl font-bold text-[#0F172A] mt-1"
                >
                  {mode === 'setup_required'
                    ? 'Tạo mật khẩu quản trị'
                    : 'Đăng nhập quản trị'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng cửa sổ đăng nhập"
                className="p-2 text-slate-400 hover:text-slate-800 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {mode === 'setup_required' ? (
                <p className="text-xs text-slate-600 leading-relaxed bg-[#F0F9FF] border border-[#BAE6FD] rounded-xl p-3">
                  Máy chủ chưa có mật khẩu quản trị. Hãy thiết lập tên đăng nhập và mật khẩu của bạn ngay tại đây (hoặc cấu hình biến{' '}
                  <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-slate-200">
                    ADMIN_PASSWORD
                  </code>{' '}
                  trong <strong>Settings &rarr; Secrets</strong>).
                </p>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Khách truy cập chỉ có thể xem nội dung. Đăng nhập tài khoản quản trị để thêm khoảnh khắc và chỉnh sửa trang web.
                </p>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-xs text-[#9F1239]"
                >
                  {errorMsg}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold text-slate-700"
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
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-slate-700"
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
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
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
                    className="block text-xs font-semibold text-slate-700"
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
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] transition-colors"
                  />
                </div>
              )}

              <MotionButton
                type="submit"
                withSheen
                disabled={submitting || mode === 'loading'}
                className="w-full justify-center py-2.5 px-4 text-sm font-semibold bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white rounded-xl hover:brightness-110 shadow-[0_10px_24px_-10px_rgba(37,99,235,0.65)] transition-all cursor-pointer disabled:opacity-50"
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
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] uppercase tracking-wider text-slate-400">
                  hoặc
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <button
                type="button"
                disabled={googleBusy || submitting}
                onClick={async () => {
                  await onGoogleSignIn();
                  onClose();
                }}
                className="w-full py-2.5 px-4 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-700 hover:border-[#2563EB] hover:text-[#0F172A] transition-colors cursor-pointer disabled:opacity-50"
              >
                {googleBusy ? 'Đang kết nối Google...' : 'Đăng nhập bằng Google chủ sở hữu'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
