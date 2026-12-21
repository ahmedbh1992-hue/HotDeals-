export type Language = 'ar' | 'en';

export type NavTab = 'feed' | 'neighborhoods' | 'guides' | 'saved' | 'account';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface Neighborhood {
  id: string;
  nameAr: string;
  nameEn: string;
}

export interface City {
  id: string;
  nameAr: string;
  nameEn: string;
  neighborhoods: Neighborhood[];
}

export interface Country {
  id: string;
  flag: string;
  nameAr: string;
  nameEn: string;
  cities: City[];
}

export interface LocationFilter {
  countryId: string | null;
  cityId: string | null;
  neighborhoodId: string | null;
}

export interface PollOption {
  id: string;
  labelAr: string;
  labelEn: string;
  votes: number;
}

export interface Poll {
  id: string;
  questionAr: string;
  questionEn: string;
  options: PollOption[];
}

export interface PromoBanner {
  id: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  ctaAr: string;
  ctaEn: string;
  url: string;
  clicks: number;
}

export interface ReelComment {
  id: string;
  authorId?: string;
  authorName: string;
  authorHandle: string;
  authorAvatarUrl?: string;
  authorAvatarPresetId?: string;
  text: string;
  createdAt: string;
}

export type DealCurrency = 'MAD' | 'SAR' | 'AED' | 'EGP' | 'USD';

export type EscrowRole = 'buyer' | 'seller' | 'admin';

export type EscrowStatus = 1 | 2 | 3 | 4;

export interface EscrowMessage {
  id: string;
  senderRole: EscrowRole | 'system';
  senderId?: string;
  senderName: string;
  senderAvatarUrl?: string;
  senderAvatarPresetId?: string;
  text: string;
  imageDataUrl?: string;
  createdAt: string;
}

export interface EscrowRoom {
  reelId: string;
  status: EscrowStatus;
  messages: EscrowMessage[];
  updatedAt: string;
}

export interface Reel {
  id: string;
  videoUrl: string;
  posterUrl?: string;
  captionAr: string;
  captionEn: string;
  creatorName: string;
  creatorHandle: string;
  creatorInitials: string;
  creatorAvatarUrl?: string;
  creatorAvatarPresetId?: string;
  creatorVerified?: boolean;
  creatorRating?: number;
  creatorDealsCount?: number;
  creatorWhatsapp?: string;
  storeNameAr?: string;
  storeNameEn?: string;
  dealTitleAr?: string;
  dealTitleEn?: string;
  countryId: string;
  cityId: string;
  neighborhoodId: string;
  price?: number;
  currency?: DealCurrency;
  hasBanner?: boolean;
  bannerImageUrl?: string;
  likes: number;
  views: number;
  createdAt: string;
  poll?: Poll;
  promo?: PromoBanner;
  comments: ReelComment[];
  isUserCreated?: boolean;
  ownerUid?: string;
}

export type ArticleCategory = 'local' | 'marketing' | 'creators';

export interface SeoSection {
  headingAr: string;
  headingEn: string;
  bodyAr: string;
  bodyEn: string;
}

export interface SeoArticle {
  id: string;
  slug: string;
  category: ArticleCategory;
  titleAr: string;
  titleEn: string;
  excerptAr: string;
  excerptEn: string;
  coverUrl?: string;
  authorName: string;
  readTimeMinutes: number;
  publishedAt: string;
  keywords: string[];
  sections: SeoSection[];
  isUserCreated?: boolean;
  ownerUid?: string;
}

export interface UserProfile {
  uid: string; // Firebase Auth-compatible user ID
  name: string;
  handle: string;
  city: string;
  contact?: string; // Optional Phone/WhatsApp or Email
  avatarUrl?: string; // Custom uploaded image Data URL
  avatarPresetId?: string; // Selected sleek preset gradient id
  isAuthenticated: boolean;
  isGuest?: boolean;
  role?: 'user' | 'admin';
  provider?: 'google' | 'local' | 'guest';
}

export interface PersistedState {
  version: number;
  language: Language;
  reels: Reel[];
  articles: SeoArticle[];
  likedReelIds: string[];
  savedReelIds: string[];
  votedPolls: Record<string, string>; // pollId -> optionId
  clickedPromoIds: string[];
  reportedReelIds: string[];
  escrowRooms: Record<string, EscrowRoom>;
  profile: UserProfile;
}

export interface SharePayload {
  type: 'reel' | 'article';
  id: string;
  title: string;
  subtitle: string;
  url: string;
}
