import { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { getText } from '../data/translations';
import { Language } from '../types';

interface ReportModalProps {
  reelId: string | null;
  lang: Language;
  onClose: () => void;
  onSubmit: (reelId: string, reason: string) => void;
}

export function ReportModal({ reelId, lang, onClose, onSubmit }: ReportModalProps) {
  const t = getText(lang);
  const [selectedReason, setSelectedReason] = useState<string>(t.report.reasons[0]);

  if (!reelId) return null;

  return (
    <div
      className="fixed inset-0 z-[115] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#121216] border border-white/12 rounded-2xl p-5 space-y-4 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Flag className="w-4 h-4 text-orange-400 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-white">{t.report.title}</h2>
              <p className="text-xs text-zinc-400">{t.report.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/8 flex items-center justify-center text-zinc-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {t.report.reasons.map((reason) => (
            <button
              key={reason}
              type="button"
              onClick={() => setSelectedReason(reason)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-start text-sm font-medium transition-colors ${
                selectedReason === reason
                  ? 'border-orange-400/60 bg-orange-500/15 text-white'
                  : 'border-white/10 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              {reason}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-white/8 text-xs font-semibold text-zinc-200"
          >
            {t.report.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onSubmit(reelId, selectedReason);
              onClose();
            }}
            className="h-10 px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-bold transition-colors"
          >
            {t.report.submit}
          </button>
        </div>
      </div>
    </div>
  );
}
