import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-[120] pointer-events-none px-4"
    >
      <div className="flex items-center gap-2.5 bg-zinc-900/95 text-white border border-white/15 backdrop-blur-xl px-4 py-2.5 rounded-xl shadow-2xl text-sm font-medium whitespace-nowrap animate-slide-up">
        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
        <span>{message}</span>
      </div>
    </div>
  );
}
