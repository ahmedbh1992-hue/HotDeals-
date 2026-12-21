import { FormEvent, useEffect, useState } from 'react';
import { Flame, UserCheck, X, Zap } from 'lucide-react';
import { getText } from '../data/translations';
import { Language, UserProfile } from '../types';
import { AVATAR_PRESETS, buildHandleFromName } from '../utils/avatar';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AuthModalProps {
  open: boolean;
  lang: Language;
  initialProfile?: UserProfile;
  onClose: () => void;
  onAuthComplete: (profile: UserProfile) => void;
}

export function AuthModal({
  open,
  lang,
  initialProfile,
  onClose,
  onAuthComplete,
}: AuthModalProps) {
  const t = getText(lang);
  const [name, setName] = useState(initialProfile?.isAuthenticated ? initialProfile.name : '');
  const [contact, setContact] = useState(initialProfile?.contact ?? '');
  const [presetId, setPresetId] = useState(initialProfile?.avatarPresetId ?? AVATAR_PRESETS[0].id);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setName(initialProfile?.isAuthenticated ? initialProfile.name : '');
    setContact(initialProfile?.contact ?? '');
    setPresetId(initialProfile?.avatarPresetId ?? AVATAR_PRESETS[0].id);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, initialProfile]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError(t.auth.nameError);
      return;
    }

    onAuthComplete({
      uid: initialProfile?.uid || `user-${Date.now()}`,
      name: cleanName,
      handle: buildHandleFromName(cleanName),
      city: initialProfile?.city || (lang === 'ar' ? 'أكادير، المغرب' : 'Agadir, Morocco'),
      contact: contact.trim(),
      avatarUrl: undefined,
      avatarPresetId: presetId,
      isAuthenticated: true,
      isGuest: false,
      provider: 'local',
    });
    onClose();
  };

  const handleQuickGuest = () => {
    const guestId = Math.floor(100 + Math.random() * 900);
    const guestName = `${t.auth.guestDefaultName} #${guestId}`;
    onAuthComplete({
      uid: `guest-${Date.now()}`,
      name: guestName,
      handle: `@guest.${guestId}`,
      city: initialProfile?.city || (lang === 'ar' ? 'المغرب' : 'Morocco'),
      contact: '',
      avatarUrl: undefined,
      avatarPresetId: 'emerald',
      isAuthenticated: true,
      isGuest: true,
      provider: 'guest',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/78 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.auth.title}
        className="w-full md:max-w-md max-h-[90dvh] overflow-y-auto bg-[#111115] border border-white/12 rounded-t-3xl md:rounded-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 animate-slide-up shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1 bg-zinc-700 rounded-full mx-auto -mt-1" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl gradient-cta flex items-center justify-center text-white shadow-lg shadow-rose-500/20 shrink-0">
              <Flame className="w-5 h-5 fill-white/20" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-white truncate">{t.auth.title}</h2>
              <p className="text-xs text-zinc-400 leading-relaxed mt-0.5">{t.auth.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.auth.close}
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-zinc-300 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <GoogleSignInButton
            lang={lang}
            onSuccess={(profile) => {
              onAuthComplete(profile);
              onClose();
            }}
          />

          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <span className="flex-1 h-px bg-white/8" />
            <span>{t.auth.divider}</span>
            <span className="flex-1 h-px bg-white/8" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-xl px-3.5 py-2">
              {error}
            </p>
          )}

          <label className="space-y-1.5 block">
            <span className="text-xs font-bold text-zinc-200">{t.auth.nameLabel}</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.auth.namePlaceholder}
              autoFocus
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-900 border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-zinc-300">{t.auth.contactLabel}</span>
            <input
              type="text"
              dir="ltr"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder={t.auth.contactPlaceholder}
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
          </label>

          {/* Compact Preset Avatar Picker */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-zinc-300 block">
              {t.account.presetsLabel}
            </span>
            <div className="flex items-center gap-2">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPresetId(preset.id)}
                  title={lang === 'ar' ? preset.labelAr : preset.labelEn}
                  className={`w-9 h-9 rounded-full ${preset.gradientClass} transition-transform ${
                    presetId === preset.id
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-[#111115] scale-105'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl gradient-cta text-white text-sm font-extrabold flex items-center justify-center gap-2 hover:brightness-110 transition shadow-lg shadow-rose-500/20"
          >
            <UserCheck className="w-4 h-4" />
            <span>{t.auth.submitBtn}</span>
          </button>
        </form>

        <div className="flex items-center gap-3 text-xs text-zinc-500">
          <span className="flex-1 h-px bg-white/8" />
          <span>{t.auth.divider}</span>
          <span className="flex-1 h-px bg-white/8" />
        </div>

        <button
          type="button"
          onClick={handleQuickGuest}
          className="w-full h-11 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
        >
          <Zap className="w-4 h-4 text-amber-300" />
          <span>{t.auth.guestBtn}</span>
        </button>
      </div>
    </div>
  );
}
