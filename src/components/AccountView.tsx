import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Camera,
  Edit3,
  Film,
  LayoutGrid,
  LogIn,
  LogOut,
  MoreVertical,
  Play,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { getText } from '../data/translations';
import { Language, Reel, SeoArticle, UserProfile } from '../types';
import { AVATAR_PRESETS, compressAvatarToDataUrl } from '../utils/avatar';
import { getReelCoverUrl } from '../utils/video';
import { GoogleSignInButton } from './GoogleSignInButton';
import { InstallAppButton } from './InstallAppButton';
import { ReelCoverImage } from './ReelCoverImage';
import { UserAvatar } from './UserAvatar';

interface AccountViewProps {
  profile: UserProfile;
  reels: Reel[];
  articles: SeoArticle[];
  savedReelIds?: string[];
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
  savedReelIds = [],
  savedCount,
  votesCount,
  lang,
  onUpdateProfile,
  onGoogleAuthSuccess,
  onOpenAuth,
  onSignOut,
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
  const [contentTab, setContentTab] = useState<'videos' | 'articles' | 'saved'>('videos');
  const [openMenuReelId, setOpenMenuReelId] = useState<string | null>(null);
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

  useEffect(() => {
    setEditing(false);
    setOpenMenuReelId(null);
    setAvatarError(null);
  }, [profile.uid]);

  useEffect(() => {
    if (!openMenuReelId) return;
    const handleOutside = () => setOpenMenuReelId(null);
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuReelId(null);
    };
    window.addEventListener('click', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('click', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuReelId]);

  const myReels =
    profile.isAuthenticated && profile.uid
      ? reels.filter((r) => r.ownerUid === profile.uid)
      : [];
  const myArticles =
    profile.isAuthenticated && profile.uid
      ? articles.filter((a) => a.ownerUid === profile.uid)
      : [];
  const savedReels = reels.filter((r) => savedReelIds.includes(r.id));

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
        <section className="w-full max-w-full min-w-0 box-border overflow-hidden rounded-2xl bg-[#111114] border border-white/8 p-4 sm:p-5 space-y-4">
          <div className="w-full min-w-0 flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0 flex items-center gap-3.5">
              <div className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-2xl overflow-hidden group">
                <UserAvatar
                  name={profile.name}
                  avatarUrl={profile.avatarUrl}
                  presetId={profile.avatarPresetId}
                  sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                  textClass="text-lg sm:text-xl"
                  roundedClass="rounded-2xl"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={t.account.uploadPhoto}
                  aria-label={t.account.uploadPhoto}
                  className="absolute bottom-0 right-0 w-5 h-5 sm:w-6 sm:h-6 rounded-tl-lg bg-zinc-900/95 border-t border-l border-white/25 hover:border-amber-400 text-amber-300 flex items-center justify-center shadow transition-colors"
                >
                  <Camera className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="text-base sm:text-xl font-extrabold text-white truncate">
                    {profile.name}
                  </h1>
                  {profile.role === 'admin' && (
                    <ShieldCheck
                      className="w-4 h-4 text-amber-300 shrink-0"
                      aria-label={t.auth.adminBadge}
                    />
                  )}
                </div>
                <p
                  className={`text-xs text-zinc-400 truncate max-w-full ${
                    lang === 'ar' ? 'text-right' : 'text-left'
                  }`}
                  dir="ltr"
                >
                  {profile.handle}
                </p>
                {(profile.contact || profile.city) && (
                  <p className="text-[11px] text-zinc-500 truncate max-w-full leading-snug">
                    {profile.city}
                    {profile.city && profile.contact ? ' · ' : ''}
                    {profile.contact && (
                      <span dir="ltr" className="break-all">
                        {profile.contact}
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              title={t.account.signOutBtn}
              aria-label={t.account.signOutBtn}
              className="h-9 w-9 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 flex items-center justify-center shrink-0 transition-colors"
            >
              <LogOut className="w-4 h-4 rtl:-scale-x-100" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className="w-full sm:w-auto h-9 px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 shrink-0" />
            <span>{t.account.editProfile}</span>
          </button>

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

          <div className="w-full min-w-0 grid grid-cols-4 gap-2 pt-3 border-t border-white/8">
            <StatBox label={t.account.statsPublished} value={myReels.length} />
            <StatBox label={t.account.statsArticles} value={myArticles.length} />
            <StatBox label={t.account.statsVotes} value={votesCount} />
            <button
              type="button"
              onClick={() => setContentTab('saved')}
              className="w-full min-w-0 rounded-xl bg-zinc-900/70 hover:bg-zinc-800/80 px-1.5 sm:px-3 py-2 text-center transition-colors"
            >
              <p className="text-base sm:text-lg font-extrabold text-white tabular-nums leading-tight">
                {savedCount}
              </p>
              <p className="text-[10px] sm:text-xs text-amber-300 truncate mt-0.5">
                {t.account.statsSaved}
              </p>
            </button>
          </div>
        </section>
      )}

      {/* TikTok-style Content Tabs */}
      <section className="w-full max-w-full min-w-0 space-y-3">
        <div
          role="tablist"
          aria-label={t.account.title}
          className="w-full max-w-full grid grid-cols-3 border-b border-white/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={contentTab === 'videos'}
            onClick={() => {
              setContentTab('videos');
              setOpenMenuReelId(null);
            }}
            className={`relative h-11 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold transition-colors ${
              contentTab === 'videos' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.account.tabVideos}</span>
            {contentTab === 'videos' && (
              <span className="absolute bottom-0 inset-x-4 h-0.5 rounded-full bg-white" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={contentTab === 'articles'}
            onClick={() => {
              setContentTab('articles');
              setOpenMenuReelId(null);
            }}
            className={`relative h-11 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold transition-colors ${
              contentTab === 'articles' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.account.tabArticles}</span>
            {contentTab === 'articles' && (
              <span className="absolute bottom-0 inset-x-4 h-0.5 rounded-full bg-white" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={contentTab === 'saved'}
            onClick={() => {
              setContentTab('saved');
              setOpenMenuReelId(null);
            }}
            className={`relative h-11 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold transition-colors ${
              contentTab === 'saved' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Bookmark className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.account.tabSaved}</span>
            {contentTab === 'saved' && (
              <span className="absolute bottom-0 inset-x-4 h-0.5 rounded-full bg-white" />
            )}
          </button>
        </div>

        {/* Videos Tab — 3-Column TikTok Vertical Grid */}
        {contentTab === 'videos' && (
          myReels.length === 0 ? (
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
            <div className="w-full max-w-full min-w-0 grid grid-cols-3 gap-1">
              {myReels.map((reel) => {
                const cover = getReelCoverUrl(reel);
                const isMenuOpen = openMenuReelId === reel.id;
                const altText =
                  (lang === 'ar' ? reel.dealTitleAr : reel.dealTitleEn) ||
                  (lang === 'ar' ? reel.captionAr : reel.captionEn);

                return (
                  <div
                    key={reel.id}
                    className={`relative aspect-[3/4] w-full min-w-0 ${
                      isMenuOpen ? 'z-30' : 'z-0'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenReel(reel.id)}
                      aria-label={altText}
                      className="relative w-full h-full rounded-md overflow-hidden bg-zinc-900 block group cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/60"
                    >
                      <ReelCoverImage
                        src={cover}
                        alt={altText}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        fallbackElement={
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-rose-950/60 via-zinc-900 to-amber-950/50 text-zinc-500">
                            <Film className="w-6 h-6" />
                          </div>
                        }
                      />

                      <div
                        className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none"
                        aria-hidden="true"
                      />

                      <span className="absolute bottom-1.5 start-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-white drop-shadow tabular-nums">
                        <Play className="w-3 h-3 fill-white shrink-0" />
                        <span>{formatCompactViews(reel.views)}</span>
                      </span>
                    </button>

                    {/* Compact 3-dot Menu Trigger */}
                    <button
                      type="button"
                      aria-label={t.account.moreOptions}
                      aria-expanded={isMenuOpen}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuReelId((prev) => (prev === reel.id ? null : reel.id));
                      }}
                      className="absolute top-1.5 end-1.5 w-7 h-7 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-sm text-white flex items-center justify-center transition-colors"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>

                    {isMenuOpen && (
                      <div
                        role="menu"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-9 end-1.5 min-w-[116px] rounded-xl bg-[#18181D]/98 border border-white/15 shadow-2xl overflow-hidden py-1 z-40"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuReelId(null);
                            onEditReel(reel.id);
                          }}
                          className="w-full px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-2 text-start transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span>{t.account.edit}</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuReelId(null);
                            onDeleteReel(reel.id);
                          }}
                          className="w-full px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 flex items-center gap-2 text-start transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.account.delete}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* Articles Tab */}
        {contentTab === 'articles' && (
          myArticles.length === 0 ? (
            <div className="w-full max-w-full box-border rounded-2xl bg-zinc-900/50 border border-white/8 p-6 text-center">
              <p className="text-sm text-zinc-400">{t.account.noArticlesYet}</p>
            </div>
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
          )
        )}

        {/* Saved Tab — 3-Column TikTok Vertical Grid */}
        {contentTab === 'saved' && (
          savedReels.length === 0 ? (
            <div className="w-full max-w-full box-border rounded-2xl bg-zinc-900/50 border border-white/8 p-6 text-center">
              <p className="text-sm text-zinc-400">{t.saved.emptySavedTitle}</p>
            </div>
          ) : (
            <div className="w-full max-w-full min-w-0 grid grid-cols-3 gap-1">
              {savedReels.map((reel) => {
                const cover = getReelCoverUrl(reel);
                const altText =
                  (lang === 'ar' ? reel.dealTitleAr : reel.dealTitleEn) ||
                  (lang === 'ar' ? reel.captionAr : reel.captionEn);

                return (
                  <button
                    key={reel.id}
                    type="button"
                    onClick={() => onOpenReel(reel.id)}
                    aria-label={altText}
                    className="relative aspect-[3/4] w-full min-w-0 rounded-md overflow-hidden bg-zinc-900 block group cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/60"
                  >
                    <ReelCoverImage
                      src={cover}
                      alt={altText}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      fallbackElement={
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-rose-950/60 via-zinc-900 to-amber-950/50 text-zinc-500">
                          <Film className="w-6 h-6" />
                        </div>
                      }
                    />

                    <div
                      className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none"
                      aria-hidden="true"
                    />

                    <span className="absolute bottom-1.5 start-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-white drop-shadow tabular-nums">
                      <Play className="w-3 h-3 fill-white shrink-0" />
                      <span>{formatCompactViews(reel.views)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )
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
    <div className="w-full min-w-0 rounded-xl bg-zinc-900/70 px-1.5 sm:px-3 py-2 text-center">
      <p className="text-base sm:text-lg font-extrabold text-white tabular-nums leading-tight">
        {value}
      </p>
      <p className="text-[10px] sm:text-xs text-zinc-400 truncate mt-0.5">{label}</p>
    </div>
  );
}

function formatCompactViews(views: number): string {
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(views);
}
