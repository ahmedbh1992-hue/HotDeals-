import { FormEvent, useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { formatLocationBreadcrumb } from '../data/locations';
import { getText } from '../data/translations';
import { Language, LocationFilter, Reel } from '../types';
import { UnifiedDealBanner } from './UnifiedDealBanner';
import { UserAvatar } from './UserAvatar';

interface InteractivePanelProps {
  reel: Reel;
  lang: Language;
  isLiked: boolean;
  isSaved: boolean;
  isReported: boolean;
  onToggleLike: (reelId: string) => void;
  onToggleSave: (reelId: string) => void;
  onShare: (reel: Reel) => void;
  onReport: (reelId: string) => void;
  onAddComment: (reelId: string, text: string) => void;
  onFilterByLocation: (filter: LocationFilter) => void;
  onTapBanner: (reelId: string) => void;
}

export function InteractivePanel({
  reel,
  lang,
  isLiked,
  isSaved,
  isReported,
  onToggleLike,
  onToggleSave,
  onShare,
  onReport,
  onAddComment,
  onFilterByLocation,
  onTapBanner,
}: InteractivePanelProps) {
  const t = getText(lang);
  const [commentText, setCommentText] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = commentText.trim();
    if (!clean) return;
    onAddComment(reel.id, clean);
    setCommentText('');
  };

  const formatNum = (n: number) =>
    n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n);

  const locationLabel = formatLocationBreadcrumb(
    reel.countryId,
    reel.cityId,
    reel.neighborhoodId,
    lang
  );

  return (
    <aside className="glass-panel rounded-2xl w-full h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-5">
        {/* Creator Header & Location Breadcrumb */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onTapBanner(reel.id)}
              className="flex items-center gap-3 min-w-0 text-start group rounded-xl -m-1 p-1 hover:bg-white/[0.05] transition-colors flex-1"
              title={t.deal.viewDetails}
            >
              <UserAvatar
                name={reel.creatorName}
                avatarUrl={reel.creatorAvatarUrl}
                presetId={reel.creatorAvatarPresetId}
                sizeClass="w-10 h-10"
                textClass="text-sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <h2 className="text-sm font-bold text-white group-hover:text-amber-200 transition-colors truncate">
                    {reel.creatorName}
                  </h2>
                  {(reel.creatorVerified ?? true) && (
                    <BadgeCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-zinc-400 truncate" dir="ltr">
                  {reel.creatorHandle}
                </p>
              </div>
            </button>
            <span className="text-xs text-zinc-400 tabular-nums whitespace-nowrap shrink-0">
              {formatNum(reel.views)} {t.feed.views}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              onFilterByLocation({
                countryId: reel.countryId,
                cityId: reel.cityId,
                neighborhoodId: reel.neighborhoodId,
              })
            }
            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{locationLabel}</span>
          </button>

          <p className="text-sm text-zinc-200 leading-relaxed">
            {lang === 'ar' ? reel.captionAr : reel.captionEn}
          </p>
        </div>

        {/* Action Controls Row */}
        <div className="grid grid-cols-5 gap-1.5 py-3 border-y border-white/8">
          <ActionButton
            active={isLiked}
            activeClass="text-rose-400 bg-rose-500/12"
            onClick={() => onToggleLike(reel.id)}
            icon={<Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-400' : ''}`} />}
            label={formatNum(reel.likes)}
            title={t.feed.like}
          />
          <ActionButton
            onClick={() => {
              const input = document.getElementById(`comment-input-${reel.id}`);
              input?.focus();
            }}
            icon={<MessageCircle className="w-4 h-4" />}
            label={String(reel.comments.length)}
            title={t.feed.comment}
          />
          <ActionButton
            active={isSaved}
            activeClass="text-amber-300 bg-amber-500/12"
            onClick={() => onToggleSave(reel.id)}
            icon={<Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-300' : ''}`} />}
            label={isSaved ? t.feed.saved : t.feed.save}
            title={t.feed.save}
          />
          <ActionButton
            onClick={() => onShare(reel)}
            icon={<Share2 className="w-4 h-4" />}
            label={t.feed.share}
            title={t.feed.share}
          />
          <ActionButton
            active={isReported}
            activeClass="text-orange-400 bg-orange-500/12"
            onClick={() => onReport(reel.id)}
            icon={<Flag className="w-4 h-4" />}
            label={isReported ? t.feed.reported : t.feed.report}
            title={t.feed.report}
          />
        </div>

        {/* Unified Compact Store/Deal Banner (only shown when enabled) */}
        {reel.hasBanner !== false && (
          <div className="space-y-1.5">
            <UnifiedDealBanner reel={reel} lang={lang} onTap={onTapBanner} />
            <p className="text-[11px] text-zinc-500 px-1">{t.deal.tapToOpen}</p>
          </div>
        )}

        {/* Comments Section */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">{t.feed.commentsTitle}</h3>
            <span className="text-xs text-zinc-400 tabular-nums">{reel.comments.length}</span>
          </div>

          {reel.comments.length === 0 ? (
            <p className="text-xs text-zinc-500 py-3">{t.feed.noComments}</p>
          ) : (
            <ul className="space-y-3">
              {reel.comments.map((comment) => (
                <li key={comment.id} className="flex items-start gap-2.5 pb-3 border-b border-white/6 last:border-b-0">
                  <UserAvatar
                    name={comment.authorName}
                    avatarUrl={comment.authorAvatarUrl}
                    presetId={comment.authorAvatarPresetId}
                    sizeClass="w-6 h-6 mt-0.5"
                    textClass="text-[10px]"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-zinc-100 truncate">{comment.authorName}</span>
                      <span className="text-zinc-500 tabular-nums shrink-0">{comment.createdAt}</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">{comment.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Fixed Bottom Comment Input */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-white/8 bg-[#0D0D10]/90 flex items-center gap-2"
      >
        <input
          id={`comment-input-${reel.id}`}
          type="text"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder={t.feed.commentPlaceholder}
          className="flex-1 h-10 px-3.5 rounded-xl bg-zinc-900 border border-white/10 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500/60"
        />
        <button
          type="submit"
          disabled={!commentText.trim()}
          aria-label={t.feed.send}
          className="h-10 px-3.5 rounded-xl gradient-cta text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity shrink-0"
        >
          <Send className="w-3.5 h-3.5 rtl:-scale-x-100" />
          <span className="hidden xl:inline">{t.feed.send}</span>
        </button>
      </form>
    </aside>
  );
}

function ActionButton({
  active = false,
  activeClass = '',
  icon,
  label,
  title,
  onClick,
}: {
  active?: boolean;
  activeClass?: string;
  icon: React.ReactNode;
  label: string;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors tabular-nums ${
        active ? activeClass : 'text-zinc-300 hover:bg-white/8 hover:text-white'
      }`}
    >
      {icon}
      <span className="truncate max-w-full px-0.5">{label}</span>
    </button>
  );
}
