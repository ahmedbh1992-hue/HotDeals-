import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccountView } from './components/AccountView';
import { AuthModal } from './components/AuthModal';
import { DealDetailsModal } from './components/DealDetailsModal';
import { EscrowChatModal } from './components/EscrowChatModal';
import { LocationBar } from './components/LocationBar';
import { NeighborhoodsView } from './components/NeighborhoodsView';
import { PublishModal } from './components/PublishModal';
import { ReelsFeedView } from './components/ReelsFeedView';
import { ReportModal } from './components/ReportModal';
import { SavedView } from './components/SavedView';
import { SeoGuidesView } from './components/SeoGuidesView';
import { ShareModal } from './components/ShareModal';
import { SideNav } from './components/SideNav';
import { Toast } from './components/Toast';
import { formatLocationBreadcrumb, matchesLocationFilter } from './data/locations';
import { getText } from './data/translations';
import {
  completeGoogleRedirectIfNeeded,
  signOutFromFirebase,
  subscribeToFirebaseAuth,
  updateUserDisplayName,
} from './services/authService';
import { deleteLocalCoverBlob } from './services/localCoverStore';
import {
  EscrowMessage,
  EscrowStatus,
  LocationFilter,
  NavTab,
  PersistedState,
  Reel,
  SeoArticle,
  SharePayload,
  UserProfile,
} from './types';
import { markUserAudioUnlocked, stopAllActivePlayers } from './utils/activeMediaPlayer';
import { getInitials } from './utils/avatar';
import { applyDocumentSeo, buildShareUrl } from './utils/seo';
import {
  clearPersistedState,
  createEmptyUserScopedCache,
  loadPersistedState,
  loadUserScopedCache,
  savePersistedState,
  saveUserScopedCache,
} from './utils/storage';

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [activeTab, setActiveTab] = useState<NavTab>('feed');
  const [locationFilter, setLocationFilter] = useState<LocationFilter>({
    countryId: null,
    cityId: null,
    neighborhoodId: null,
  });
  const [activeReelId, setActiveReelId] = useState<string | null>(null);
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
  const [cleanMode, setCleanMode] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [editingReelId, setEditingReelId] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [reportReelId, setReportReelId] = useState<string | null>(null);
  const [escrowReelId, setEscrowReelId] = useState<string | null>(null);
  const [detailsReelId, setDetailsReelId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const lang = state.language;
  const t = getText(lang);
  const langRef = useRef(lang);
  langRef.current = lang;

  // Persist every state update to localStorage cleanly
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Honor deep-link query parameters (?reel=id or ?article=slugOrId) on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reelParam = params.get('reel');
    const articleParam = params.get('article');

    if (articleParam) {
      const matched = state.articles.find(
        (a) => a.id === articleParam || a.slug === articleParam
      );
      if (matched) {
        setActiveTab('guides');
        setActiveArticleId(matched.id);
        return;
      }
    }

    if (reelParam) {
      const matched = state.reels.find((r) => r.id === reelParam);
      if (matched) {
        setActiveTab('feed');
        setActiveReelId(matched.id);
      }
    }
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredReels = useMemo(
    () => state.reels.filter((reel) => matchesLocationFilter(reel, locationFilter)),
    [state.reels, locationFilter]
  );

  // Keep an active reel selected for the feed
  useEffect(() => {
    if (filteredReels.length === 0) {
      setActiveReelId(null);
      return;
    }
    if (!activeReelId || !filteredReels.some((r) => r.id === activeReelId)) {
      setActiveReelId(filteredReels[0].id);
    }
  }, [filteredReels, activeReelId]);

  const activeReel = useMemo(
    () => state.reels.find((r) => r.id === activeReelId) ?? null,
    [state.reels, activeReelId]
  );

  const activeArticle = useMemo(
    () => state.articles.find((a) => a.id === activeArticleId) ?? null,
    [state.articles, activeArticleId]
  );

  // Dynamic page titles, meta descriptions, and RTL/LTR direction syncing
  useEffect(() => {
    if (activeTab === 'guides' && activeArticle) {
      const title =
        lang === 'ar'
          ? `${activeArticle.titleAr} | ${t.brand}`
          : `${activeArticle.titleEn} | ${t.brand}`;
      const desc = lang === 'ar' ? activeArticle.excerptAr : activeArticle.excerptEn;
      applyDocumentSeo({ title, description: desc, lang });
      return;
    }

    if (activeTab === 'guides') {
      applyDocumentSeo({
        title:
          lang === 'ar'
            ? `شروحات SEO ومدونة النمو | ${t.brand}`
            : `SEO Guides & Local Growth Blog | ${t.brand}`,
        description: t.guides.subtitle,
        lang,
      });
      return;
    }

    if (activeTab === 'neighborhoods') {
      applyDocumentSeo({
        title:
          lang === 'ar'
            ? `استكشف الأحياء | ${t.brand}`
            : `Explore Neighborhoods | ${t.brand}`,
        description: t.neighborhoods.subtitle,
        lang,
      });
      return;
    }

    if (activeTab !== 'feed') {
      stopAllActivePlayers();
    }
    if (activeTab === 'feed' && activeReel) {
      const loc = formatLocationBreadcrumb(
        activeReel.countryId,
        activeReel.cityId,
        activeReel.neighborhoodId,
        lang
      );
      const caption = lang === 'ar' ? activeReel.captionAr : activeReel.captionEn;
      applyDocumentSeo({
        title: `${loc} | ${t.brand}`,
        description: caption.slice(0, 155),
        lang,
      });
      return;
    }

    applyDocumentSeo({
      title:
        lang === 'ar'
          ? 'HotDeals • هميزات | سوق الفيديو المحلي ووساطة الأدمن'
          : 'HotDeals — Local Video Deals & Safe Admin Escrow',
      description:
        lang === 'ar'
          ? 'اكتشف الهميزات المحلية حسب الدولة والمدينة والحي، وتداول بأمان عبر غرفة وساطة الأدمن الثلاثية في HotDeals • هميزات.'
          : 'Discover verified local deals by country, city, and neighborhood, and trade safely inside the 3-way Admin Escrow chat room on HotDeals.',
      lang,
    });
  }, [activeTab, activeArticle, activeReel, lang, t]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleToggleLanguage = useCallback(() => {
    setState((prev) => ({
      ...prev,
      language: prev.language === 'ar' ? 'en' : 'ar',
    }));
  }, []);

  const handleToggleLike = useCallback(
    (reelId: string) => {
      setState((prev) => {
        const alreadyLiked = prev.likedReelIds.includes(reelId);
        const likedReelIds = alreadyLiked
          ? prev.likedReelIds.filter((id) => id !== reelId)
          : [...prev.likedReelIds, reelId];

        const reels = prev.reels.map((r) =>
          r.id === reelId
            ? { ...r, likes: Math.max(0, r.likes + (alreadyLiked ? -1 : 1)) }
            : r
        );

        return { ...prev, likedReelIds, reels };
      });
    },
    []
  );

  const handleToggleSave = useCallback(
    (reelId: string) => {
      setState((prev) => {
        const alreadySaved = prev.savedReelIds.includes(reelId);
        const savedReelIds = alreadySaved
          ? prev.savedReelIds.filter((id) => id !== reelId)
          : [...prev.savedReelIds, reelId];
        showToast(alreadySaved ? getText(prev.language).toasts.unsaved : getText(prev.language).toasts.saved);
        return { ...prev, savedReelIds };
      });
    },
    [showToast]
  );

  const handleVotePoll = useCallback(
    (pollId: string, optionId: string) => {
      setState((prev) => {
        const previousChoice = prev.votedPolls[pollId];
        if (previousChoice === optionId) return prev;

        const reels = prev.reels.map((reel) => {
          if (!reel.poll || reel.poll.id !== pollId) return reel;
          return {
            ...reel,
            poll: {
              ...reel.poll,
              options: reel.poll.options.map((opt) => {
                let nextVotes = opt.votes;
                if (opt.id === previousChoice) nextVotes = Math.max(0, nextVotes - 1);
                if (opt.id === optionId) nextVotes += 1;
                return { ...opt, votes: nextVotes };
              }),
            },
          };
        });

        showToast(getText(prev.language).toasts.voted);
        return {
          ...prev,
          reels,
          votedPolls: {
            ...prev.votedPolls,
            [pollId]: optionId,
          },
        };
      });
    },
    [showToast]
  );

  const handleClickPromo = useCallback(
    (reelId: string, promoId: string) => {
      setState((prev) => {
        const reels = prev.reels.map((reel) => {
          if (reel.id !== reelId || !reel.promo || reel.promo.id !== promoId) {
            return reel;
          }
          return {
            ...reel,
            promo: {
              ...reel.promo,
              clicks: reel.promo.clicks + 1,
            },
          };
        });
        const clickedPromoIds = prev.clickedPromoIds.includes(promoId)
          ? prev.clickedPromoIds
          : [...prev.clickedPromoIds, promoId];
        showToast(getText(prev.language).toasts.promoClicked);
        return { ...prev, reels, clickedPromoIds };
      });
    },
    [showToast]
  );

  const handleTapBanner = useCallback((reelId: string) => {
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((reel) => {
        if (reel.id !== reelId) return reel;
        const currentPromo = reel.promo ?? {
          id: `promo-${reel.id}`,
          titleAr: reel.dealTitleAr ?? reel.captionAr.slice(0, 50),
          titleEn: reel.dealTitleEn ?? reel.captionEn.slice(0, 50),
          subtitleAr: '',
          subtitleEn: '',
          ctaAr: getText(prev.language).deal.directOrderBtn,
          ctaEn: getText(prev.language).deal.directOrderBtn,
          url: '',
          clicks: 0,
        };
        return {
          ...reel,
          promo: {
            ...currentPromo,
            clicks: currentPromo.clicks + 1,
          },
        };
      }),
    }));
    setDetailsReelId(reelId);
  }, []);

  const handleDirectOrder = useCallback(
    (reelId: string) => {
      const target = state.reels.find((r) => r.id === reelId);
      if (target?.promo) {
        handleClickPromo(reelId, target.promo.id);
      } else {
        showToast(t.toasts.promoClicked);
      }
    },
    [state.reels, handleClickPromo, showToast, t.toasts.promoClicked]
  );

  const handleAddComment = useCallback((reelId: string, text: string) => {
    setState((prev) => {
      const reels = prev.reels.map((reel) => {
        if (reel.id !== reelId) return reel;
        return {
          ...reel,
          comments: [
            {
              id: `comment-${Date.now()}`,
              authorId: prev.profile.uid,
              authorName: prev.profile.name,
              authorHandle: prev.profile.handle,
              authorAvatarUrl: prev.profile.avatarUrl,
              authorAvatarPresetId: prev.profile.avatarPresetId,
              text,
              createdAt: prev.language === 'ar' ? 'الآن' : 'now',
            },
            ...reel.comments,
          ],
        };
      });
      return { ...prev, reels };
    });
  }, []);

  const handlePublishReel = useCallback(
    (reel: Reel) => {
      setState((prev) => ({
        ...prev,
        reels: [
          {
            ...reel,
            ownerUid: reel.ownerUid || prev.profile.uid,
          },
          ...prev.reels,
        ],
      }));
      setLocationFilter({ countryId: null, cityId: null, neighborhoodId: null });
      setActiveReelId(reel.id);
      setActiveTab('feed');
      showToast(t.publish.successToast);
    },
    [showToast, t.publish.successToast]
  );

  const handleUpdateReel = useCallback(
    (updated: Reel) => {
      setState((prev) => ({
        ...prev,
        reels: prev.reels.map((r) => (r.id === updated.id ? updated : r)),
      }));
      setEditingReelId(null);
      showToast(t.publish.updatedToast);
    },
    [showToast, t.publish.updatedToast]
  );

  const handleOpenEditReel = useCallback((reelId: string) => {
    setEditingReelId(reelId);
    setPublishOpen(true);
  }, []);

  const handleDeleteReel = useCallback(
    (reelId: string) => {
      setState((prev) => {
        const target = prev.reels.find((r) => r.id === reelId);
        if (target?.posterUrl) {
          void deleteLocalCoverBlob(target.posterUrl);
        }
        return {
          ...prev,
          reels: prev.reels.filter((r) => r.id !== reelId),
          likedReelIds: prev.likedReelIds.filter((id) => id !== reelId),
          savedReelIds: prev.savedReelIds.filter((id) => id !== reelId),
        };
      });
      showToast(t.toasts.deleted);
    },
    [showToast, t.toasts.deleted]
  );

  const handleAddArticle = useCallback(
    (article: SeoArticle) => {
      setState((prev) => ({
        ...prev,
        articles: [
          {
            ...article,
            ownerUid: article.ownerUid || prev.profile.uid,
          },
          ...prev.articles,
        ],
      }));
      showToast(t.toasts.articlePublished);
    },
    [showToast, t.toasts.articlePublished]
  );

  const handleDeleteArticle = useCallback(
    (articleId: string) => {
      setState((prev) => ({
        ...prev,
        articles: prev.articles.filter((a) => a.id !== articleId),
      }));
      if (activeArticleId === articleId) setActiveArticleId(null);
      showToast(t.toasts.deleted);
    },
    [activeArticleId, showToast, t.toasts.deleted]
  );

  const propagateProfileUpdate = useCallback(
    (prev: PersistedState, nextProfile: UserProfile): PersistedState => {
      const dict = getText(prev.language);
      const oldUid = prev.profile.uid;
      const oldHandle = prev.profile.handle;
      const oldName = prev.profile.name;
      const nextInitials = getInitials(nextProfile.name);
      const isSameAccount = Boolean(oldUid && oldUid === nextProfile.uid);
      const userOwnedReelIds = new Set(
        prev.reels
          .filter((r) => Boolean(oldUid && r.ownerUid === oldUid))
          .map((r) => r.id)
      );

      const reels = prev.reels.map((reel) => {
        const isOwnedReel = Boolean(oldUid && reel.ownerUid === oldUid);
        const comments = reel.comments.map((comment) => {
          const isOwnedComment =
            Boolean(oldUid && comment.authorId === oldUid) ||
            (isSameAccount && !comment.authorId && comment.authorHandle === oldHandle);
          if (!isOwnedComment) return comment;
          return {
            ...comment,
            authorId: nextProfile.uid,
            authorName: nextProfile.name,
            authorHandle: nextProfile.handle,
            authorAvatarUrl: nextProfile.avatarUrl,
            authorAvatarPresetId: nextProfile.avatarPresetId,
          };
        });

        if (!isOwnedReel) {
          return { ...reel, comments };
        }

        return {
          ...reel,
          creatorName: nextProfile.name,
          creatorHandle: nextProfile.handle,
          creatorInitials: nextInitials,
          creatorAvatarUrl: nextProfile.avatarUrl,
          creatorAvatarPresetId: nextProfile.avatarPresetId,
          comments,
        };
      });

      const escrowRooms: PersistedState['escrowRooms'] = {};
      for (const [roomId, room] of Object.entries(prev.escrowRooms)) {
        const isOwnedSellerRoom = userOwnedReelIds.has(roomId);
        escrowRooms[roomId] = {
          ...room,
          messages: room.messages.map((msg) => {
            const isMatchingSender =
              msg.senderId === oldUid ||
              (msg.senderRole === 'buyer' && msg.senderName.startsWith(oldName)) ||
              (isOwnedSellerRoom &&
                msg.senderRole === 'seller' &&
                msg.senderName.startsWith(oldName));
            if (!isMatchingSender) return msg;
            const roleLabel =
              msg.senderRole === 'seller'
                ? dict.escrow.roleSeller
                : dict.escrow.roleBuyer;
            return {
              ...msg,
              senderId: nextProfile.uid,
              senderName: `${nextProfile.name} (${roleLabel})`,
              senderAvatarUrl: nextProfile.avatarUrl,
              senderAvatarPresetId: nextProfile.avatarPresetId,
            };
          }),
        };
      }

      return {
        ...prev,
        profile: nextProfile,
        reels,
        escrowRooms,
      };
    },
    []
  );

  const handleUpdateProfile = useCallback(
    (profile: UserProfile) => {
      setState((prev) => propagateProfileUpdate(prev, profile));
      if (profile.provider === 'google' && profile.isAuthenticated) {
        void updateUserDisplayName(profile.name, profile.uid).catch((err) => {
          console.error('Failed to persist updated display name:', err);
        });
      }
      showToast(t.toasts.profileUpdated);
    },
    [propagateProfileUpdate, showToast, t.toasts.profileUpdated]
  );

  const resetAccountModals = useCallback(() => {
    setEditingReelId(null);
    setPublishOpen(false);
    setActiveArticleId(null);
    setDetailsReelId(null);
    setEscrowReelId(null);
    setReportReelId(null);
  }, []);

  const switchAccountState = useCallback(
    (prev: PersistedState, nextProfile: UserProfile): PersistedState => {
      if (nextProfile.uid === prev.profile.uid && prev.profile.isAuthenticated) {
        return propagateProfileUpdate(prev, {
          ...prev.profile,
          ...nextProfile,
          avatarUrl: nextProfile.avatarUrl ?? prev.profile.avatarUrl,
          city: prev.profile.city || nextProfile.city,
        });
      }

      // Persist previous user's scoped cache before isolating the new account
      if (prev.profile.uid && prev.profile.isAuthenticated) {
        saveUserScopedCache(prev.profile.uid, prev);
      }

      const nextCache = loadUserScopedCache(nextProfile.uid);
      return {
        ...prev,
        ...nextCache,
        profile: nextProfile,
      };
    },
    [propagateProfileUpdate]
  );

  // Close stale modals/menus whenever active account uid changes
  useEffect(() => {
    resetAccountModals();
  }, [state.profile.uid, resetAccountModals]);

  const handleAuthComplete = useCallback(
    (nextProfile: UserProfile) => {
      resetAccountModals();
      setState((prev) => switchAccountState(prev, nextProfile));
      setAuthOpen(false);
      showToast(`${t.auth.welcomeToast}${lang === 'ar' ? '، ' : ', '}${nextProfile.name}`);
    },
    [resetAccountModals, switchAccountState, showToast, t.auth.welcomeToast, lang]
  );

  // Restore persistent Google Auth sessions and handle mobile/PWA redirect completions
  useEffect(() => {
    let active = true;

    void completeGoogleRedirectIfNeeded(langRef.current).then((redirectedProfile) => {
      if (!active || !redirectedProfile) return;
      resetAccountModals();
      setState((prev) => switchAccountState(prev, redirectedProfile));
      const dict = getText(langRef.current);
      showToast(
        `${dict.auth.welcomeToast}${langRef.current === 'ar' ? '، ' : ', '}${redirectedProfile.name}`
      );
    });

    const unsubscribe = subscribeToFirebaseAuth(langRef.current, (fbProfile) => {
      if (!active) return;
      if (!fbProfile) {
        // Keep local/guest sessions intact; only clear Google session if Firebase reports none
        setState((prev) => {
          if (prev.profile.provider !== 'google' || !prev.profile.isAuthenticated) {
            return prev;
          }
          saveUserScopedCache(prev.profile.uid, prev);
          return {
            ...prev,
            ...createEmptyUserScopedCache(),
            profile: {
              ...prev.profile,
              isAuthenticated: false,
            },
          };
        });
        return;
      }

      setState((prev) => switchAccountState(prev, fbProfile));
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [resetAccountModals, switchAccountState, showToast]);

  const handleSignOut = useCallback(() => {
    void signOutFromFirebase();
    resetAccountModals();
    setState((prev) => {
      if (prev.profile.uid && prev.profile.isAuthenticated) {
        saveUserScopedCache(prev.profile.uid, prev);
      }
      return {
        ...prev,
        ...createEmptyUserScopedCache(),
        profile: {
          ...prev.profile,
          isAuthenticated: false,
        },
      };
    });
    showToast(t.auth.signedOutToast);
  }, [resetAccountModals, showToast, t.auth.signedOutToast]);

  const handleReportSubmit = useCallback(
    (reelId: string) => {
      setState((prev) => ({
        ...prev,
        reportedReelIds: prev.reportedReelIds.includes(reelId)
          ? prev.reportedReelIds
          : [...prev.reportedReelIds, reelId],
      }));
      showToast(t.report.success);
    },
    [showToast, t.report.success]
  );

  const handleShareReel = useCallback(
    (reel: Reel) => {
      const loc = formatLocationBreadcrumb(
        reel.countryId,
        reel.cityId,
        reel.neighborhoodId,
        lang
      );
      setSharePayload({
        type: 'reel',
        id: reel.id,
        title: `${loc} — ${lang === 'ar' ? reel.captionAr.slice(0, 70) : reel.captionEn.slice(0, 70)}`,
        subtitle: lang === 'ar' ? reel.captionAr : reel.captionEn,
        url: buildShareUrl('reel', reel.id),
      });
    },
    [lang]
  );

  const handleShareArticle = useCallback(
    (article: SeoArticle) => {
      setSharePayload({
        type: 'article',
        id: article.id,
        title: lang === 'ar' ? article.titleAr : article.titleEn,
        subtitle: lang === 'ar' ? article.excerptAr : article.excerptEn,
        url: buildShareUrl('article', article.slug),
      });
    },
    [lang]
  );

  const handleSelectLocationFromView = useCallback((filter: LocationFilter) => {
    setLocationFilter(filter);
    setActiveTab('feed');
  }, []);

  const handleOpenReelFromCollection = useCallback((reelId: string) => {
    setLocationFilter({ countryId: null, cityId: null, neighborhoodId: null });
    setActiveReelId(reelId);
    setActiveTab('feed');
  }, []);

  const handleOpenEscrow = useCallback(
    (reelId: string) => {
      setEscrowReelId(reelId);
      setState((prev) => {
        if (prev.escrowRooms[reelId]) return prev;
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const initMsg: EscrowMessage = {
          id: `esc-sys-${Date.now()}`,
          senderRole: 'system',
          senderName: getText(prev.language).brand,
          text:
            prev.language === 'ar'
              ? 'تم فتح غرفة وساطة الأدمن الثلاثية لهذه الصفقة. يُرجى تحويل المبلغ وإرفاق صورة الإيصال.'
              : '3-way Admin Escrow room opened for this deal. Share payment receipt images securely here.',
          createdAt: `${hh}:${mm}`,
        };
        return {
          ...prev,
          escrowRooms: {
            ...prev.escrowRooms,
            [reelId]: {
              reelId,
              status: 1,
              updatedAt: now.toISOString(),
              messages: [initMsg],
            },
          },
        };
      });
      showToast(t.deal.openRoomToast);
    },
    [showToast, t.deal.openRoomToast]
  );

  const handleSendEscrowMessage = useCallback(
    (reelId: string, message: EscrowMessage) => {
      setState((prev) => {
        const existing = prev.escrowRooms[reelId] ?? {
          reelId,
          status: 1 as EscrowStatus,
          messages: [],
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          escrowRooms: {
            ...prev.escrowRooms,
            [reelId]: {
              ...existing,
              messages: [...existing.messages, message],
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  const handleChangeEscrowStatus = useCallback(
    (reelId: string, nextStatus: EscrowStatus) => {
      setState((prev) => {
        const existing = prev.escrowRooms[reelId] ?? {
          reelId,
          status: 1 as EscrowStatus,
          messages: [],
          updatedAt: new Date().toISOString(),
        };
        if (existing.status === nextStatus) return prev;
        const dict = getText(prev.language);
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const sysMsg: EscrowMessage = {
          id: `esc-sys-${Date.now()}`,
          senderRole: 'system',
          senderName: dict.brand,
          text: `${dict.escrow.statusChangedPrefix} ${dict.escrow.steps[nextStatus - 1]}`,
          createdAt: `${hh}:${mm}`,
        };
        return {
          ...prev,
          escrowRooms: {
            ...prev.escrowRooms,
            [reelId]: {
              ...existing,
              status: nextStatus,
              messages: [...existing.messages, sysMsg],
              updatedAt: now.toISOString(),
            },
          },
        };
      });
      showToast(t.toasts.escrowUpdated);
    },
    [showToast, t.toasts.escrowUpdated]
  );

  const escrowReel = useMemo(
    () => state.reels.find((r) => r.id === escrowReelId) ?? null,
    [state.reels, escrowReelId]
  );

  const detailsReel = useMemo(
    () => state.reels.find((r) => r.id === detailsReelId) ?? null,
    [state.reels, detailsReelId]
  );

  const editingReel = useMemo(
    () => state.reels.find((r) => r.id === editingReelId) ?? null,
    [state.reels, editingReelId]
  );

  const handleResetDemo = useCallback(() => {
    const fresh = clearPersistedState();
    setState(fresh);
    setLocationFilter({ countryId: null, cityId: null, neighborhoodId: null });
    setActiveArticleId(null);
    setEscrowReelId(null);
    setDetailsReelId(null);
    setActiveReelId(fresh.reels[0]?.id ?? null);
    showToast(getText(fresh.language).account.resetConfirm);
  }, [showToast]);

  return (
    <div className="w-full max-w-[100vw] min-h-screen bg-[#09090B] text-white overflow-x-clip box-border">
      <SideNav
        activeTab={activeTab}
        lang={lang}
        savedCount={state.savedReelIds.length}
        profile={state.profile}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'feed') setCleanMode(false);
          if (tab !== 'guides') setActiveArticleId(null);
        }}
        onOpenPublish={() => {
          setEditingReelId(null);
          setPublishOpen(true);
        }}
        onOpenAuth={() => setAuthOpen(true)}
        onToggleLanguage={handleToggleLanguage}
      />

      <main className="w-full md:w-auto min-w-0 max-w-full md:ms-[76px] lg:ms-[244px] min-h-screen flex flex-col overflow-x-clip box-border">
        {activeTab === 'feed' && (
          <>
            <LocationBar
              lang={lang}
              filter={locationFilter}
              totalCount={filteredReels.length}
              onChange={setLocationFilter}
              onToggleLanguage={handleToggleLanguage}
              compactMobile
              hidden={cleanMode}
            />
            <ReelsFeedView
              reels={filteredReels}
              activeReelId={activeReelId}
              lang={lang}
              muted={muted}
              cleanMode={cleanMode}
              onToggleCleanMode={() => setCleanMode((prev) => !prev)}
              likedReelIds={state.likedReelIds}
              savedReelIds={state.savedReelIds}
              reportedReelIds={state.reportedReelIds}
              onSelectReel={setActiveReelId}
              onToggleMute={() => {
                markUserAudioUnlocked();
                setMuted((prev) => !prev);
              }}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onShare={handleShareReel}
              onReport={(id) => setReportReelId(id)}
              onAddComment={handleAddComment}
              onFilterByLocation={handleSelectLocationFromView}
              onResetFilters={() =>
                setLocationFilter({ countryId: null, cityId: null, neighborhoodId: null })
              }
              onOpenPublish={() => setPublishOpen(true)}
              onTapBanner={handleTapBanner}
            />
          </>
        )}

        {activeTab === 'neighborhoods' && (
          <NeighborhoodsView
            reels={state.reels}
            lang={lang}
            onSelectLocation={handleSelectLocationFromView}
          />
        )}

        {activeTab === 'guides' && (
          <SeoGuidesView
            articles={state.articles}
            lang={lang}
            activeArticleId={activeArticleId}
            authorDefaultName={state.profile.name}
            onSelectArticle={setActiveArticleId}
            onAddArticle={handleAddArticle}
            onShareArticle={handleShareArticle}
          />
        )}

        {activeTab === 'saved' && (
          <SavedView
            reels={state.reels}
            savedReelIds={state.savedReelIds}
            likedReelIds={state.likedReelIds}
            lang={lang}
            onOpenReel={handleOpenReelFromCollection}
            onBrowseFeed={() => setActiveTab('feed')}
          />
        )}

        {activeTab === 'account' && (
          <AccountView
            profile={state.profile}
            reels={state.reels}
            articles={state.articles}
            savedReelIds={state.savedReelIds}
            savedCount={state.savedReelIds.length}
            votesCount={Object.keys(state.votedPolls).length}
            lang={lang}
            onUpdateProfile={handleUpdateProfile}
            onGoogleAuthSuccess={handleAuthComplete}
            onOpenAuth={() => setAuthOpen(true)}
            onSignOut={handleSignOut}
            onOpenSaved={() => setActiveTab('saved')}
            onOpenReel={handleOpenReelFromCollection}
            onEditReel={handleOpenEditReel}
            onDeleteReel={handleDeleteReel}
            onOpenArticle={(id) => {
              setActiveArticleId(id);
              setActiveTab('guides');
            }}
            onDeleteArticle={handleDeleteArticle}
            onOpenPublish={() => {
              setEditingReelId(null);
              setPublishOpen(true);
            }}
            onResetDemo={handleResetDemo}
          />
        )}
      </main>

      <DealDetailsModal
        reel={detailsReel}
        lang={lang}
        votedOptionId={
          detailsReel?.poll ? state.votedPolls[detailsReel.poll.id] : undefined
        }
        onClose={() => setDetailsReelId(null)}
        onVote={handleVotePoll}
        onOpenEscrow={handleOpenEscrow}
        onDirectOrder={handleDirectOrder}
        onFilterByLocation={handleSelectLocationFromView}
      />

      <EscrowChatModal
        reel={escrowReel}
        room={escrowReel ? state.escrowRooms[escrowReel.id] ?? null : null}
        lang={lang}
        profile={state.profile}
        onClose={() => setEscrowReelId(null)}
        onSendMessage={handleSendEscrowMessage}
        onChangeStatus={handleChangeEscrowStatus}
      />

      <PublishModal
        open={publishOpen}
        lang={lang}
        profile={state.profile}
        editingReel={editingReel}
        onClose={() => {
          setPublishOpen(false);
          setEditingReelId(null);
        }}
        onPublish={handlePublishReel}
        onUpdate={handleUpdateReel}
      />

      <ShareModal
        payload={sharePayload}
        lang={lang}
        onClose={() => setSharePayload(null)}
        onCopied={() => showToast(t.share.copied)}
      />

      <ReportModal
        reelId={reportReelId}
        lang={lang}
        onClose={() => setReportReelId(null)}
        onSubmit={handleReportSubmit}
      />

      <AuthModal
        open={authOpen}
        lang={lang}
        initialProfile={state.profile}
        onClose={() => setAuthOpen(false)}
        onAuthComplete={handleAuthComplete}
      />

      <Toast message={toastMessage} />
    </div>
  );
}
