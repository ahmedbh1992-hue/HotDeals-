import { EscrowRoom, Reel, SeoArticle, UserProfile } from '../types';

export const SAMPLE_MP4_PRESETS = [
  {
    labelAr: 'مقطع طبيعة (Blazes)',
    labelEn: 'Nature Clip (Blazes)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  },
  {
    labelAr: 'مقطع سفر (Escapes)',
    labelEn: 'Travel Clip (Escapes)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  },
  {
    labelAr: 'مقطع حركة (Joyrides)',
    labelEn: 'Drive Clip (Joyrides)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  },
];

export const SEED_PROFILE: UserProfile = {
  uid: 'user-local-primary',
  name: 'ياسين أمزيل',
  handle: '@yassine.agadir',
  city: 'أكادير، المغرب',
  contact: '',
  avatarPresetId: 'sunset',
  isAuthenticated: true,
  isGuest: false,
};

export const SEED_REELS: Reel[] = [
  {
    id: 'reel-taddart-01',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    posterUrl: '/src/assets/images/reel_taddart_sunset_1797796769696.jpg',
    captionAr:
      'أجواء الغروب في شارع تدارت بأكادير لا تُفوَّت. المقاهي ممتلئة بالحيوية والطقس الساحلي مثالي لجلسة مسائية مع الأصدقاء.',
    captionEn:
      'Golden hour along Taddart boulevard in Agadir never disappoints. Lively terraces, palm silhouettes, and the coastal breeze at sunset.',
    creatorName: 'أمين السوسي',
    creatorHandle: '@amine.souss',
    creatorInitials: 'AS',
    creatorVerified: true,
    creatorRating: 4.9,
    creatorDealsCount: 24,
    creatorWhatsapp: '212600112233',
    storeNameAr: 'متجر تراس تدارت',
    storeNameEn: 'Terrace Taddart Store',
    dealTitleAr: 'باقة الغروب لشخصين — خصم 20%',
    dealTitleEn: 'Sunset Cafe Package — 20% Off',
    countryId: 'ma',
    cityId: 'agadir',
    neighborhoodId: 'taddart',
    price: 450,
    currency: 'MAD',
    likes: 1284,
    views: 18420,
    createdAt: '2026-12-18T17:30:00Z',
    poll: {
      id: 'poll-taddart-01',
      questionAr: 'ما رأيك في ثمن هذه الهميزة؟',
      questionEn: "What do you think of this deal's price?",
      options: [
        { id: 'opt-1', labelAr: 'هميزة لقطة 🔥', labelEn: 'Hot Deal 🔥', votes: 84 },
        { id: 'opt-2', labelAr: 'ثمن مناسب 👍', labelEn: 'Fair Price 👍', votes: 49 },
        { id: 'opt-3', labelAr: 'غالي شوية 💸', labelEn: 'A bit pricey 💸', votes: 18 },
      ],
    },
    promo: {
      id: 'promo-taddart-01',
      titleAr: 'خصم 20% في مقهى تراس تدارت',
      titleEn: '20% Off at Terrace Taddart Cafe',
      subtitleAr: 'عرض حصري لمتابعي HotDeals • هميزات طيلة هذا الأسبوع',
      subtitleEn: 'Exclusive offer for HotDeals viewers this week',
      ctaAr: 'استفد الآن',
      ctaEn: 'Claim Offer',
      url: 'https://example.com/taddart-offer',
      clicks: 9,
    },
    comments: [
      {
        id: 'c-101',
        authorName: 'سلمى بنعلي',
        authorHandle: '@salma.b',
        text: 'تدارت أصبحت من أرقى أحياء أكادير فعلاً، خصوصاً في المساء!',
        createdAt: '2h',
      },
      {
        id: 'c-102',
        authorName: 'كريم إدريسي',
        authorHandle: '@karim.id',
        text: 'هل توجد مواقف سيارات قريبة من المقهى؟',
        createdAt: '4h',
      },
    ],
  },
  {
    id: 'reel-anza-02',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    posterUrl: '/src/assets/images/reel_anza_surf_1797796771613.jpg',
    captionAr:
      'أمواج الصباح في شاطئ أنزا بأكادير! وجهة عشاق السورف والرياضات البحرية الأولى على الساحل الأطلسي.',
    captionEn:
      'Crisp morning swells rolling into Anza beach, Agadir. One of the best surf corners on the Atlantic coast.',
    creatorName: 'مريم أيت حدو',
    creatorHandle: '@mariam.surf',
    creatorInitials: 'MA',
    creatorVerified: true,
    creatorRating: 4.8,
    creatorDealsCount: 16,
    creatorWhatsapp: '212600223344',
    storeNameAr: 'متجر أنزا سورف',
    storeNameEn: 'Anza Surf Club',
    dealTitleAr: 'حصة تدريب سورف شاملة اللوح والبدلة',
    dealTitleEn: 'Beginner Surf Session + Full Gear',
    countryId: 'ma',
    cityId: 'agadir',
    neighborhoodId: 'anza',
    price: 150,
    currency: 'MAD',
    likes: 2145,
    views: 29100,
    createdAt: '2026-12-17T08:15:00Z',
    poll: {
      id: 'poll-anza-02',
      questionAr: 'ما رأيك في ثمن هذه الهميزة؟',
      questionEn: "What do you think of this deal's price?",
      options: [
        { id: 'opt-1', labelAr: 'هميزة لقطة 🔥', labelEn: 'Hot Deal 🔥', votes: 102 },
        { id: 'opt-2', labelAr: 'ثمن مناسب 👍', labelEn: 'Fair Price 👍', votes: 46 },
        { id: 'opt-3', labelAr: 'غالي شوية 💸', labelEn: 'A bit pricey 💸', votes: 14 },
      ],
    },
    promo: {
      id: 'promo-anza-02',
      titleAr: 'حصة تدريب سورف للمبتدئين - 150 درهم',
      titleEn: 'Beginner Surf Lesson — 150 MAD',
      subtitleAr: 'شاملة اللوح والبدلة مع مدرب محلي معتمد في أنزا',
      subtitleEn: 'Includes board, wetsuit, and certified local coach',
      ctaAr: 'احجز مكانك',
      ctaEn: 'Book Session',
      url: 'https://example.com/anza-surf',
      clicks: 14,
    },
    comments: [
      {
        id: 'c-201',
        authorName: 'عمر التازي',
        authorHandle: '@omar.tz',
        text: 'الأمواج مثالية هذا الشهر في الصباح الباكر.',
        createdAt: '5h',
      },
    ],
  },
  {
    id: 'reel-maarif-03',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    posterUrl: '/src/assets/images/reel_maarif_cafe_1797796772532.jpg',
    captionAr:
      'جولة في مقهى القهوة المختصة الجديد بحي المعاريف في الدار البيضاء. إضاءة طبيعية هادئة ومكان رائع للعمل عن بُعد.',
    captionEn:
      'Inside a new specialty coffee bar in Maarif, Casablanca. Bright wood tones, calm morning light, and solid Wi-Fi for remote work.',
    creatorName: 'نادية الشاوي',
    creatorHandle: '@nadia.casa',
    creatorInitials: 'NS',
    creatorVerified: true,
    creatorRating: 4.9,
    creatorDealsCount: 31,
    creatorWhatsapp: '212600334455',
    storeNameAr: 'متجر المعاريف روستر',
    storeNameEn: 'Maarif Roasters',
    dealTitleAr: 'بوكس القهوة المختصة + كرواسون',
    dealTitleEn: 'Specialty Coffee Box + Morning Combo',
    countryId: 'ma',
    cityId: 'casablanca',
    neighborhoodId: 'maarif',
    price: 120,
    currency: 'MAD',
    likes: 942,
    views: 13780,
    createdAt: '2026-12-16T11:00:00Z',
    poll: {
      id: 'poll-maarif-03',
      questionAr: 'ما رأيك في ثمن هذه الهميزة؟',
      questionEn: "What do you think of this deal's price?",
      options: [
        { id: 'opt-1', labelAr: 'هميزة لقطة 🔥', labelEn: 'Hot Deal 🔥', votes: 91 },
        { id: 'opt-2', labelAr: 'ثمن مناسب 👍', labelEn: 'Fair Price 👍', votes: 73 },
        { id: 'opt-3', labelAr: 'غالي شوية 💸', labelEn: 'A bit pricey 💸', votes: 22 },
      ],
    },
    promo: {
      id: 'promo-maarif-03',
      titleAr: 'قهوة + كرواسون بـ 35 درهم صباحاً',
      titleEn: 'Coffee + Croissant Morning Combo',
      subtitleAr: 'من الساعة 8 حتى 11 صباحاً طوال أيام الأسبوع',
      subtitleEn: 'Available weekdays from 8:00 AM to 11:00 AM',
      ctaAr: 'عرض القائمة',
      ctaEn: 'View Menu',
      url: 'https://example.com/maarif-coffee',
      clicks: 22,
    },
    comments: [
      {
        id: 'c-301',
        authorName: 'حمزة العلمي',
        authorHandle: '@hamza.al',
        text: 'الديكور هادئ ومريح جداً، سأمر عليه غداً.',
        createdAt: '1d',
      },
    ],
  },
  {
    id: 'reel-gueliz-04',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    posterUrl: '/src/assets/images/reel_gueliz_night_1797796772285.jpg',
    captionAr:
      'سحر الليل في حي جيليز بمراكش حيث تلتقي العمارة الحديثة بالفوانيس الدافئة والمطاعم الراقية على الشرفة.',
    captionEn:
      'Evening energy in Gueliz, Marrakech — glowing lanterns, palm avenues, and open-air rooftop dining after blue hour.',
    creatorName: 'طارق مراكشي',
    creatorHandle: '@tarik.kech',
    creatorInitials: 'TM',
    creatorVerified: true,
    creatorRating: 4.7,
    creatorDealsCount: 19,
    creatorWhatsapp: '212600445566',
    storeNameAr: 'متجر جيليز روفتوب',
    storeNameEn: 'Gueliz Rooftop Store',
    dealTitleAr: 'عشاء مراكشي خاص على الشرفة لثلاثة',
    dealTitleEn: 'Rooftop Dinner Table for 3 — 15% Off',
    countryId: 'ma',
    cityId: 'marrakech',
    neighborhoodId: 'gueliz',
    price: 350,
    currency: 'MAD',
    likes: 1876,
    views: 24300,
    createdAt: '2026-12-15T20:45:00Z',
    poll: {
      id: 'poll-gueliz-04',
      questionAr: 'ما رأيك في ثمن هذه الهميزة؟',
      questionEn: "What do you think of this deal's price?",
      options: [
        { id: 'opt-1', labelAr: 'هميزة لقطة 🔥', labelEn: 'Hot Deal 🔥', votes: 78 },
        { id: 'opt-2', labelAr: 'ثمن مناسب 👍', labelEn: 'Fair Price 👍', votes: 64 },
        { id: 'opt-3', labelAr: 'غالي شوية 💸', labelEn: 'A bit pricey 💸', votes: 30 },
      ],
    },
    promo: {
      id: 'promo-gueliz-04',
      titleAr: 'قائمة عشاء لثلاثة مع خصم 15%',
      titleEn: 'Rooftop Dinner Table — 15% Off',
      subtitleAr: 'احجز طاولتك المسبقة في سطح جيليز',
      subtitleEn: 'Reserve your terrace table ahead of the weekend',
      ctaAr: 'احجز الآن',
      ctaEn: 'Reserve Table',
      url: 'https://example.com/gueliz-rooftop',
      clicks: 18,
    },
    comments: [
      {
        id: 'c-401',
        authorName: 'ليلى المنصوري',
        authorHandle: '@laila.m',
        text: 'مراكش بالليل لها سحر مختلف تماماً.',
        createdAt: '2d',
      },
    ],
  },
  {
    id: 'reel-talborjt-05',
    videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    posterUrl: '/src/assets/images/seo_morocco_guide_1797796773111.jpg',
    captionAr:
      'إطلالة بانورامية على خليج أكادير ومارينا المدينة من قلب تالبرجت. لحظة صفاء قبل بداية موسم الذروة السياحية.',
    captionEn:
      'Sweeping sunset panorama across Agadir bay and marina right above Talborjt. Calm golden light across the Atlantic coast.',
    creatorName: 'زكرياء بوعلام',
    creatorHandle: '@zakaria.b',
    creatorInitials: 'ZB',
    creatorVerified: true,
    creatorRating: 5.0,
    creatorDealsCount: 42,
    creatorWhatsapp: '212600556677',
    storeNameAr: 'متجر أمازون أكادير',
    storeNameEn: 'Amazon Store Agadir',
    dealTitleAr: 'عرض الخليج الصيفي + توصيل مجاني',
    dealTitleEn: 'Agadir Bay Exclusive Deal + Free Delivery',
    countryId: 'ma',
    cityId: 'agadir',
    neighborhoodId: 'talborjt',
    price: 890,
    currency: 'MAD',
    likes: 1520,
    views: 21040,
    createdAt: '2026-12-14T18:10:00Z',
    poll: {
      id: 'poll-talborjt-05',
      questionAr: 'ما رأيك في ثمن هذه الهميزة؟',
      questionEn: "What do you think of this deal's price?",
      options: [
        { id: 'opt-1', labelAr: 'هميزة لقطة 🔥', labelEn: 'Hot Deal 🔥', votes: 67 },
        { id: 'opt-2', labelAr: 'ثمن مناسب 👍', labelEn: 'Fair Price 👍', votes: 83 },
        { id: 'opt-3', labelAr: 'غالي شوية 💸', labelEn: 'A bit pricey 💸', votes: 41 },
      ],
    },
    promo: {
      id: 'promo-talborjt-05',
      titleAr: 'دليل أفضل مطاعم الأسماك في أكادير',
      titleEn: 'Top Seafood Spots Guide — Agadir',
      subtitleAr: 'قائمة محدثة بأسعار 2026 وتقييمات السكان المحليين',
      subtitleEn: 'Updated 2026 picks rated by local residents',
      ctaAr: 'تصفح الدليل',
      ctaEn: 'Open Guide',
      url: 'https://example.com/agadir-seafood',
      clicks: 31,
    },
    comments: [
      {
        id: 'c-501',
        authorName: 'يوسف حجي',
        authorHandle: '@youssef.h',
        text: 'منظر القصبة مع الخليج وقت الغروب لا يُقارن!',
        createdAt: '3d',
      },
    ],
  },
];

export const SEED_ARTICLES: SeoArticle[] = [
  {
    id: 'art-agadir-guide',
    slug: 'agadir-neighborhoods-local-discovery-guide',
    category: 'local',
    titleAr: 'دليل أحياء أكادير 2026: من تدارت وأنزا إلى تالبرجت والحي المحمدي',
    titleEn: 'Agadir Neighborhoods Guide 2026: Taddart, Anza, Talborjt & Beyond',
    excerptAr:
      'اكتشف أفضل أحياء أكادير للسكن والمقاهي والأنشطة البحرية مع مقارنة واضحة تساعد الزوار والسكان على اختيار الحي المناسب.',
    excerptEn:
      'Compare Agadir’s top neighborhoods for cafes, surf beaches, family living, and local food spots so you can choose the right corner fast.',
    coverUrl: '/src/assets/images/seo_morocco_guide_1797796773111.jpg',
    authorName: 'فريق HotDeals • هميزات',
    readTimeMinutes: 6,
    publishedAt: '2026-12-12',
    keywords: ['أكادير', 'تدارت', 'أنزا', 'تالبرجت', 'دليل الأحياء', 'Agadir guide'],
    sections: [
      {
        headingAr: 'لماذا يتصدر البحث المحلي حسب الحي في المغرب؟',
        headingEn: 'Why Hyper-Local Neighborhood Search Matters in Morocco',
        bodyAr:
          'لم يعد المستخدم يكتفي بالبحث عن اسم المدينة بشكل عام مثل "أفضل مقهى في أكادير". اليوم يتجه السكان والسياح مباشرة للبحث عن اسم الحي المحدد: تدارت للجلسات العصرية الهادئة، أنزا لرياضة السورف وأمواج الصباح، وتالبرجت للتسوق والأكلات المحلية الأصيلة.',
        bodyEn:
          'People rarely search broadly for a whole city anymore. Travelers and locals now query exact neighborhoods: Taddart for modern sunset terraces, Anza for Atlantic surf mornings, and Talborjt for walkable markets and authentic local dining.',
      },
      {
        headingAr: 'أبرز أحياء أكادير وما يميز كل منها',
        headingEn: 'Key Agadir Districts at a Glance',
        bodyAr:
          'يجمع حي تدارت بين الشوارع الواسعة والمقاهي الحديثة القريبة من المحاور الرئيسية، بينما يقدم حي أنزا طابعاً ساحلياً ملهماً لعشاق البحر والهدوء. أما الحي المحمدي والداخلة والسلام فهي أحياء نابضة بالحياة وتناسب العائلات والشباب الباحثين عن خدمات قريبة وأسعار متوازنة.',
        bodyEn:
          'Taddart blends wide boulevards with contemporary coffee spots. Anza delivers raw coastal energy for surfers and morning walkers. Meanwhile Hay Mohammadi, Dakhla, and Salam offer lively everyday amenities, bakeries, and balanced living for families.',
      },
      {
        headingAr: 'كيف تستخدم الريلز المحلية لاكتشاف الأماكن الموثوقة؟',
        headingEn: 'Using Short Reels & Polls to Vet Local Spots',
        bodyAr:
          'الفيديو القصير مع الاستطلاع التفاعلي يكشف لك الصورة الحقيقية للمكان خلال ثوانٍ: مستوى الازدحام، الإضاءة، جودة الخدمة، وأفضل أوقات الزيارة من تجربة سكان الحي أنفسهم وليس من إعلانات جامدة.',
        bodyEn:
          'Short vertical clips paired with live neighborhood polls show how a place actually feels — lighting, crowd flow, peak hours, and honest local preferences — far faster than static listings.',
      },
    ],
  },
  {
    id: 'art-cpa-marketing',
    slug: 'local-reels-cpa-marketing-strategy',
    category: 'marketing',
    titleAr: 'استراتيجية التسويق بالعمولة و CPA عبر الفيديوهات القصيرة المستهدفة جغرافياً',
    titleEn: 'Hyper-Local CPA & Affiliate Marketing Strategy Using Short Reels',
    excerptAr:
      'تعلم كيف تحوّل المشاهدات المحلية إلى نقرات عالية التحويل باستخدام البانر الترويجي والاستطلاعات التفاعلية دون ميزانيات إعلانية ضخمة.',
    excerptEn:
      'Turn targeted local video views into measurable offer clicks with interactive polls and contextual promo banners instead of intrusive ads.',
    coverUrl: '/src/assets/images/seo_marketing_guide_1797796773341.jpg',
    authorName: 'حسام المهدي',
    readTimeMinutes: 7,
    publishedAt: '2026-12-10',
    keywords: ['CPA', 'التسويق الرقمي', 'الريلز', 'معدل التحويل', 'Affiliate', 'SEO'],
    sections: [
      {
        headingAr: 'قوة الاستهداف حسب الدولة والمدينة والحي',
        headingEn: 'The Conversion Lift of 3-Level Geographic Targeting',
        bodyAr:
          'العرض العام الذي يظهر للجميع يحقق عادة معدل نقر منخفضاً. عندما يرتبط الفيديو بمدينة وحي محدد مثل المعاريف في الدار البيضاء أو جيليز في مراكش، يرتفع شعور المشاهد بالصلة المباشرة وتتضاعف احتمالية التفاعل مع البانر الترويجي المرفق.',
        bodyEn:
          'Generic offers blend into noise. Pairing a short video directly with Maarif in Casablanca or Gueliz in Marrakech anchors relevance instantly, lifting engagement and click-through rates on attached promo cards.',
      },
      {
        headingAr: 'الاستطلاعات التفاعلية كجسر للتحويل',
        headingEn: 'Using Interactive Polls as a Micro-Commitment Funnel',
        bodyAr:
          'بدلاً من دفع المشاهد مباشرة نحو رابط خارجي، ابدأ بسؤال سريع داخل الاستطلاع التفاعلي. بمجرد مشاركة الزائر برأيه ومشاهدة النتائج الحية، يصبح أكثر استعداداً لاستكشاف العرض المرفق أو مشاركة الفيديو مع أصدقائه.',
        bodyEn:
          'Instead of pushing viewers straight to an outbound link, ask a quick two- or three-option poll first. That small vote builds momentum and makes readers far more likely to check the featured offer or share the clip.',
      },
      {
        headingAr: 'قياس النقرات وتحسين العنوان الترويجي',
        headingEn: 'Tracking Live Clicks & Optimizing Banner Copy',
        bodyAr:
          'راقب عداد النقرات على كل بانر بانتظام واختبر صيغاً واضحة ومباشرة تتضمن قيمة ملموسة (مثل نسبة الخصم أو الميزة الفورية) بدلاً من العبارات الغامضة مثل "اضغط هنا".',
        bodyEn:
          'Monitor live click counts per offer and replace vague CTAs with concrete value — clear percentage savings, morning combos, or verified guides — so every visitor knows why the link is worth tapping.',
      },
    ],
  },
  {
    id: 'art-seo-reels-creators',
    slug: 'rank-short-videos-on-google-seo-checklist',
    category: 'creators',
    titleAr: 'كيف تجعل فيديوهات الريلز والمقالات المحلية تتصدر نتائج بحث جوجل؟',
    titleEn: 'SEO Checklist: Ranking Local Short Videos & Guides on Google',
    excerptAr:
      'قائمة تطبيقية لصنّاع المحتوى حول كتابة العناوين الدلالية وبيانات Schema.org ومشاركة الروابط لزيادة الزيارات المجانية.',
    excerptEn:
      'A practical checklist covering semantic headings, structured data, meta descriptions, and viral sharing links to compound organic search traffic.',
    authorName: 'سارة بنجلون',
    readTimeMinutes: 5,
    publishedAt: '2026-12-08',
    keywords: ['تحسين محركات البحث', 'SEO', 'صناعة المحتوى', 'Schema.org', 'زيارات جوجل'],
    sections: [
      {
        headingAr: 'بنية HTML الدلالية: H1 و H2 ومقالات منظمة',
        headingEn: 'Semantic HTML Structure That Search Engines Understand',
        bodyAr:
          'تأكد من أن كل صفحة دليل أو شرح تحتوي على وسم article واضح، وعنوان رئيسي واحد H1 يعبر عن نية الباحث بدقة، وعناوين فرعية H2 تجيب عن الأسئلة الشائعة مباشرة بصياغة طبيعية باللغتين العربية والإنجليزية.',
        bodyEn:
          'Every guide page should wrap core prose in an article element, feature a single descriptive H1 matching user intent, and break answers into scannable H2 sections with crisp natural phrasing.',
      },
      {
        headingAr: 'الروابط القابلة للمشاركة وبطاقات OpenGraph',
        headingEn: 'Shareable URLs & OpenGraph Previews for Social Virality',
        bodyAr:
          'عندما ينسخ المستخدم رابط فيديو أو مقال ويرسله عبر واتساب أو منصة X، تحدد وسوم OpenGraph والعنوان الديناميكي شكل البطاقة ونسبة النقر عليها. احرص على أن يبقى الوصف بين 120 و160 حرفاً.',
        bodyEn:
          'When viewers drop links into WhatsApp or X, dynamic titles and OpenGraph descriptions control how compelling the preview card looks. Keep descriptions tight between 120 and 160 characters for clean snippet display.',
      },
      {
        headingAr: 'تحديث المحتوى المحلي باستمرار',
        headingEn: 'Freshness & Community Signals Drive Return Traffic',
        bodyAr:
          'إضافة مقالات جديدة عن الأحياء الصاعدة وتحديث قوائم الأماكن والمطاعم بانتظام يمنح موقعك إشارات حداثة قوية، ويحفز الزوار على العودة ومشاركة الروابط تلقائياً.',
        bodyEn:
          'Publishing fresh neighborhood guides and keeping recommendations current sends clear freshness signals while encouraging locals to bookmark and circulate your links organically.',
      },
    ],
  },
];

export const SEED_ESCROW_ROOMS: Record<string, EscrowRoom> = {
  'reel-taddart-01': {
    reelId: 'reel-taddart-01',
    status: 1,
    updatedAt: '2026-12-20T10:30:00Z',
    messages: [
      {
        id: 'esc-sys-1',
        senderRole: 'system',
        senderName: 'HotDeals • هميزات',
        text: 'تم فتح غرفة الوساطة الثلاثية لهذه الصفقة. يُرجى تحويل المبلغ إلى حساب الأدمن المعتمد وإرفاق صورة الإيصال (CashPlus / تحويل بنكي).',
        createdAt: '10:20',
      },
      {
        id: 'esc-buyer-1',
        senderRole: 'buyer',
        senderName: 'ياسين أمزيل (المشتري)',
        text: 'السلام عليكم، أنا مهتم بالعرض بقيمة 450 درهم. هل لا يزال متاحاً اليوم عبر وسيط الأدمن؟',
        createdAt: '10:24',
      },
      {
        id: 'esc-seller-1',
        senderRole: 'seller',
        senderName: 'أمين السوسي (البائع)',
        text: 'وعليكم السلام مرحباً! نعم العرض متاح وجاهز للتسليم الفوري فور تأكيد الأدمن استلام المبلغ.',
        createdAt: '10:26',
      },
      {
        id: 'esc-admin-1',
        senderRole: 'admin',
        senderName: 'الأدمن الوسيط 🛡️',
        text: 'أهلاً بكما في غرفة وساطة HotDeals. تفضل بإرفاق صورة وصل الدفع هنا وسأقوم بتأمين المبلغ وتغيير حالة الصفقة فوراً.',
        createdAt: '10:30',
      },
    ],
  },
};

