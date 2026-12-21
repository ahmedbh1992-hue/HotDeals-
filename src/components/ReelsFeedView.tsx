import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Heart,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatLocationBreadcrumb } from '../data/locations';
import { getText } from '../data/translations';
import { Language, LocationFilter, Reel } from '../types';
import { InteractivePanel } from './InteractivePanel';
import { ReelVideoPlayer } from './ReelVideoPlayer';
import { UnifiedDealBanner } from './UnifiedDealBanner';
import { UserAvatar } from './UserAvatar';

interface ReelsFeedViewProps {
  reels: Reel[];
  activeReelId: string | null;
  lang: Language;
  muted: boolean;
  cleanMode: boolean;
  onToggleCleanMode: () => void;
  likedReelIds: string[];
  savedReelIds: string[];
  reportedReelIds: string[];
  onSelectReel: (reelId: string) => void;
  onToggleMute: () => void;
  onToggleLike: (reelId: string) => void;
  onToggleSave: (reelId: string) => void;
  onShare: (reel: Reel) => void;
  onReport: (reelId: string) => void;
  onAddComment: (reelId: string, text: string) => void;
  onFilterByLocation: (filter: LocationFilter) => void;
  onResetFilters: () => void;
  onOpenPublish: () => void;
  onTapBanner: (reelId: string) => void;
}

export function ReelsFeedView({
  reels,
  activeReelId,
  lang,
  muted,
  cleanMode,
  onToggleCleanMode,
  likedReelIds,
  savedReelIds,
  reportedReelIds,
  onSelectReel,
  onToggleMute,
  onToggleLike,
  onToggleSave,
  onShare,
  onReport,
  onAddComment,
  onFilterByLocation,
  onResetFilters,
  onOpenPublish,
  onTapBanner,
}: ReelsFeedViewProps) {
  const t = getText(lang);
  const mobileContainerRef = useRef<HTMLDivElement>(null);
  const [commentsSheetOpen, setCommentsSheetOpen] = useState(false);
  const [mobileCommentText, setMobileCommentText] = useState('');
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 768px)').matches
      : true
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktopViewport(e.matches);
    setIsDesktopViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const activeIndex = Math.max(
    0,
    reels.findIndex((r) => r.id === activeReelId)
  );
  const activeReel = reels[activeIndex] ?? null;

  useEffect(() => {
    if (reels.length > 0 && activeReel && activeReel.id !== activeReelId) {
      onSelectReel(activeReel.id);
    }
  }, [reels, activeReel, activeReelId, onSelectReel]);

  useEffect(() => {
    const el = mobileContainerRef.current;
    if (!el || !activeReelId || reels.length === 0) return;
    const height = el.clientHeight || window.innerHeight;
    if (height <= 0) return;
    const targetIndex = reels.findIndex((r) => r.id === activeReelId);
    if (targetIndex < 0) return;
    const currentIndex = Math.round(el.scrollTop / height);
    if (currentIndex !== targetIndex) {
      el.scrollTo({ top: targetIndex * height, behavior: 'auto' });
    }
  }, [activeReelId, reels]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'j') {
        if (activeIndex < reels.length - 1) {
          e.preventDefault();
          onSelectReel(reels[activeIndex + 1].id);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        if (activeIndex > 0) {
          e.preventDefault();
          onSelectReel(reels[activeIndex - 1].id);
        }
      } else if (e.key === 'm' || e.key === 'M') {
        onToggleMute();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, reels, onSelectReel, onToggleMute]);

  const handleMobileScroll = () => {
    const el = mobileContainerRef.current;
    if (!el || reels.length === 0) return;
    const height = el.clientHeight || window.innerHeight;
    const index = Math.round(el.scrollTop / height);
    const clamped = Math.max(0, Math.min(reels.length - 1, index));
    if (reels[clamped] && reels[clamped].id !== activeReelId) {
      onSelectReel(reels[clamped].id);
    }
  };

  if (reels.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-6 py-24">
        <div className="w-16 h-16 rounded-2xl bg-white/6 border border-white/10 flex items-center justify-center mb-5">
          <MapPin className="w-7 h-7 text-amber-400" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">{t.feed.emptyTitle}</h1>
        <p className="text-sm text-zinc-400 max-w-md mb-6 leading-relaxed">{t.feed.emptyDesc}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onResetFilters}
            className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/16 text-white text-sm font-semibold transition-colors"
          >
            {t.feed.showAll}
          </button>
          <button
            type="button"
            onClick={onOpenPublish}
            className="h-11 px-5 rounded-xl gradient-cta text-white text-sm font-bold flex items-center gap-2 hover:brightness-110 transition"
          >
            <Plus className="w-4 h-4" />
            <span>{t.feed.publishHere}</span>
          </button>
        </div>
      </div>
    );
  }

  const handleMobileCommentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeReel || !mobileCommentText.trim()) return;
    onAddComment(activeReel.id, mobileCommentText.trim());
    setMobileCommentText('');
  };

  const formatNum = (n: number) =>
    n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n);

  return (
    <>
      {/* Desktop Theater Stage (md and up) */}
      <div className="hidden md:flex items-center justify-center gap-5 xl:gap-8 px-6 py-4 h-[calc(100vh-65px)] max-h-[900px] min-h-[600px]">
        <div className="flex items-center gap-4 h-full">
          <div className="hidden xl:flex flex-col items-center gap-3">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => activeIndex > 0 && onSelectReel(reels[activeIndex - 1].id)}
              title={t.feed.prev}
              aria-label={t.feed.prev}
              className="w-11 h-11 rounded-full bg-zinc-900 border border-white/12 text-white flex items-center justify-center hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <span className="text-xs text-zinc-400 tabular-nums font-semibold">
              {activeIndex + 1}/{reels.length}
            </span>
            <button
              type="button"
              disabled={activeIndex >= reels.length - 1}
              onClick={() =>
                activeIndex < reels.length - 1 && onSelectReel(reels[activeIndex + 1].id)
              }
              title={t.feed.next}
              aria-label={t.feed.next}
              className="w-11 h-11 rounded-full bg-zinc-900 border border-white/12 text-white flex items-center justify-center hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>

          <div className="relative h-[calc(100%-8px)] max-h-[840px] aspect-[9/16] rounded-2xl overflow-hidden shadow-2xl shadow-black/70 border border-white/10 shrink-0">
            {isDesktopViewport && activeReel && (
              <ReelVideoPlayer
                key={`desktop-${activeReel.id}`}
                reel={activeReel}
                lang={lang}
                isActive={isDesktopViewport}
                muted={muted}
                onToggleMute={onToggleMute}
                hideOverlays={cleanMode}
                className="w-full h-full"
              />
            )}

            {/* Desktop Clean Mode & Compact Stage Controls */}
            <div className="absolute bottom-4 end-4 z-30 flex flex-col items-center gap-2">
              <div
                className={`xl:hidden flex flex-col gap-2 transition-all duration-300 ${
                  cleanMode ? 'opacity-0 pointer-events-none translate-y-2' : 'opacity-100'
                }`}
              >
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeIndex > 0) onSelectReel(reels[activeIndex - 1].id);
                  }}
                  aria-label={t.feed.prev}
                  className="w-9 h-9 rounded-full glass-control text-white flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={activeIndex >= reels.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeIndex < reels.length - 1) onSelectReel(reels[activeIndex + 1].id);
                  }}
                  aria-label={t.feed.next}
                  className="w-9 h-9 rounded-full glass-control text-white flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCleanMode();
                }}
                title={cleanMode ? t.feed.showUi : t.feed.hideUi}
                aria-label={cleanMode ? t.feed.showUi : t.feed.hideUi}
                className={`h-9 px-2.5 rounded-full glass-control flex items-center justify-center gap-1.5 text-[11px] font-semibold transition-colors ${
                  cleanMode
                    ? 'text-amber-300 ring-1 ring-amber-400/50 bg-black/75'
                    : 'text-white hover:bg-black/75'
                }`}
              >
                {cleanMode ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Glassmorphic Interactive Side Panel */}
        <div className="w-[340px] lg:w-[390px] xl:w-[420px] h-[calc(100%-8px)] max-h-[840px] shrink-0">
          {activeReel && (
            <InteractivePanel
              reel={activeReel}
              lang={lang}
              isLiked={likedReelIds.includes(activeReel.id)}
              isSaved={savedReelIds.includes(activeReel.id)}
              isReported={reportedReelIds.includes(activeReel.id)}
              onToggleLike={onToggleLike}
              onToggleSave={onToggleSave}
              onShare={onShare}
              onReport={onReport}
              onAddComment={onAddComment}
              onFilterByLocation={onFilterByLocation}
              onTapBanner={onTapBanner}
            />
          )}
        </div>
      </div>

      {/* Mobile Full-Screen Vertical Snap-Scrolling Feed (below md) */}
      <div
        ref={mobileContainerRef}
        onScroll={handleMobileScroll}
        className="md:hidden h-[100dvh] w-full overflow-y-scroll snap-y snap-mandatory scrollbar-none bg-[#09090B]"
      >
        {reels.map((reel) => {
          const isCurrent = activeReel?.id === reel.id;
          const locationText = formatLocationBreadcrumb(
            reel.countryId,
            reel.cityId,
            reel.neighborhoodId,
            lang
          );

          return (
            <section
              key={reel.id}
              className="relative w-full h-[100dvh] snap-start snap-always overflow-hidden bg-black"
            >
              <ReelVideoPlayer
                reel={reel}
                lang={lang}
                isActive={!isDesktopViewport && isCurrent}
                muted={muted}
                onToggleMute={onToggleMute}
                showMuteControl={false}
                hideOverlays={cleanMode}
                className="w-full h-full"
              />

              {/* Publisher Info + Video Title + Location + Optional Store/Deal Banner above Horizontal Action Bar */}
              <div
                className={`absolute bottom-[7.1rem] inset-x-3 z-30 space-y-1.5 transition-all duration-300 ${
                  cleanMode
                    ? 'opacity-0 translate-y-2 pointer-events-none'
                    : 'opacity-100 translate-y-0 pointer-events-auto'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <UserAvatar
                    name={reel.creatorName}
                    avatarUrl={reel.creatorAvatarUrl}
                    presetId={reel.creatorAvatarPresetId}
                    sizeClass="w-6 h-6 shrink-0 ring-1 ring-white/25"
                    textClass="text-[10px]"
                  />
                  <span className="text-xs font-extrabold text-white truncate drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)]">
                    {reel.creatorName}
                  </span>
                  {reel.creatorVerified && (
                    <BadgeCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 drop-shadow" />
                  )}
                </div>

                <p
                  className={`text-[11.5px] font-medium text-white/95 leading-snug drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] ${
                    reel.hasBanner !== false ? 'line-clamp-1' : 'line-clamp-2'
                  }`}
                >
                  {lang === 'ar' ? reel.captionAr : reel.captionEn}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    onFilterByLocation({
                      countryId: reel.countryId,
                      cityId: reel.cityId,
                      neighborhoodId: reel.neighborhoodId,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] max-w-full"
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{locationText}</span>
                </button>

                {reel.hasBanner !== false && (
                  <div className="pt-0.5">
                    <UnifiedDealBanner reel={reel} lang={lang} onTap={onTapBanner} />
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Horizontal Bottom Action Bar flush directly above the Main Bottom Navigation Bar (Mobile) */}
      {activeReel && (
        <div
          aria-hidden={cleanMode}
          className={`md:hidden fixed bottom-16 inset-x-0 z-40 flex items-center justify-around w-full px-2 py-1.5 bg-black/80 backdrop-blur-xl border-t border-white/10 transition-all duration-300 ${
            cleanMode
              ? 'opacity-0 translate-y-3 pointer-events-none'
              : 'opacity-100 translate-y-0 pointer-events-auto'
          }`}
        >
          {/* 1. Like */}
          <button
            type="button"
            onClick={() => onToggleLike(activeReel.id)}
            aria-label={t.feed.like}
            title={t.feed.like}
            className="min-w-[44px] min-h-[32px] flex items-center justify-center gap-1 rounded-xl text-xs font-bold active:scale-90 transition-transform"
          >
            <Heart
              className={`w-[18px] h-[18px] ${
                likedReelIds.includes(activeReel.id)
                  ? 'text-rose-400 fill-rose-400'
                  : 'text-zinc-100'
              }`}
            />
            <span
              className={`text-[11px] tabular-nums ${
                likedReelIds.includes(activeReel.id) ? 'text-rose-300' : 'text-zinc-300'
              }`}
            >
              {formatNum(activeReel.likes)}
            </span>
          </button>

          {/* 2. Comments */}
          <button
            type="button"
            onClick={() => setCommentsSheetOpen(true)}
            aria-label={t.feed.comment}
            title={t.feed.comment}
            className="min-w-[44px] min-h-[32px] flex items-center justify-center gap-1 rounded-xl text-xs font-bold text-zinc-100 active:scale-90 transition-transform"
          >
            <MessageCircle className="w-[18px] h-[18px]" />
            <span className="text-[11px] tabular-nums text-zinc-300">
              {activeReel.comments.length}
            </span>
          </button>

          {/* 3. Save */}
          <button
            type="button"
            onClick={() => onToggleSave(activeReel.id)}
            aria-label={t.feed.save}
            title={savedReelIds.includes(activeReel.id) ? t.feed.saved : t.feed.save}
            className="min-w-[40px] min-h-[32px] flex items-center justify-center rounded-xl active:scale-90 transition-transform"
          >
            <Bookmark
              className={`w-[18px] h-[18px] ${
                savedReelIds.includes(activeReel.id)
                  ? 'text-amber-300 fill-amber-300'
                  : 'text-zinc-100'
              }`}
            />
          </button>

          {/* 4. Share */}
          <button
            type="button"
            onClick={() => onShare(activeReel)}
            aria-label={t.feed.share}
            title={t.feed.share}
            className="min-w-[40px] min-h-[32px] flex items-center justify-center rounded-xl text-zinc-100 active:scale-90 transition-transform"
          >
            <Share2 className="w-[18px] h-[18px]" />
          </button>

          {/* 5. Sound / Mute */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.feed.unmute : t.feed.mute}
            title={muted ? t.feed.unmute : t.feed.mute}
            className={`min-w-[40px] min-h-[32px] flex items-center justify-center rounded-xl active:scale-90 transition-transform ${
              muted ? 'text-zinc-200' : 'text-amber-300'
            }`}
          >
            {muted ? (
              <VolumeX className="w-[18px] h-[18px]" />
            ) : (
              <Volume2 className="w-[18px] h-[18px]" />
            )}
          </button>

          {/* 6. Hide UI / Clean View */}
          <button
            type="button"
            onClick={onToggleCleanMode}
            aria-label={t.feed.hideUi}
            title={t.feed.hideUi}
            className="min-w-[40px] min-h-[32px] flex items-center justify-center rounded-xl text-zinc-200 hover:text-white active:scale-90 transition-transform"
          >
            <Eye className="w-[18px] h-[18px]" />
          </button>
        </div>
      )}

      {/* Subtle Floating Eye-Off Restore Pill (Only visible during Clean View on Mobile) */}
      {cleanMode && (
        <button
          type="button"
          onClick={onToggleCleanMode}
          aria-label={t.feed.showUi}
          title={t.feed.showUi}
          className="md:hidden fixed bottom-[4.5rem] end-3 z-50 h-8 px-2.5 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-amber-200 text-[11px] font-semibold flex items-center gap-1.5 shadow-lg active:scale-95 transition-all animate-fade-in"
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>{t.feed.showUi}</span>
        </button>
      )}

      {/* Mobile Comments Slide-Up Sheet */}
      {commentsSheetOpen && activeReel && (
        <div
          className="md:hidden fixed inset-0 z-[110] bg-black/65 backdrop-blur-sm flex flex-col justify-end animate-fade-in"
          onClick={() => setCommentsSheetOpen(false)}
        >
          <div
            className="w-full max-h-[75vh] bg-[#121216] border-t border-white/12 rounded-t-3xl flex flex-col overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{t.feed.commentsTitle}</h3>
              <button
                type="button"
                onClick={() => setCommentsSheetOpen(false)}
                className="w-9 h-9 rounded-full bg-white/8 flex items-center justify-center text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {activeReel.comments.length === 0 ? (
                <p className="text-sm text-zinc-500 py-6 text-center">{t.feed.noComments}</p>
              ) : (
                activeReel.comments.map((comment) => (
                  <div key={comment.id} className="flex items-start gap-2.5 pb-3 border-b border-white/8 last:border-b-0">
                    <UserAvatar
                      name={comment.authorName}
                      avatarUrl={comment.authorAvatarUrl}
                      presetId={comment.authorAvatarPresetId}
                      sizeClass="w-7 h-7 mt-0.5"
                      textClass="text-[10px]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between text-xs mb-1 gap-2">
                        <span className="font-semibold text-white truncate">{comment.authorName}</span>
                        <span className="text-zinc-500 tabular-nums shrink-0">{comment.createdAt}</span>
                      </div>
                      <p className="text-sm text-zinc-300">{comment.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleMobileCommentSubmit}
              className="p-3 border-t border-white/8 bg-[#0D0D10] flex items-center gap-2 pb-6"
            >
              <input
                type="text"
                value={mobileCommentText}
                onChange={(e) => setMobileCommentText(e.target.value)}
                placeholder={t.feed.commentPlaceholder}
                className="flex-1 h-11 px-4 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
              />
              <button
                type="submit"
                disabled={!mobileCommentText.trim()}
                className="h-11 px-4 rounded-xl gradient-cta text-white text-sm font-bold disabled:opacity-40"
              >
                <Send className="w-4 h-4 rtl:-scale-x-100" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
