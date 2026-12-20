import { ArrowUpRight, Flame } from 'lucide-react';
import { getText } from '../data/translations';
import { Language, PromoBanner } from '../types';

interface PromoCardProps {
  promo: PromoBanner;
  lang: Language;
  onClickPromo: (promoId: string, url: string) => void;
}

export function PromoCard({ promo, lang, onClickPromo }: PromoCardProps) {
  const t = getText(lang);
  const title = lang === 'ar' ? promo.titleAr : promo.titleEn;
  const subtitle = lang === 'ar' ? promo.subtitleAr : promo.subtitleEn;
  const cta = lang === 'ar' ? promo.ctaAr : promo.ctaEn;

  return (
    <a
      href={promo.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => onClickPromo(promo.id, promo.url)}
      className="block w-full text-start rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/12 via-rose-500/8 to-zinc-900/90 hover:border-amber-400/55 p-4 transition-colors group"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold text-amber-300">{t.feed.promoLabel}</span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-300 tabular-nums">
          <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
          <span>
            {promo.clicks} {t.feed.clicks}
          </span>
        </span>
      </div>

      <h3 className="text-sm font-bold text-white leading-snug mb-1">{title}</h3>
      {subtitle && <p className="text-xs text-zinc-300 leading-relaxed mb-3">{subtitle}</p>}

      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-white/10 group-hover:bg-white/18 px-3 py-1.5 rounded-lg transition-colors">
        <span>{cta}</span>
        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 rtl:-scale-x-100" />
      </span>
    </a>
  );
}
