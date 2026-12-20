import { useEffect } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  Flame,
  MapPin,
  ShieldCheck,
  Star,
  Store,
  X,
} from 'lucide-react';
import { formatLocationBreadcrumb } from '../data/locations';
import { getText } from '../data/translations';
import { Language, LocationFilter, Reel } from '../types';

interface DealDetailsModalProps {
  reel: Reel | null;
  lang: Language;
  votedOptionId?: string;
  onClose: () => void;
  onVote: (pollId: string, optionId: string) => void;
  onOpenEscrow: (reelId: string) => void;
  onDirectOrder: (reelId: string) => void;
  onFilterByLocation: (filter: LocationFilter) => void;
}

export function DealDetailsModal({
  reel,
  lang,
  votedOptionId,
  onClose,
  onVote,
  onOpenEscrow,
  onDirectOrder,
  onFilterByLocation,
}: DealDetailsModalProps) {
  const t = getText(lang);

  useEffect(() => {
    if (!reel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reel, onClose]);

  if (!reel) return null;

  const locationLabel = formatLocationBreadcrumb(
    reel.countryId,
    reel.cityId,
    reel.neighborhoodId,
    lang
  );
  const currencyLabel = reel.currency
    ? t.escrow.currencyNames[reel.currency]
    : t.escrow.currencyNames.MAD;
  const storeName =
    (lang === 'ar' ? reel.storeNameAr : reel.storeNameEn) ||
    (lang === 'ar' ? reel.dealTitleAr : reel.dealTitleEn) ||
    (lang === 'ar' ? reel.promo?.titleAr : reel.promo?.titleEn) ||
    t.feed.promoLabel;
  const dealTitle =
    (lang === 'ar' ? reel.dealTitleAr : reel.dealTitleEn) ||
    (lang === 'ar' ? reel.promo?.titleAr : reel.promo?.titleEn) ||
    '';
  const summaryText = dealTitle || (lang === 'ar' ? reel.captionAr : reel.captionEn);
  const rating = reel.creatorRating ?? 4.9;
  const isVerified = reel.creatorVerified ?? true;
  const clicks = reel.promo?.clicks ?? 0;

  const phone = (reel.creatorWhatsapp ?? '212600112233').replace(/[^\d]/g, '');
  const whatsappText = encodeURIComponent(
    lang === 'ar'
      ? `السلام عليكم ${storeName}، أرغب في طلب: ${summaryText}${
          reel.price !== undefined ? ` (${reel.price} ${currencyLabel})` : ''
        } - ${locationLabel}`
      : `Hi ${storeName}, I'd like to order: ${summaryText}${
          reel.price !== undefined ? ` (${reel.price} ${currencyLabel})` : ''
        } - ${locationLabel}`
  );
  const directOrderUrl = reel.promo?.url?.startsWith('http')
    ? reel.promo.url
    : `https://wa.me/${phone}?text=${whatsappText}`;

  const poll = reel.poll;
  const totalVotes = poll
    ? poll.options.reduce((sum, opt) => sum + opt.votes, 0)
    : 0;
  const hasVoted = Boolean(votedOptionId);

  return (
    <div
      className="fixed inset-0 z-[112] bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.deal.detailsTitle}
        className="w-full md:max-w-md bg-[#111115] border border-white/12 rounded-t-3xl md:rounded-2xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3.5 animate-slide-up shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="md:hidden w-9 h-1 bg-zinc-700 rounded-full mx-auto -mt-1" />

        {/* Compact Top Row: Avatar + Store + Verified + Location + Rating + Price + Close */}
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl overflow-hidden bg-gradient-to-br from-rose-950/70 via-zinc-900 to-amber-950/60 border border-white/12 flex items-center justify-center shrink-0">
            {reel.bannerImageUrl || reel.creatorAvatarUrl ? (
              <img
                src={reel.bannerImageUrl || reel.creatorAvatarUrl}
                alt={storeName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Store className="w-5 h-5 text-amber-300" />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-sm font-extrabold text-white truncate">
                {storeName}
              </h2>
              {isVerified && (
                <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-300 tabular-nums shrink-0 ms-1">
                <span>{rating.toFixed(1)}</span>
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-zinc-400 min-w-0">
              <button
                type="button"
                onClick={() => {
                  onFilterByLocation({
                    countryId: reel.countryId,
                    cityId: reel.cityId,
                    neighborhoodId: reel.neighborhoodId,
                  });
                  onClose();
                }}
                className="inline-flex items-center gap-1 text-zinc-300 hover:text-amber-300 truncate transition-colors"
              >
                <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">{locationLabel}</span>
              </button>
              <span aria-hidden="true" className="text-zinc-600 shrink-0">
                ·
              </span>
              <span className="inline-flex items-center gap-0.5 text-orange-300 font-semibold tabular-nums shrink-0">
                <Flame className="w-3 h-3 text-orange-400" />
                <span>{clicks}</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.deal.closeDetails}
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-zinc-300 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Concise Summary (max 2 lines) + Price Badge */}
        <div className="flex items-start justify-between gap-3 py-2.5 border-y border-white/8">
          <p className="text-xs sm:text-[13px] text-zinc-200 leading-relaxed line-clamp-2 flex-1">
            {summaryText}
          </p>
          {reel.price !== undefined && (
            <span className="px-2.5 py-1 rounded-xl bg-amber-500/18 border border-amber-400/40 text-xs sm:text-sm font-extrabold text-amber-200 tabular-nums whitespace-nowrap shrink-0">
              {reel.price.toLocaleString()} {currencyLabel}
            </span>
          )}
        </div>

        {/* Compact 3-Column Price Poll */}
        {poll && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white">{t.deal.shortPollQuestion}</span>
              <span className="text-[11px] text-zinc-400 tabular-nums">
                {totalVotes} {t.feed.votes}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {poll.options.slice(0, 3).map((opt, idx) => {
                const isSelected = votedOptionId === opt.id;
                const pct =
                  totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                const shortLabel =
                  t.deal.shortPollOptions[idx] ??
                  (lang === 'ar' ? opt.labelAr : opt.labelEn);

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onVote(poll.id, opt.id)}
                    className={`relative overflow-hidden rounded-xl border px-2 py-2.5 flex flex-col items-center justify-center gap-1 min-h-[60px] text-center transition-colors ${
                      isSelected
                        ? 'border-rose-400/70 bg-rose-500/14'
                        : 'border-white/10 bg-zinc-900/75 hover:bg-zinc-800/85 hover:border-white/20'
                    }`}
                  >
                    {/* Live animated GPU bar */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-full origin-bottom transition-transform duration-500 ease-out pointer-events-none ${
                        isSelected ? 'gradient-bar opacity-25' : 'bg-white/10'
                      }`}
                      style={{
                        transform: `scaleY(${hasVoted ? pct / 100 : 0})`,
                      }}
                    />

                    <span className="relative z-10 text-[11px] font-bold text-white leading-tight flex items-center justify-center gap-1">
                      {isSelected && (
                        <CheckCircle2 className="w-3 h-3 text-amber-300 shrink-0" />
                      )}
                      <span className="line-clamp-2">{shortLabel}</span>
                    </span>

                    <span className="relative z-10 text-[11px] font-extrabold text-amber-200 tabular-nums h-3.5 leading-none">
                      {hasVoted ? `${pct}%` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Side-by-Side Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenEscrow(reel.id);
            }}
            className="h-11 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs sm:text-[13px] font-extrabold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.deal.escrowBtn}</span>
          </button>

          <a
            href={directOrderUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onDirectOrder(reel.id)}
            className="h-11 px-3 rounded-xl gradient-cta hover:brightness-110 text-white text-xs sm:text-[13px] font-extrabold flex items-center justify-center gap-1.5 transition whitespace-nowrap"
          >
            <span className="truncate">{t.deal.directOrderShort}</span>
            <ArrowUpRight className="w-4 h-4 shrink-0 rtl:-scale-x-100" />
          </a>
        </div>
      </div>
    </div>
  );
}
