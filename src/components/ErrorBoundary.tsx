import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F8F6] text-[#161615] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E4E4E0] rounded-xl p-8 space-y-4">
            <p className="text-xs font-mono text-[#E11D48]">Thông báo hệ thống</p>
            <h1 className="font-serif text-2xl font-semibold text-[#161615]">
              Không thể hiển thị trang ngay lúc này
            </h1>
            <p className="text-sm text-[#575752] leading-relaxed">
              Đã có sự cố khi tải dữ liệu khoảnh khắc. Bạn có thể tải lại trang để tiếp tục.
            </p>
            <p className="text-xs font-mono text-[#71716A] bg-[#F8F8F6] border border-[#E4E4E0] rounded-lg p-3 break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#161615] text-white rounded-lg hover:bg-[#2E2E2B] transition-colors cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
