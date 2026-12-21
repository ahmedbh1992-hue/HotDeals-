import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Edit3,
  Eye,
  Film,
  Flame,
  LogIn,
  LogOut,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { formatLocationBreadcrumb } from '../data/locations';
import { getText } from '../data/translations';
import { Language, Reel, SeoArticle, UserProfile } from '../types';
import { AVATAR_PRESETS, compressAvatarToDataUrl } from '../utils/avatar';
import { getReelCoverUrl, isYouTubeUrl } from '../utils/video';
import { GoogleSignInButton } from './GoogleSignInButton';
import { InstallAppButton } from './InstallAppButton';
import { UserAvatar } from './UserAvatar';

interface AccountViewProps {
  profile: UserProfile;
  reels: Reel[];
  articles: SeoArticle[];
  savedCount: number;
  votesCount: number;
  lang: Language;
  onUpdateProfile: (profile: UserProfile) => void;
  onGoogleAuthSuccess?: (profile: UserProfile) => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenSaved: () => void;
  onOpenReel: (reelId: string) => void;
  onEditReel: (reelId: string) => void;
  onDeleteReel: (reelId: string) => void;
  onOpenArticle: (articleId: string) => void;
  onDeleteArticle: (articleId: string) => void;
  onOpenPublish: () => void;
  onResetDemo: () => void;
}

export function AccountView({
  profile,
  reels,
  articles,
  savedCount,
  votesCount,
  lang,
  onUpdateProfile,
  onGoogleAuthSuccess,
  onOpenAuth,
  onSignOut,
  onOpenSaved,
  onOpenReel,
  onEditReel,
  onDeleteReel,
  onOpenArticle,
  onDeleteArticle,
  onOpenPublish,
  onResetDemo,
}: AccountViewProps) {
  const t = getText(lang);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [city, setCity] = useState(profile.city);
  const [contact, setContact] = useState(profile.contact ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(profile.avatarUrl);
  const [avatarPresetId, setAvatarPresetId] = useState<string>(
    profile.avatarPresetId ?? AVATAR_PRESETS[0].id
  );
  const [avatarError, setAvatarError] = useState<string | null>(null);

  useEffect(() => {
    setName(profile.name);
    setHandle(profile.handle);
    setCity(profile.city);
    setContact(profile.contact ?? '');
    setAvatarUrl(profile.avatarUrl);
    setAvatarPresetId(profile.avatarPresetId ?? AVATAR_PRESETS[0].id);
  }, [profile]);

  const myReels = reels.filter((r) => r.isUserCreated);
  const myArticles = articles.filter((a) => a.isUserCreated);

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarError(t.account.avatarError);
      return;
    }

    try {
      const dataUrl = await compressAvatarToDataUrl(file);
      setAvatarUrl(dataUrl);
      setAvatarError(null);
      if (!editing) {
        onUpdateProfile({
          ...profile,
          avatarUrl: dataUrl,
          avatarPresetId,
        });
      }
    } catch {
      setAvatarError(t.account.avatarError);
    }
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || profile.name;
    const rawHandle = handle.trim() || profile.handle;
    const formattedHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;

    onUpdateProfile({
      ...profile,
      name: cleanName,
      handle: formattedHandle,
      city: city.trim() || profile.city,
      contact: contact.trim(),
      avatarUrl,
      avatarPresetId,
      isAuthenticated: true,
    });
    setEditing(false);
    setAvatarError(null);
  };

  return (
    <div className="w-full max-w-md md:max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-10 pb-24 md:pb-12 space-y-6 md:space-y-8 box-border overflow-x-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoUpload}
        className="hidden"
      />

      <InstallAppButton lang={lang} variant="card" />

      {!profile.isAuthenticated ? (
        <section className="w-full max-w-full min-w-0 box-border overflow-hidden rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 md:p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl gradient-cta mx-auto flex items-center justify-center shadow-lg shadow-rose-500/20">
            <Zap className="w-7 h-7 text-white" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto min-w-0">
            <h1 className="text-xl md:text-2xl font-extrabold text-white break-words">
              {t.account.signedOutTitle}
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed break-words">
              {t.account.signedOutDesc}
            </p>
          </div>
          <div className="w-full max-w-sm mx-auto space-y-3 pt-1">
            <GoogleSignInButton
              lang={lang}
              onSuccess={(nextProfile) => {
                if (onGoogleAuthSuccess) {
                  onGoogleAuthSuccess(nextProfile);
                } else {
                  onUpdateProfile(nextProfile);
                }
              }}
            />

            <div className="flex items-center gap-3 text-xs text-zinc-500">
              <span className="flex-1 h-px bg-white/8" />
              <span>{t.auth.divider}</span>
              <span className="flex-1 h-px bg-white/8" />
            </div>

            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full h-11 px-6 rounded-xl gradient-cta text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 hover:brightness-110 transition shadow-lg shadow-rose-500/20 max-w-full"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{t.account.signInBtn}</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="w-full max-w-full min-w-0 box-border overflow-hidden rounded-2xl bg-[#111114] border border-white/8 p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="w-full min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="w-full min-w-0 flex items-start sm:items-center gap-3.5 sm:gap-4">
              <div className="relative w-16 h-16 shrink-0 rounded-2xl overflow-hidden group">
                <UserAvatar
                  name={profile.name}
                  avatarUrl={profile.avatarUrl}
                  presetId={profile.avatarPresetId}
                  sizeClass="w-16 h-16"
                  textClass="text-xl"
                  roundedClass="rounded-2xl"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={t.account.uploadPhoto}
                  aria-label={t.account.uploadPhoto}
                  className="absolute bottom-0 right-0 w-6 h-6 rounded-tl-lg bg-zinc-900/95 border-t border-l border-white/25 hover:border-amber-400 text-amber-300 flex items-center justify-center shadow transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 min-w-0 w-full space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 min-w-0 w-full">
                  <h1 className="text-lg sm:text-xl md:text-2xl font-extrabold text-white truncate max-w-full">
                    {profile.name}
                  </h1>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                      profile.provider === 'google'
                        ? 'bg-sky-500/12 border-sky-400/35 text-sky-200'
                        : profile.isGuest
                          ? 'bg-amber-500/12 border-amber-400/35 text-amber-200'
                          : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                    }`}
                  >
                    {profile.provider === 'google'
                      ? t.auth.googleBadge
                      : profile.isGuest
                        ? t.account.guestBadge
                        : t.account.signedInBadge}
                  </span>
                  {profile.role === 'admin' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border bg-amber-500/15 border-amber-400/40 text-amber-200 shrink-0">
                      <ShieldCheck className="w-3 h-3 shrink-0" />
                      <span>{t.auth.adminBadge}</span>
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs sm:text-sm text-zinc-400 truncate max-w-full ${
                    lang === 'ar' ? 'text-right' : 'text-left'
                  }`}
                  dir="ltr"
                >
                  {profile.handle}
                </p>
                {profile.contact && (
                  <p
                    className={`text-xs text-zinc-400 break-all max-w-full leading-snug ${
                      lang === 'ar' ? 'text-right' : 'text-left'
                    }`}
                    dir="ltr"
                  >
                    {profile.contact}
                  </p>
                )}
                <p className="text-xs text-amber-300 truncate max-w-full">{profile.city}</p>
              </div>
            </div>

            <div className="w-full max-w-full sm:w-auto flex flex-wrap items-center gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={() => setEditing((prev) => !prev)}
                className="flex-1 sm:flex-none min-w-0 h-10 px-3.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors max-w-full"
              >
                <Edit3 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.account.editProfile}</span>
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex-1 sm:flex-none min-w-0 h-10 px-3 rounded-xl bg-amber-500/12 hover:bg-amber-500/22 border border-amber-400/30 text-xs font-semibold text-amber-200 flex items-center justify-center gap-1.5 transition-colors max-w-full"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {profile.isGuest ? t.account.signInBtn : t.auth.guestBtn}
                </span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                title={t.account.signOutBtn}
                aria-label={t.account.signOutBtn}
                className="h-10 w-10 rounded-xl bg-rose-500/12 hover:bg-rose-500/22 text-rose-300 flex items-center justify-center shrink-0 transition-colors"
              >
                <LogOut className="w-4 h-4 rtl:-scale-x-100" />
              </button>
            </div>
          </div>

          {profile.provider !== 'google' && (
            <div className="w-full max-w-full min-w-0 pt-4 border-t border-white/8">
              <GoogleSignInButton
                lang={lang}
                compact
                onSuccess={(nextProfile) => {
                  if (onGoogleAuthSuccess) {
                    onGoogleAuthSuccess(nextProfile);
                  } else {
                    onUpdateProfile(nextProfile);
                  }
                }}
              />
            </div>
          )}

          {avatarError && (
            <p className="w-full text-xs text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-xl px-3.5 py-2 break-words">
              {avatarError}
            </p>
          )}

          {editing && (
            <form
              onSubmit={handleSaveProfile}
              className="w-full max-w-full min-w-0 space-y-4 pt-5 border-t border-white/8"
            >
              {/* Photo Upload + Preset Avatars */}
              <div className="w-full max-w-full min-w-0 rounded-xl bg-zinc-900/60 border border-white/8 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <UserAvatar
                  name={name || profile.name}
                  avatarUrl={avatarUrl}
                  presetId={avatarPresetId}
                  sizeClass="w-16 h-16 shrink-0"
                  textClass="text-xl"
                  roundedClass="rounded-2xl"
                />

                <div className="flex-1 space-y-2.5 min-w-0 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-9 px-3.5 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>{t.account.uploadPhoto}</span>
                    </button>

                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl(undefined)}
                        className="h-9 px-3 rounded-lg bg-rose-500/12 hover:bg-rose-500/22 text-xs font-semibold text-rose-200 flex items-center gap-1 transition-colors"
                      >
                        <X className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.account.removePhoto}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-zinc-400">
                      {t.account.presetsLabel}
                    </span>
                    {AVATAR_PRESETS.map((preset) => {
                      const isSelected = !avatarUrl && avatarPresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setAvatarUrl(undefined);
                            setAvatarPresetId(preset.id);
                          }}
                          title={lang === 'ar' ? preset.labelAr : preset.labelEn}
                          className={`w-7 h-7 rounded-full shrink-0 ${preset.gradientClass} transition-transform ${
                            isSelected
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-zinc-900 scale-110'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 min-w-0 block">
                  <span className="text-xs text-zinc-400">{t.account.displayName}</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full max-w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500 box-border"
                  />
                </label>
                <label className="space-y-1 min-w-0 block">
                  <span className="text-xs text-zinc-400">{t.account.handle}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    className="w-full max-w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500 box-border"
                  />
                </label>
                <label className="space-y-1 min-w-0 block">
                  <span className="text-xs text-zinc-400">{t.account.cityLabel}</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full max-w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500 box-border"
                  />
                </label>
                <label className="space-y-1 min-w-0 block">
                  <span className="text-xs text-zinc-400">{t.account.contactLabel}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder={t.account.contactPlaceholder}
                    className="w-full max-w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500 box-border"
                  />
                </label>
              </div>

              <div className="w-full flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setAvatarError(null);
                  }}
                  className="h-10 px-4 rounded-xl bg-white/8 hover:bg-white/14 text-zinc-200 text-xs font-semibold"
                >
                  {t.publish.cancel}
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl gradient-cta text-white text-xs font-bold hover:brightness-110 transition"
                >
                  {t.account.saveProfile}
                </button>
              </div>
            </form>
          )}

          <div className="w-full min-w-0 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/8">
            <StatBox label={t.account.statsPublished} value={myReels.length} />
            <StatBox label={t.account.statsArticles} value={myArticles.length} />
            <StatBox label={t.account.statsVotes} value={votesCount} />
            <button
              type="button"
              onClick={onOpenSaved}
              className="w-full min-w-0 rounded-xl bg-zinc-900/70 hover:bg-zinc-800/80 px-3 sm:px-4 py-3 space-y-0.5 text-start transition-colors"
            >
              <p className="text-xl font-extrabold text-white tabular-nums">{savedCount}</p>
              <p className="text-xs text-amber-300 truncate">{t.account.statsSaved}</p>
            </button>
          </div>
        </section>
      )}

      {/* Published Reels */}
      <section className="w-full max-w-full min-w-0 space-y-4">
        <div className="w-full min-w-0 flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 min-w-0">
            <Film className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="truncate">{t.account.myReelsTitle}</span>
          </h2>
          <button
            type="button"
            onClick={onOpenPublish}
            className="text-xs font-bold text-amber-300 hover:text-amber-200 flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>{t.nav.publish}</span>
          </button>
        </div>

        {myReels.length === 0 ? (
          <div className="w-full max-w-full box-border rounded-2xl bg-zinc-900/50 border border-white/8 p-6 sm:p-8 text-center space-y-3">
            <p className="text-sm text-zinc-400">{t.account.noReelsYet}</p>
            <button
              type="button"
              onClick={onOpenPublish}
              className="h-10 px-5 rounded-xl gradient-cta text-white text-xs font-bold"
            >
              {t.account.publishFirst}
            </button>
          </div>
        ) : (
          <div className="w-full max-w-full min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {myReels.map((reel) => {
              const cover = getReelCoverUrl(reel);
              const isYt = isYouTubeUrl(reel.videoUrl);
              const title =
                (lang === 'ar' ? reel.dealTitleAr : reel.dealTitleEn) ||
                (lang === 'ar' ? reel.captionAr : reel.captionEn);
              const locLabel = formatLocationBreadcrumb(
                reel.countryId,
                reel.cityId,
                reel.neighborhoodId,
                lang
              );
              const clicks = reel.promo?.clicks ?? 0;

              return (
                <div
                  key={reel.id}
                  onClick={() => onOpenReel(reel.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenReel(reel.id);
                    }
                  }}
                  className="w-full max-w-full min-w-0 box-border overflow-hidden group rounded-2xl bg-[#111114] hover:bg-[#16161C] border border-white/10 hover:border-amber-400/40 p-3 flex items-stretch gap-3 cursor-pointer transition-all text-start"
                >
                  {/* Cover Thumbnail with Play Badge */}
                  <div className="relative w-20 sm:w-24 h-28 rounded-xl overflow-hidden bg-gradient-to-br from-rose-950/60 via-zinc-900 to-amber-950/50 border border-white/10 shrink-0">
                    {cover ? (
                      <img
                        src={cover}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-500">
                        <Film className="w-6 h-6" />
                      </div>
                    )}
                    <div
                      className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors flex items-center justify-center"
                      aria-hidden="true"
                    >
                      <span className="w-9 h-9 rounded-full bg-black/60 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="w-4 h-4 fill-white ms-0.5" />
                      </span>
                    </div>
                    {isYt && (
                      <span className="absolute bottom-1.5 start-1.5 px-1.5 py-0.5 rounded bg-rose-600/90 text-[9px] font-extrabold text-white tracking-wide">
                        YT
                      </span>
                    )}
                  </div>

                  {/* Metadata & Stats */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2 py-0.5">
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-bold text-white group-hover:text-amber-200 transition-colors line-clamp-2 leading-snug break-words">
                        {title}
                      </p>
                      <p className="inline-flex items-center gap-1 text-[11px] text-amber-300 max-w-full min-w-0">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{locLabel}</span>
                      </p>
                    </div>

                    <div className="space-y-2 pt-1.5 border-t border-white/8 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-400 tabular-nums min-w-0">
                        <span className="inline-flex items-center gap-1 shrink-0">
                          <Eye className="w-3 h-3 text-zinc-500 shrink-0" />
                          {reel.views}
                        </span>
                        <span aria-hidden="true" className="text-zinc-600">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 text-orange-300 font-semibold shrink-0">
                          <Flame className="w-3 h-3 text-orange-400 shrink-0" />
                          {clicks} {t.feed.clicks}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenReel(reel.id);
                          }}
                          className="h-8 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 flex items-center justify-center gap-1 text-[11px] font-semibold text-white transition-colors"
                          aria-label={t.saved.openReel}
                          title={t.saved.openReel}
                        >
                          <Play className="w-3 h-3 fill-white shrink-0" />
                          <span>{t.saved.openReel}</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditReel(reel.id);
                          }}
                          className="h-8 px-2.5 rounded-lg bg-amber-500/14 hover:bg-amber-500/24 border border-amber-400/25 flex items-center justify-center gap-1 text-[11px] font-semibold text-amber-200 transition-colors"
                          aria-label={t.account.edit}
                          title={t.account.edit}
                        >
                          <Edit3 className="w-3 h-3 shrink-0" />
                          <span>{t.account.edit}</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteReel(reel.id);
                          }}
                          className="ms-auto w-8 h-8 rounded-lg bg-rose-500/12 hover:bg-rose-500/24 flex items-center justify-center text-rose-300 shrink-0 transition-colors"
                          aria-label={t.account.delete}
                          title={t.account.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Custom SEO Articles */}
      <section className="w-full max-w-full min-w-0 space-y-4">
        <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="truncate">{t.account.myArticlesTitle}</span>
        </h2>

        {myArticles.length === 0 ? (
          <p className="text-sm text-zinc-500">{t.account.noArticlesYet}</p>
        ) : (
          <div className="w-full max-w-full space-y-2.5">
            {myArticles.map((art) => (
              <div
                key={art.id}
                className="w-full max-w-full min-w-0 box-border rounded-2xl bg-[#111114] border border-white/8 p-4 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onOpenArticle(art.id)}
                  className="text-start min-w-0 flex-1"
                >
                  <p className="text-sm font-bold text-white truncate hover:text-amber-200 transition-colors">
                    {lang === 'ar' ? art.titleAr : art.titleEn}
                  </p>
                  <p className="text-xs text-zinc-500 tabular-nums mt-0.5">{art.publishedAt}</p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteArticle(art.id)}
                  className="w-9 h-9 rounded-lg bg-rose-500/12 hover:bg-rose-500/24 flex items-center justify-center text-rose-300 shrink-0"
                  aria-label={t.account.delete}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="w-full max-w-full pt-4 border-t border-white/8 flex justify-start">
        <button
          type="button"
          onClick={onResetDemo}
          className="h-10 px-4 rounded-xl bg-white/6 hover:bg-white/12 text-xs font-semibold text-zinc-300 flex items-center gap-2 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>{t.account.resetDemo}</span>
        </button>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="w-full min-w-0 rounded-xl bg-zinc-900/70 px-3 sm:px-4 py-3 space-y-0.5">
      <p className="text-xl font-extrabold text-white tabular-nums">{value}</p>
      <p className="text-xs text-zinc-400 truncate">{label}</p>
    </div>
  );
}
