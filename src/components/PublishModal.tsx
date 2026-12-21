import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ImagePlus, Loader2, Plus, ShieldCheck, Store, Trash2, X } from 'lucide-react';
import { COUNTRIES } from '../data/locations';
import { getText } from '../data/translations';
import { isLocalCoverRef } from '../services/localCoverStore';
import { getStorageErrorMessage, uploadReelCoverImage } from '../services/storageService';
import { DealCurrency, Language, Reel, UserProfile } from '../types';
import { compressBannerImageToDataUrl, getInitials } from '../utils/avatar';
import { extractYouTubeId, getYouTubeThumbnailUrl } from '../utils/video';
import { ReelCoverImage } from './ReelCoverImage';

interface PublishModalProps {
  open: boolean;
  lang: Language;
  profile: UserProfile;
  editingReel?: Reel | null;
  onClose: () => void;
  onPublish: (reel: Reel) => void;
  onUpdate?: (reel: Reel) => void;
}

export function PublishModal({
  open,
  lang,
  profile,
  editingReel = null,
  onClose,
  onPublish,
  onUpdate,
}: PublishModalProps) {
  const t = getText(lang);
  const coverFileRef = useRef<HTMLInputElement>(null);
  const bannerFileRef = useRef<HTMLInputElement>(null);

  const [videoUrl, setVideoUrl] = useState('');
  const [captionAr, setCaptionAr] = useState('');
  const [countryId, setCountryId] = useState('ma');
  const [cityId, setCityId] = useState('agadir');
  const [neighborhoodId, setNeighborhoodId] = useState('taddart');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Optional device-only Cover Image upload (compressed & uploaded to Firebase Storage)
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverObjectUrl, setCoverObjectUrl] = useState<string | null>(null);
  const [removedExistingCover, setRemovedExistingCover] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Optional Store & Deal Banner state
  const [enableBanner, setEnableBanner] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [dealTitle, setDealTitle] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [currency, setCurrency] = useState<DealCurrency>('MAD');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [bannerImageError, setBannerImageError] = useState<string | null>(null);
  const [promoUrl, setPromoUrl] = useState('');

  // Optional Poll state
  const [enablePoll, setEnablePoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState<string>(t.deal.defaultPollQuestion);
  const [pollOptions, setPollOptions] = useState<string[]>([...t.deal.defaultPollOptions]);

  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(editingReel);

  // Hydrate or reset form whenever modal opens or target editingReel changes
  useEffect(() => {
    if (!open) return;
    setError(null);
    setBannerImageError(null);
    setCoverError(null);
    setUploadingCover(false);
    setCoverFile(null);
    setCoverObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setRemovedExistingCover(false);
    setShowAdvanced(false);

    if (editingReel) {
      setVideoUrl(editingReel.videoUrl);
      setCaptionAr(editingReel.captionAr || editingReel.captionEn);
      setCountryId(editingReel.countryId);
      setCityId(editingReel.cityId);
      setNeighborhoodId(editingReel.neighborhoodId);

      setEnableBanner(editingReel.hasBanner !== false);
      setStoreName(
        (lang === 'ar' ? editingReel.storeNameAr : editingReel.storeNameEn) ||
          editingReel.storeNameAr ||
          editingReel.storeNameEn ||
          ''
      );
      setDealTitle(
        (lang === 'ar' ? editingReel.dealTitleAr : editingReel.dealTitleEn) ||
          editingReel.dealTitleAr ||
          editingReel.dealTitleEn ||
          ''
      );
      setPriceInput(
        editingReel.price !== undefined ? String(editingReel.price) : ''
      );
      setCurrency(editingReel.currency ?? 'MAD');
      setBannerImageUrl(editingReel.bannerImageUrl ?? '');
      setPromoUrl(editingReel.promo?.url ?? '');

      if (editingReel.poll) {
        setEnablePoll(true);
        setPollQuestion(
          lang === 'ar' ? editingReel.poll.questionAr : editingReel.poll.questionEn
        );
        setPollOptions(
          editingReel.poll.options.map((opt) =>
            lang === 'ar' ? opt.labelAr : opt.labelEn
          )
        );
      } else {
        setEnablePoll(false);
        setPollQuestion(t.deal.defaultPollQuestion);
        setPollOptions([...t.deal.defaultPollOptions]);
      }
    } else {
      setVideoUrl('');
      setCaptionAr('');
      setCountryId('ma');
      setCityId('agadir');
      setNeighborhoodId('taddart');
      setEnableBanner(false);
      setStoreName('');
      setDealTitle('');
      setPriceInput('');
      setCurrency('MAD');
      setBannerImageUrl('');
      setPromoUrl('');
      setEnablePoll(false);
      setPollQuestion(t.deal.defaultPollQuestion);
      setPollOptions([...t.deal.defaultPollOptions]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingReel?.id]);

  // Revoke any temporary object URL on unmount or change to avoid memory leaks
  useEffect(() => {
    return () => {
      if (coverObjectUrl) URL.revokeObjectURL(coverObjectUrl);
    };
  }, [coverObjectUrl]);

  // Keep untouched default poll labels aligned with active language when creating
  useEffect(() => {
    if (isEditing) return;
    const ar = getText('ar').deal;
    const en = getText('en').deal;
    if (
      pollQuestion === ar.defaultPollQuestion ||
      pollQuestion === en.defaultPollQuestion
    ) {
      setPollQuestion(t.deal.defaultPollQuestion);
    }
    const isDefaultOpts =
      pollOptions.length === 3 &&
      (pollOptions.every((o, i) => o === ar.defaultPollOptions[i]) ||
        pollOptions.every((o, i) => o === en.defaultPollOptions[i]));
    if (isDefaultOpts) {
      setPollOptions([...t.deal.defaultPollOptions]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, isEditing]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const detectedYouTubeId = useMemo(() => extractYouTubeId(videoUrl), [videoUrl]);
  const autoThumbnailUrl = detectedYouTubeId
    ? getYouTubeThumbnailUrl(detectedYouTubeId)
    : undefined;

  const selectedCountry = useMemo(
    () => COUNTRIES.find((c) => c.id === countryId) ?? COUNTRIES[0],
    [countryId]
  );

  const selectedCity = useMemo(
    () =>
      selectedCountry.cities.find((c) => c.id === cityId) ??
      selectedCountry.cities[0],
    [selectedCountry, cityId]
  );

  if (!open) return null;

  const handleCountryChange = (nextCountryId: string) => {
    setCountryId(nextCountryId);
    const nextCountry = COUNTRIES.find((c) => c.id === nextCountryId);
    const nextCity = nextCountry?.cities[0];
    setCityId(nextCity?.id ?? '');
    setNeighborhoodId(nextCity?.neighborhoods[0]?.id ?? '');
  };

  const handleCityChange = (nextCityId: string) => {
    setCityId(nextCityId);
    const nextCity = selectedCountry.cities.find((c) => c.id === nextCityId);
    setNeighborhoodId(nextCity?.neighborhoods[0]?.id ?? '');
  };

  const handleBannerImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBannerImageError(t.publish.bannerImageError);
      return;
    }

    try {
      const dataUrl = await compressBannerImageToDataUrl(file);
      setBannerImageUrl(dataUrl);
      setBannerImageError(null);
    } catch {
      setBannerImageError(t.publish.bannerImageError);
    }
  };

  const handleCoverFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCoverError(t.publish.coverInvalidError);
      return;
    }

    setCoverError(null);
    setCoverFile(file);
    setRemovedExistingCover(false);
    setCoverObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleRemoveCover = () => {
    setCoverFile(null);
    setCoverError(null);
    setRemovedExistingCover(true);
    setCoverObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (uploadingCover) return;

    const cleanUrl = videoUrl.trim();
    if (!/^https?:\/\/.+/i.test(cleanUrl)) {
      setError(t.publish.errorUrl);
      return;
    }

    const cleanCapAr = captionAr.trim();
    if (!cleanCapAr) {
      setError(t.publish.errorCaption);
      return;
    }

    if (!countryId || !cityId || !neighborhoodId) {
      setError(t.publish.errorLocation);
      return;
    }

    const cleanPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
    const hasValidPoll =
      enablePoll && pollQuestion.trim().length > 0 && cleanPollOptions.length >= 2;

    const parsedPrice = Number(priceInput.trim());
    const validPrice =
      priceInput.trim() !== '' && Number.isFinite(parsedPrice) && parsedPrice >= 0
        ? Math.round(parsedPrice)
        : undefined;

    const cleanStoreName = storeName.trim() || undefined;
    const cleanDealTitle = dealTitle.trim() || cleanCapAr.slice(0, 60);
    const cleanPromoUrl = /^https?:\/\/.+/i.test(promoUrl.trim())
      ? promoUrl.trim()
      : '';

    const cleanBannerImg = bannerImageUrl.trim();
    const validBannerImage =
      cleanBannerImg.startsWith('data:image/') || /^https?:\/\/.+/i.test(cleanBannerImg)
        ? cleanBannerImg
        : undefined;

    const ytId = extractYouTubeId(cleanUrl);
    const autoYtPoster = ytId ? getYouTubeThumbnailUrl(ytId) : undefined;
    let resolvedPosterUrl: string | undefined = removedExistingCover
      ? autoYtPoster
      : editingReel?.posterUrl || autoYtPoster;

    if (coverFile) {
      setUploadingCover(true);
      setCoverError(null);
      setError(null);
      try {
        const downloadUrl = await uploadReelCoverImage(coverFile, profile.uid);
        if (!downloadUrl || (!/^https:\/\//i.test(downloadUrl) && !isLocalCoverRef(downloadUrl))) {
          throw new Error('invalid_download_url');
        }
        resolvedPosterUrl = downloadUrl;
      } catch (err) {
        const message = getStorageErrorMessage(err, lang);
        const fullError =
          lang === 'ar'
            ? `${message} تم إيقاف النشر حتى تكتمل عملية رفع الغلاف أو تقوم بإزالته.`
            : `${message} Publishing stopped until the cover finishes uploading or you remove it.`;
        setCoverError(fullError);
        setError(fullError);
        return;
      } finally {
        setUploadingCover(false);
      }
    }

    const existingPoll = editingReel?.poll;
    const builtPoll = hasValidPoll
      ? {
          id: existingPoll?.id ?? `poll-user-${Date.now()}`,
          questionAr:
            pollQuestion.trim() === t.deal.defaultPollQuestion
              ? 'ما رأيك في ثمن هذه الهميزة؟'
              : pollQuestion.trim(),
          questionEn:
            pollQuestion.trim() === t.deal.defaultPollQuestion
              ? 'What do you think of this price?'
              : pollQuestion.trim(),
          options: cleanPollOptions.map((label, idx) => ({
            id: existingPoll?.options[idx]?.id ?? `opt-${idx + 1}`,
            labelAr:
              idx === 0 && label === t.deal.defaultPollOptions[0]
                ? 'هميزة لقطة 🔥'
                : idx === 1 && label === t.deal.defaultPollOptions[1]
                ? 'ثمن مناسب 👍'
                : idx === 2 && label === t.deal.defaultPollOptions[2]
                ? 'غالي شوية 💸'
                : label,
            labelEn:
              idx === 0 && label === t.deal.defaultPollOptions[0]
                ? 'Hot Deal 🔥'
                : idx === 1 && label === t.deal.defaultPollOptions[1]
                ? 'Fair Price 👍'
                : idx === 2 && label === t.deal.defaultPollOptions[2]
                ? 'A bit pricey 💸'
                : label,
            votes: existingPoll?.options[idx]?.votes ?? 0,
          })),
        }
      : undefined;

    const builtPromo = enableBanner
      ? {
          id: editingReel?.promo?.id ?? `promo-user-${Date.now()}`,
          titleAr: cleanDealTitle,
          titleEn: cleanDealTitle,
          subtitleAr: editingReel?.promo?.subtitleAr ?? '',
          subtitleEn: editingReel?.promo?.subtitleEn ?? '',
          ctaAr: t.deal.directOrderBtn,
          ctaEn: t.deal.directOrderBtn,
          url: cleanPromoUrl,
          clicks: editingReel?.promo?.clicks ?? 0,
        }
      : editingReel?.promo
      ? { ...editingReel.promo, url: cleanPromoUrl }
      : undefined;

    if (editingReel && onUpdate) {
      const updatedReel: Reel = {
        ...editingReel,
        videoUrl: cleanUrl,
        posterUrl: resolvedPosterUrl,
        captionAr: cleanCapAr,
        captionEn: cleanCapAr,
        countryId,
        cityId,
        neighborhoodId,
        hasBanner: enableBanner,
        bannerImageUrl: enableBanner ? validBannerImage : undefined,
        storeNameAr: cleanStoreName,
        storeNameEn: cleanStoreName,
        dealTitleAr: cleanDealTitle,
        dealTitleEn: cleanDealTitle,
        price: validPrice,
        currency: validPrice !== undefined ? currency : undefined,
        poll: builtPoll,
        promo: builtPromo,
      };
      onUpdate(updatedReel);
      onClose();
      return;
    }

    const newReel: Reel = {
      id: `reel-user-${Date.now()}`,
      videoUrl: cleanUrl,
      posterUrl: resolvedPosterUrl,
      captionAr: cleanCapAr,
      captionEn: cleanCapAr,
      creatorName: profile.name,
      creatorHandle: profile.handle,
      creatorInitials: getInitials(profile.name),
      creatorAvatarUrl: profile.avatarUrl,
      creatorAvatarPresetId: profile.avatarPresetId,
      creatorVerified: true,
      creatorRating: 5.0,
      creatorDealsCount: 1,
      hasBanner: enableBanner,
      bannerImageUrl: enableBanner ? validBannerImage : undefined,
      storeNameAr: cleanStoreName,
      storeNameEn: cleanStoreName,
      dealTitleAr: cleanDealTitle,
      dealTitleEn: cleanDealTitle,
      countryId,
      cityId,
      neighborhoodId,
      price: enableBanner ? validPrice : undefined,
      currency: enableBanner && validPrice !== undefined ? currency : undefined,
      likes: 1,
      views: 1,
      createdAt: new Date().toISOString(),
      poll: builtPoll,
      promo: builtPromo,
      comments: [],
      isUserCreated: true,
    };

    onPublish(newReel);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? t.publish.editTitle : t.publish.title}
        className="w-full md:max-w-xl max-h-[92vh] bg-[#121216] border border-white/12 rounded-t-3xl md:rounded-2xl overflow-hidden flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base md:text-lg font-bold text-white">
              {isEditing ? t.publish.editTitle : t.publish.title}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isEditing ? t.publish.editSubtitle : t.publish.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.publish.cancel}
            className="w-9 h-9 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-zinc-300 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
          {error && (
            <p className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-xl px-3.5 py-2.5 whitespace-pre-line break-all leading-relaxed">
              {error}
            </p>
          )}

          {/* Video URL (YouTube / Shorts / MP4) */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-200 block">
              {t.publish.videoUrlLabel}
            </label>
            <input
              type="url"
              dir="ltr"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder={t.publish.videoUrlPlaceholder}
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
            />

            {detectedYouTubeId && autoThumbnailUrl && !coverObjectUrl && (
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-rose-500/[0.08] border border-rose-400/25">
                <img
                  src={autoThumbnailUrl}
                  alt={t.publish.youtubeBadge}
                  referrerPolicy="no-referrer"
                  className="w-20 h-12 rounded-lg object-cover border border-white/15 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <span className="text-[11px] font-bold text-rose-300 block">
                    {t.publish.youtubeBadge}
                  </span>
                  <p className="text-xs text-zinc-200 leading-snug">
                    {t.publish.youtubeDetected}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Optional Device-Only Cover Image Upload (Firebase Storage) */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-zinc-200 block">
              {t.publish.coverUploadLabel}
            </span>
            <input
              ref={coverFileRef}
              type="file"
              accept="image/*"
              onChange={handleCoverFileChange}
              className="hidden"
            />
            {(() => {
              const existingCover =
                !removedExistingCover &&
                editingReel?.posterUrl &&
                editingReel.posterUrl !== autoThumbnailUrl
                  ? editingReel.posterUrl
                  : null;
              const previewSrc = coverObjectUrl || existingCover || autoThumbnailUrl || null;
              const hasCustomCover = Boolean(coverObjectUrl || existingCover);

              return (
                <div className="rounded-xl bg-zinc-900/70 border border-white/10 p-3 flex items-center gap-3">
                  <div className="w-12 h-16 rounded-lg overflow-hidden bg-zinc-950 border border-white/10 flex items-center justify-center shrink-0">
                    {previewSrc ? (
                      <ReelCoverImage
                        src={previewSrc}
                        fallbackSrc={autoThumbnailUrl}
                        alt={t.publish.coverUploadLabel}
                        className="w-full h-full object-cover"
                        fallbackElement={<ImagePlus className="w-5 h-5 text-zinc-500" />}
                      />
                    ) : (
                      <ImagePlus className="w-5 h-5 text-zinc-500" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={uploadingCover}
                        onClick={() => coverFileRef.current?.click()}
                        className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                      >
                        <ImagePlus className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>
                          {hasCustomCover ? t.publish.coverChangeBtn : t.publish.coverUploadBtn}
                        </span>
                      </button>

                      {hasCustomCover && (
                        <button
                          type="button"
                          disabled={uploadingCover}
                          onClick={handleRemoveCover}
                          className="h-8 px-2.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/22 text-xs font-semibold text-rose-200 inline-flex items-center gap-1 transition-colors disabled:opacity-60"
                        >
                          <X className="w-3 h-3 shrink-0" />
                          <span>{t.publish.coverRemoveBtn}</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-snug">
                      {t.publish.coverUploadHint}
                    </p>
                  </div>
                </div>
              );
            })()}

            {coverError && (
              <p
                role="alert"
                className="text-[11px] text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-lg px-3 py-2 whitespace-pre-line break-all leading-relaxed"
              >
                {coverError}
              </p>
            )}
          </div>

          {/* Single Simple Caption */}
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-zinc-200">{t.publish.captionLabel}</span>
            <textarea
              rows={2}
              value={captionAr}
              onChange={(e) => setCaptionAr(e.target.value)}
              placeholder={t.publish.captionPlaceholder}
              className="w-full p-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
            />
          </label>

          {/* 3-Level Location Selector */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-zinc-200 block">
              {t.publish.locationLabel}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={countryId}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-xs sm:text-sm text-white focus:outline-none focus:border-rose-500"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.flag} {lang === 'ar' ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>

              <select
                value={cityId}
                onChange={(e) => handleCityChange(e.target.value)}
                className="h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-xs sm:text-sm text-white focus:outline-none focus:border-rose-500"
              >
                {selectedCountry.cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ar' ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>

              <select
                value={neighborhoodId}
                onChange={(e) => setNeighborhoodId(e.target.value)}
                className="h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-xs sm:text-sm text-white focus:outline-none focus:border-rose-500"
              >
                {selectedCity.neighborhoods.map((n) => (
                  <option key={n.id} value={n.id}>
                    {lang === 'ar' ? n.nameAr : n.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Collapsible Additional Options (Closed by Default) */}
          <div className="rounded-xl bg-white/[0.03] border border-white/10 overflow-hidden">
            <button
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-start hover:bg-white/[0.04] transition-colors"
            >
              <div className="min-w-0">
                <span className="text-xs font-bold text-zinc-100 block">
                  {t.publish.advancedToggle}
                </span>
                <span className="text-[11px] text-zinc-400 block truncate mt-0.5">
                  {t.publish.advancedHint}
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
                  showAdvanced ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showAdvanced && (
              <div className="px-3.5 pb-3.5 pt-2 border-t border-white/8 space-y-3.5">
                {/* Optional Store & Deal Banner Toggle + Dedicated Banner Image */}
                <div className="rounded-xl bg-emerald-500/[0.06] border border-emerald-400/25 p-3.5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-bold text-white">{t.publish.bannerToggle}</p>
                <p className="text-[11px] text-zinc-400">{t.publish.bannerToggleHint}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enableBanner}
                onClick={() => setEnableBanner((prev) => !prev)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                  enableBanner ? 'bg-emerald-500' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    enableBanner
                      ? lang === 'ar'
                        ? '-translate-x-5'
                        : 'translate-x-5'
                      : 'translate-x-0'
                  } ms-0.5`}
                />
              </button>
            </div>

            {enableBanner && (
              <div className="space-y-3 pt-2 border-t border-white/8">
                {/* Dedicated Product / Banner Image (separate from video cover thumbnail) */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-zinc-200 block">
                    {t.publish.bannerImageLabel}
                  </span>
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-zinc-900 border border-white/12 flex items-center justify-center shrink-0">
                      {bannerImageUrl.trim() ? (
                        <img
                          src={bannerImageUrl.trim()}
                          alt={storeName || t.publish.bannerImageLabel}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : profile.avatarUrl ? (
                        <img
                          src={profile.avatarUrl}
                          alt={profile.name}
                          className="w-full h-full object-cover opacity-80"
                        />
                      ) : (
                        <Store className="w-5 h-5 text-amber-300" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={bannerFileRef}
                          type="file"
                          accept="image/*"
                          onChange={handleBannerImageUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => bannerFileRef.current?.click()}
                          className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-amber-300" />
                          <span>{t.publish.bannerImageUpload}</span>
                        </button>
                        {bannerImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setBannerImageUrl('');
                              setBannerImageError(null);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/22 text-[11px] font-semibold text-rose-200 inline-flex items-center gap-1"
                          >
                            <X className="w-3 h-3" />
                            <span>{t.publish.bannerImageRemove}</span>
                          </button>
                        )}
                      </div>

                      <input
                        type="url"
                        dir="ltr"
                        value={bannerImageUrl.startsWith('data:') ? '' : bannerImageUrl}
                        onChange={(e) => {
                          setBannerImageUrl(e.target.value);
                          setBannerImageError(null);
                        }}
                        placeholder={t.publish.bannerImagePlaceholder}
                        className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>
                  {bannerImageError && (
                    <p className="text-[11px] text-rose-300">{bannerImageError}</p>
                  )}
                  <p className="text-[11px] text-zinc-400">{t.publish.bannerImageHint}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-zinc-200">
                      {t.publish.storeNameLabel}
                    </span>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder={t.publish.storeNamePlaceholder}
                      className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-zinc-200">
                      {t.publish.dealTitleLabel}
                    </span>
                    <input
                      type="text"
                      value={dealTitle}
                      onChange={(e) => setDealTitle(e.target.value)}
                      placeholder={t.publish.dealTitlePlaceholder}
                      className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="sm:col-span-2 space-y-1 block">
                    <span className="text-xs font-semibold text-zinc-200">
                      {t.publish.priceLabel}
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      dir="ltr"
                      value={priceInput}
                      onChange={(e) => setPriceInput(e.target.value)}
                      placeholder={t.publish.pricePlaceholder}
                      className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400 tabular-nums"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-zinc-200">
                      {t.publish.currencyLabel}
                    </span>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as DealCurrency)}
                      className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-xs sm:text-sm text-white focus:outline-none focus:border-emerald-400"
                    >
                      <option value="MAD">MAD · {t.escrow.currencyNames.MAD}</option>
                      <option value="SAR">SAR · {t.escrow.currencyNames.SAR}</option>
                      <option value="AED">AED · {t.escrow.currencyNames.AED}</option>
                      <option value="EGP">EGP · {t.escrow.currencyNames.EGP}</option>
                      <option value="USD">USD</option>
                    </select>
                  </label>
                </div>

                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-zinc-200">
                    {t.publish.promoUrl}
                  </span>
                  <input
                    type="url"
                    dir="ltr"
                    value={promoUrl}
                    onChange={(e) => setPromoUrl(e.target.value)}
                    placeholder={t.publish.promoUrlPlaceholder}
                    className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
                  />
                </label>

                <p className="flex items-center gap-1.5 text-[11px] text-emerald-200/90">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>{t.publish.escrowHint}</span>
                </p>
              </div>
            )}
          </div>

          {/* Interactive Poll Toggle */}
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5 space-y-3">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-xs font-semibold text-white">{t.publish.pollToggle}</span>
              <input
                type="checkbox"
                checked={enablePoll}
                onChange={(e) => setEnablePoll(e.target.checked)}
                className="w-4 h-4 accent-rose-500"
              />
            </label>

            {enablePoll && (
              <div className="space-y-2 pt-1">
                <input
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder={t.publish.pollQuestionPlaceholder}
                  className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
                />
                {pollOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const copy = [...pollOptions];
                        copy[idx] = e.target.value;
                        setPollOptions(copy);
                      }}
                      placeholder={`${t.publish.pollOption} ${idx + 1}`}
                      className="flex-1 h-9 px-3 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions(pollOptions.filter((_, i) => i !== idx))}
                        className="w-9 h-9 rounded-lg bg-white/6 hover:bg-white/12 flex items-center justify-center text-zinc-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {pollOptions.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setPollOptions([...pollOptions, ''])}
                    className="text-xs font-semibold text-amber-300 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.publish.addOption}</span>
                  </button>
                )}
              </div>
            )}
          </div>
              </div>
            )}
          </div>

          <div className="pt-2 pb-4 md:pb-0 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={uploadingCover}
              onClick={onClose}
              className="h-11 px-4 rounded-xl bg-white/8 text-sm font-semibold text-zinc-200 hover:bg-white/14 disabled:opacity-50"
            >
              {t.publish.cancel}
            </button>
            <button
              type="submit"
              disabled={uploadingCover}
              className="h-11 px-6 rounded-xl gradient-cta text-white text-sm font-bold hover:brightness-110 transition inline-flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-wait"
            >
              {uploadingCover && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
              <span>
                {uploadingCover
                  ? t.publish.coverUploading
                  : isEditing
                    ? t.publish.saveChanges
                    : t.publish.submit}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
