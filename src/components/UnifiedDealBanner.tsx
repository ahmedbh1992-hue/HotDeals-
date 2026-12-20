import { ArrowUpRight, BadgeCheck, Flame, Store } from 'lucide-react';
import { getText } from '../data/translations';
import { Language, Reel } from '../types';

interface UnifiedDealBannerProps {
  reel: Reel;
  lang: Language;
  onTap: (reelId: string) => void;
  className?: string;
}

export function UnifiedDealBanner({
  reel,
  lang,
  onTap,
  className = '',
}: UnifiedDealBannerProps) {
  const t = getText(lang);

  const storeName =
    (lang === 'ar' ? reel.storeNameAr : reel.storeNameEn) ||
    (lang === 'ar' ? reel.dealTitleAr : reel.dealTitleEn) ||
    (lang === 'ar' ? reel.promo?.titleAr : reel.promo?.titleEn) ||
    t.feed.promoLabel;
  const clicks = reel.promo?.clicks ?? 0;
  const currencyLabel = reel.currency
    ? t.escrow.currencyNames[reel.currency]
    : t.escrow.currencyNames.MAD;

  return (
    <button
      type="button"
      onClick={() => onTap(reel.id)}
      title={t.deal.tapToOpen}
      className={`w-full text-start rounded-2xl bg-[#101014]/86 hover:bg-[#17171E]/95 backdrop-blur-xl border border-white/15 hover:border-amber-400/55 px-2.5 py-2 shadow-2xl transition-all active:scale-[0.99] flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${className}`}
    >
      {/* Dedicated Banner Image -> Creator Avatar -> Sleek Store Icon (never video thumbnail) */}
      <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-rose-950/70 via-zinc-900 to-amber-950/60 border border-white/12 flex items-center justify-center shrink-0">
        {reel.bannerImageUrl || reel.creatorAvatarUrl ? (
          <img
            src={reel.bannerImageUrl || reel.creatorAvatarUrl}
            alt={storeName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <Store className="w-4 h-4 text-amber-300" />
        )}
      </div>

      {/* Single-Row Compact Store Name + Price + Live Clicks */}
      <div className="flex-1 min-w-0 leading-tight">
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-xs font-extrabold text-white truncate group-hover:text-amber-200 transition-colors">
            {storeName}
          </span>
          {(reel.creatorVerified ?? true) && (
            <BadgeCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          )}
        </div>

        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] tabular-nums whitespace-nowrap">
          {reel.price !== undefined && (
            <span className="font-extrabold text-amber-300 shrink-0">
              {reel.price.toLocaleString()} {currencyLabel}
            </span>
          )}
          <span aria-hidden="true" className="text-zinc-600 shrink-0">
            ·
          </span>
          <span className="inline-flex items-center gap-0.5 font-bold text-orange-300 whitespace-nowrap shrink-0">
            <Flame className="w-3 h-3 text-orange-400 shrink-0" />
            <span>
              {clicks} {t.feed.clicks}
            </span>
          </span>
        </div>
      </div>

      {/* Eye-Catching Open / فتح CTA Pill */}
      <span className="shrink-0 h-8 px-2 rounded-xl gradient-cta text-white text-[11px] font-extrabold inline-flex items-center gap-0.5 shadow-md shadow-rose-500/20 group-hover:brightness-110 transition whitespace-nowrap">
        <span>{t.deal.openBtn}</span>
        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 rtl:-scale-x-100" />
      </span>
    </button>
  );
}
