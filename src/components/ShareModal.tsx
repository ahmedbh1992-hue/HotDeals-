import { Check, Copy, ExternalLink, MessageSquareShare, Share2, X } from 'lucide-react';
import { useState } from 'react';
import { getText } from '../data/translations';
import { Language, SharePayload } from '../types';

interface ShareModalProps {
  payload: SharePayload | null;
  lang: Language;
  onClose: () => void;
  onCopied: () => void;
}

export function ShareModal({ payload, lang, onClose, onCopied }: ShareModalProps) {
  const t = getText(lang);
  const [copied, setCopied] = useState(false);

  if (!payload) return null;

  const encodedUrl = encodeURIComponent(payload.url);
  const encodedText = encodeURIComponent(`${payload.title}\n${payload.url}`);

  const whatsappUrl = `https://wa.me/?text=${encodedText}`;
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(payload.title)}&url=${encodedUrl}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(payload.url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = payload.url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    setCopied(true);
    onCopied();
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.subtitle,
          url: payload.url,
        });
      } catch {
        // User cancelled share sheet
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[115] bg-black/70 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-md bg-[#121216] border border-white/12 rounded-t-3xl md:rounded-2xl p-5 pb-8 md:pb-5 space-y-5 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white">{t.share.title}</h2>
            <p className="text-xs text-zinc-400 truncate mt-0.5">{payload.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-zinc-300 shrink-0"
            aria-label={t.share.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Copy link box */}
        <div className="flex items-center gap-2 p-2 rounded-xl bg-zinc-900 border border-white/10">
          <input
            type="text"
            readOnly
            dir="ltr"
            value={payload.url}
            className="flex-1 min-w-0 bg-transparent text-xs text-zinc-300 px-2 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="h-9 px-3 rounded-lg gradient-cta text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t.share.copied : t.share.copyLink}</span>
          </button>
        </div>

        {/* Social Share Buttons */}
        <div className="grid grid-cols-1 gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-200 text-sm font-semibold flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <MessageSquareShare className="w-4 h-4" />
              <span>{t.share.whatsapp}</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </a>

          <a
            href={xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-white text-sm font-semibold flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Share2 className="w-4 h-4" />
              <span>{t.share.xShare}</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </a>

          <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 px-4 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/30 text-sky-200 text-sm font-semibold flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Share2 className="w-4 h-4" />
              <span>{t.share.facebook}</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </a>

          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="h-11 px-4 rounded-xl bg-white/6 hover:bg-white/12 text-zinc-200 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>{t.share.nativeShare}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
