import { BarChart3, CheckCircle2 } from 'lucide-react';
import { getText } from '../data/translations';
import { Language, Poll } from '../types';

interface PollCardProps {
  poll: Poll;
  lang: Language;
  selectedOptionId?: string;
  onVote: (pollId: string, optionId: string) => void;
}

export function PollCard({ poll, lang, selectedOptionId, onVote }: PollCardProps) {
  const t = getText(lang);
  const question = lang === 'ar' ? poll.questionAr : poll.questionEn;
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);
  const hasVoted = Boolean(selectedOptionId);

  return (
    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-amber-400">
          <BarChart3 className="w-3.5 h-3.5 shrink-0" />
          <span>{t.feed.pollTitle}</span>
        </div>
        <span className="text-xs text-zinc-400 tabular-nums">
          {totalVotes} {t.feed.votes}
        </span>
      </div>

      <p className="text-sm font-semibold text-white leading-snug">{question}</p>

      <div className="space-y-2">
        {poll.options.map((opt) => {
          const label = lang === 'ar' ? opt.labelAr : opt.labelEn;
          const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
          const isSelected = selectedOptionId === opt.id;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onVote(poll.id, opt.id)}
              className={`relative w-full min-h-[40px] rounded-xl border text-start overflow-hidden transition-colors px-3 py-2 flex items-center justify-between gap-3 ${
                isSelected
                  ? 'border-rose-500/60 bg-rose-500/10'
                  : 'border-white/10 bg-zinc-900/70 hover:bg-zinc-800/80 hover:border-white/20'
              }`}
            >
              {/* Animated GPU-composited progress bar */}
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 start-0 w-full origin-left rtl:origin-right transition-transform duration-500 ease-out pointer-events-none ${
                  isSelected ? 'gradient-bar opacity-30' : 'bg-white/12'
                }`}
                style={{
                  transform: `scaleX(${hasVoted ? pct / 100 : 0})`,
                }}
              />

              <span className="relative z-10 flex items-center gap-2 min-w-0 text-xs sm:text-[13px] font-medium text-white">
                {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                <span className="truncate">{label}</span>
              </span>

              <span className="relative z-10 text-xs font-bold tabular-nums text-zinc-200 shrink-0">
                {hasVoted ? `${pct}%` : ''}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-zinc-400">
        {hasVoted ? t.feed.voted : t.feed.clickToVote}
      </p>
    </div>
  );
}
