import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { getText } from '../data/translations';
import { Language } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallAppButtonProps {
  lang: Language;
  variant?: 'card' | 'compact';
  className?: string;
}

export function InstallAppButton({
  lang,
  variant = 'card',
  className = '',
}: InstallAppButtonProps) {
  const t = getText(lang);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Hide completely when already running as an installed standalone PWA
  if (isInstalled) return null;

  // Only show when native prompt is available (Android/Chrome/Desktop) or on iOS Safari
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          title={t.pwa.installBtn}
          aria-label={t.pwa.installBtn}
          className={`w-full h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap backdrop-blur-md ${className}`}
        >
          <Download className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="hidden lg:inline">{t.pwa.installBtn}</span>
        </button>
      ) : (
        <div
          className={`w-full max-w-full min-w-0 box-border overflow-hidden rounded-2xl bg-[#111114]/85 backdrop-blur-xl border border-white/12 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl shadow-black/25 ${className}`}
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl gradient-cta flex items-center justify-center shadow-lg shadow-rose-500/20 shrink-0">
              <Smartphone className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  {t.pwa.installTitle}
                </h2>
                {isIOS && !isInstallable && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/8 border border-white/12 text-zinc-300">
                    {t.pwa.iosBadge}
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {t.pwa.installDesc}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClick}
            className="h-10 px-5 rounded-xl gradient-cta text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition shadow-lg shadow-rose-500/20 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{t.pwa.installBtn}</span>
          </button>
        </div>
      )}

      {/* Sleek iOS Safari Home Screen Guide Modal */}
      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#121216]/95 backdrop-blur-2xl border border-white/15 p-5 shadow-2xl space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icon-192.png"
                  alt="HotDeals"
                  className="w-11 h-11 rounded-xl border border-white/15 shrink-0"
                />
                <div>
                  <h3
                    id="ios-install-title"
                    className="text-base font-extrabold text-white"
                  >
                    {t.pwa.iosGuideTitle}
                  </h3>
                  <p className="text-[11px] text-amber-300 font-semibold">
                    {t.pwa.iosBadge}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={t.pwa.close}
                className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/14 text-zinc-300 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-200 leading-relaxed bg-white/[0.04] border border-white/10 rounded-xl p-3">
              {t.pwa.iosGuideDesc}
            </p>

            <ol className="space-y-2.5 text-xs text-zinc-300">
              <li className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0">
                  <Share className="w-3.5 h-3.5" />
                </span>
                <span>{t.pwa.iosStep1}</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                  <PlusSquare className="w-3.5 h-3.5" />
                </span>
                <span>{t.pwa.iosStep2}</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-extrabold text-[11px] flex items-center justify-center shrink-0">
                  3
                </span>
                <span>{t.pwa.iosStep3}</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full h-10 rounded-xl gradient-cta text-white text-sm font-bold hover:brightness-110 transition"
            >
              {t.pwa.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
