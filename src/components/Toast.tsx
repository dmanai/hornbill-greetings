import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md"
    >
      <div
        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${
          isError
            ? 'bg-[#FEF2F2] border-[#991B1B]/30 text-[#991B1B]'
            : 'bg-[#FAF6F0] border-[#15803D]/40 text-[#15803D]'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-5 h-5 shrink-0" />
        ) : (
          <CheckCircle2 className="w-5 h-5 shrink-0" />
        )}
        <p className="text-base font-medium text-[#1C1917] flex-1 break-words">
          {toast.message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="min-h-[48px] min-w-[48px] -mr-2 flex items-center justify-center rounded-xl text-[#57534E] hover:bg-[#EFE9DF]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
