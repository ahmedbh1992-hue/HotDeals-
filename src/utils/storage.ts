import { PersistedState } from '../types';
import {
  SEED_ARTICLES,
  SEED_ESCROW_ROOMS,
  SEED_PROFILE,
  SEED_REELS,
} from '../data/seedData';
import { getReelCoverUrl } from './video';

const STORAGE_KEY = 'hotdeals_state_v1';
const SCHEMA_VERSION = 5;

export function createDefaultState(): PersistedState {
  return {
    version: SCHEMA_VERSION,
    language: 'ar',
    reels: SEED_REELS,
    articles: SEED_ARTICLES,
    likedReelIds: [],
    savedReelIds: ['reel-taddart-01'],
    votedPolls: {},
    clickedPromoIds: [],
    reportedReelIds: [],
    escrowRooms: SEED_ESCROW_ROOMS,
    profile: SEED_PROFILE,
  };
}

export function loadPersistedState(): PersistedState {
  if (typeof window === 'undefined') {
    return createDefaultState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (
      parsed.version !== SCHEMA_VERSION ||
      !Array.isArray(parsed.reels) ||
      !Array.isArray(parsed.articles)
    ) {
      return createDefaultState();
    }

    const loadedProfile =
      parsed.profile && typeof parsed.profile.name === 'string'
        ? {
            ...SEED_PROFILE,
            ...parsed.profile,
            uid: parsed.profile.uid || SEED_PROFILE.uid,
            isAuthenticated:
              typeof parsed.profile.isAuthenticated === 'boolean'
                ? parsed.profile.isAuthenticated
                : true,
          }
        : SEED_PROFILE;

    return {
      version: SCHEMA_VERSION,
      language: parsed.language === 'en' ? 'en' : 'ar',
      reels:
        parsed.reels.length > 0
          ? parsed.reels.map((r) => {
              const cover = getReelCoverUrl(r);
              return cover && !r.posterUrl ? { ...r, posterUrl: cover } : r;
            })
          : SEED_REELS,
      articles: parsed.articles.length > 0 ? parsed.articles : SEED_ARTICLES,
      likedReelIds: Array.isArray(parsed.likedReelIds) ? parsed.likedReelIds : [],
      savedReelIds: Array.isArray(parsed.savedReelIds) ? parsed.savedReelIds : [],
      votedPolls:
        parsed.votedPolls && typeof parsed.votedPolls === 'object'
          ? parsed.votedPolls
          : {},
      clickedPromoIds: Array.isArray(parsed.clickedPromoIds)
        ? parsed.clickedPromoIds
        : [],
      reportedReelIds: Array.isArray(parsed.reportedReelIds)
        ? parsed.reportedReelIds
        : [],
      escrowRooms:
        parsed.escrowRooms && typeof parsed.escrowRooms === 'object'
          ? parsed.escrowRooms
          : SEED_ESCROW_ROOMS,
      profile: loadedProfile,
    };
  } catch {
    return createDefaultState();
  }
}

export function savePersistedState(state: PersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully so UI never breaks
  }
}

export function clearPersistedState(): PersistedState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return createDefaultState();
}
