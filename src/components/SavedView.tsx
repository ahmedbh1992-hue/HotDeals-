import { useState } from 'react';
import { Bookmark, Heart, Play } from 'lucide-react';
import { formatLocationBreadcrumb } from '../data/locations';
import { getText } from '../data/translations';
import { Language, Reel } from '../types';
import { getReelCoverUrl } from '../utils/video';

interface SavedViewProps {
  reels: Reel[];
  savedReelIds: string[];
  likedReelIds: string[];
  lang: Language;
  onOpenReel: (reelId: string) => void;
  onBrowseFeed: () => void;
}

export function SavedView({
  reels,
  savedReelIds,
  likedReelIds,
  lang,
  onOpenReel,
  onBrowseFeed,
}: SavedViewProps) {
  const t = getText(lang);
  const [subTab, setSubTab] = useState<'saved' | 'liked'>('saved');

  const items =
    subTab === 'saved'
      ? reels.filter((r) => savedReelIds.includes(r.id))
      : reels.filter((r) => likedReelIds.includes(r.id));

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-10 pb-24 md:pb-12 space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-white">
          {t.saved.title}
        </h1>
        <p className="text-sm md:text-base text-zinc-400">{t.saved.subtitle}</p>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-white/10">
          <button
            type="button"
            onClick={() => setSubTab('saved')}
            className={`h-9 px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors tabular-nums ${
              subTab === 'saved'
                ? 'bg-white text-zinc-950'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>
              {t.saved.tabSaved} ({savedReelIds.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('liked')}
            className={`h-9 px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors tabular-nums ${
              subTab === 'liked'
                ? 'bg-white text-zinc-950'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>
              {t.saved.tabLiked} ({likedReelIds.length})
            </span>
          </button>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-white/6 border border-white/10 flex items-center justify-center">
            {subTab === 'saved' ? (
              <Bookmark className="w-6 h-6 text-amber-300" />
            ) : (
              <Heart className="w-6 h-6 text-rose-400" />
            )}
          </div>
          <h2 className="text-lg font-bold text-white">
            {subTab === 'saved' ? t.saved.emptySavedTitle : t.saved.emptyLikedTitle}
          </h2>
          <p className="text-sm text-zinc-400 max-w-sm mx-auto">
            {subTab === 'saved' ? t.saved.emptySavedDesc : t.saved.emptyLikedDesc}
          </p>
          <button
            type="button"
            onClick={onBrowseFeed}
            className="h-11 px-5 rounded-xl gradient-cta text-white text-sm font-bold hover:brightness-110 transition"
          >
            {t.saved.browseFeed}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((reel) => (
            <button
              key={reel.id}
              type="button"
              onClick={() => onOpenReel(reel.id)}
              className="group relative aspect-[9/16] rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 text-start"
            >
              {getReelCoverUrl(reel) ? (
                <img
                  src={getReelCoverUrl(reel)}
                  alt={lang === 'ar' ? reel.captionAr : reel.captionEn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-rose-950/60 to-zinc-950" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <span className="absolute top-3 end-3 w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white">
                <Play className="w-3.5 h-3.5 fill-white ms-0.5" />
              </span>
              {reel.price !== undefined && (
                <span className="absolute top-3 start-3 px-2 py-1 rounded-lg bg-black/65 backdrop-blur-md border border-amber-400/35 text-[11px] font-bold text-amber-200 tabular-nums">
                  {reel.price.toLocaleString()}{' '}
                  {reel.currency
                    ? t.escrow.currencyNames[reel.currency]
                    : t.escrow.currencyNames.MAD}
                </span>
              )}
              <div className="absolute bottom-3 inset-x-3 space-y-1">
                <p className="text-[11px] font-medium text-amber-300 truncate">
                  {formatLocationBreadcrumb(reel.countryId, reel.cityId, reel.neighborhoodId, lang)}
                </p>
                <p className="text-xs font-semibold text-white line-clamp-2">
                  {lang === 'ar' ? reel.captionAr : reel.captionEn}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
