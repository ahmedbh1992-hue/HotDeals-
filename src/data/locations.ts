import { Country, Language, LocationFilter } from '../types';

export const COUNTRIES: Country[] = [
  {
    id: 'ma',
    flag: '🇲🇦',
    nameAr: 'المغرب',
    nameEn: 'Morocco',
    cities: [
      {
        id: 'agadir',
        nameAr: 'أكادير',
        nameEn: 'Agadir',
        neighborhoods: [
          { id: 'anza', nameAr: 'أنزا', nameEn: 'Anza' },
          { id: 'taddart', nameAr: 'تدارت', nameEn: 'Taddart' },
          { id: 'talborjt', nameAr: 'تالبرجت', nameEn: 'Talborjt' },
          { id: 'hay-mohammadi', nameAr: 'الحي المحمدي', nameEn: 'Hay Mohammadi' },
          { id: 'dakhla', nameAr: 'الداخلة', nameEn: 'Dakhla' },
          { id: 'salam', nameAr: 'السلام', nameEn: 'Salam' },
          { id: 'bensergao', nameAr: 'بنسركاو', nameEn: 'Bensergao' },
          { id: 'tikiouine', nameAr: 'تيكيوين', nameEn: 'Tikiouine' },
          { id: 'aourir', nameAr: 'أورير', nameEn: 'Aourir' },
          { id: 'inezgane', nameAr: 'إنزكان', nameEn: 'Inezgane' },
          { id: 'ait-melloul', nameAr: 'أيت ملول', nameEn: 'Ait Melloul' },
        ],
      },
      {
        id: 'casablanca',
        nameAr: 'الدار البيضاء',
        nameEn: 'Casablanca',
        neighborhoods: [
          { id: 'maarif', nameAr: 'المعاريف', nameEn: 'Maarif' },
          { id: 'anfa', nameAr: 'أنفا', nameEn: 'Anfa' },
          { id: 'ain-sebaa', nameAr: 'عين السبع', nameEn: 'Ain Sebaa' },
          { id: 'sidi-bernoussi', nameAr: 'سيدي البرنوصي', nameEn: 'Sidi Bernoussi' },
          { id: 'hay-hassani', nameAr: 'الحي الحسني', nameEn: 'Hay Hassani' },
        ],
      },
      {
        id: 'marrakech',
        nameAr: 'مراكش',
        nameEn: 'Marrakech',
        neighborhoods: [
          { id: 'gueliz', nameAr: 'جيليز', nameEn: 'Gueliz' },
          { id: 'medina', nameAr: 'المدينة القديمة', nameEn: 'Medina' },
          { id: 'menara', nameAr: 'المنارة', nameEn: 'Menara' },
          { id: 'sidi-youssef', nameAr: 'سيدي يوسف بن علي', nameEn: 'Sidi Youssef Ben Ali' },
        ],
      },
      {
        id: 'rabat',
        nameAr: 'الرباط',
        nameEn: 'Rabat',
        neighborhoods: [
          { id: 'agdal', nameAr: 'أكدال', nameEn: 'Agdal' },
          { id: 'hassan', nameAr: 'حسان', nameEn: 'Hassan' },
          { id: 'hay-riad', nameAr: 'حي الرياض', nameEn: 'Hay Riad' },
          { id: 'yacoub-el-mansour', nameAr: 'يعقوب المنصور', nameEn: 'Yacoub El Mansour' },
        ],
      },
    ],
  },
  {
    id: 'sa',
    flag: '🇸🇦',
    nameAr: 'السعودية',
    nameEn: 'Saudi Arabia',
    cities: [
      {
        id: 'riyadh',
        nameAr: 'الرياض',
        nameEn: 'Riyadh',
        neighborhoods: [
          { id: 'olaya', nameAr: 'العليا', nameEn: 'Al Olaya' },
          { id: 'hittin', nameAr: 'حطين', nameEn: 'Hittin' },
          { id: 'al-malqa', nameAr: 'الملقا', nameEn: 'Al Malqa' },
          { id: 'al-nakheel', nameAr: 'النخيل', nameEn: 'Al Nakheel' },
        ],
      },
      {
        id: 'jeddah',
        nameAr: 'جدة',
        nameEn: 'Jeddah',
        neighborhoods: [
          { id: 'al-hamra', nameAr: 'الحمراء', nameEn: 'Al Hamra' },
          { id: 'al-balad', nameAr: 'البلد', nameEn: 'Al Balad' },
          { id: 'obhur', nameAr: 'أبحر', nameEn: 'Obhur' },
        ],
      },
    ],
  },
  {
    id: 'ae',
    flag: '🇦🇪',
    nameAr: 'الإمارات',
    nameEn: 'UAE',
    cities: [
      {
        id: 'dubai',
        nameAr: 'دبي',
        nameEn: 'Dubai',
        neighborhoods: [
          { id: 'downtown', nameAr: 'وسط المدينة', nameEn: 'Downtown' },
          { id: 'marina', nameAr: 'دبي مارينا', nameEn: 'Dubai Marina' },
          { id: 'jbr', nameAr: 'جميرا بيتش', nameEn: 'JBR' },
          { id: 'alserkal', nameAr: 'القوز', nameEn: 'Al Quoz' },
        ],
      },
      {
        id: 'abudhabi',
        nameAr: 'أبوظبي',
        nameEn: 'Abu Dhabi',
        neighborhoods: [
          { id: 'saadiyat', nameAr: 'السعديات', nameEn: 'Saadiyat Island' },
          { id: 'corniche', nameAr: 'الكورنيش', nameEn: 'Corniche' },
          { id: 'yas', nameAr: 'جزيرة ياس', nameEn: 'Yas Island' },
        ],
      },
    ],
  },
  {
    id: 'eg',
    flag: '🇪🇬',
    nameAr: 'مصر',
    nameEn: 'Egypt',
    cities: [
      {
        id: 'cairo',
        nameAr: 'القاهرة',
        nameEn: 'Cairo',
        neighborhoods: [
          { id: 'zamalek', nameAr: 'الزمالك', nameEn: 'Zamalek' },
          { id: 'maadi', nameAr: 'المعادي', nameEn: 'Maadi' },
          { id: 'heliopolis', nameAr: 'مصر الجديدة', nameEn: 'Heliopolis' },
          { id: 'new-cairo', nameAr: 'التجمع الخامس', nameEn: 'New Cairo' },
        ],
      },
      {
        id: 'alexandria',
        nameAr: 'الإسكندرية',
        nameEn: 'Alexandria',
        neighborhoods: [
          { id: 'smouha', nameAr: 'سموحة', nameEn: 'Smouha' },
          { id: 'stanley', nameAr: 'ستانلي', nameEn: 'Stanley' },
          { id: 'gleem', nameAr: 'جليم', nameEn: 'Gleem' },
        ],
      },
    ],
  },
  {
    id: 'us',
    flag: '🇺🇸',
    nameAr: 'الولايات المتحدة',
    nameEn: 'United States',
    cities: [
      {
        id: 'nyc',
        nameAr: 'نيويورك',
        nameEn: 'New York',
        neighborhoods: [
          { id: 'soho', nameAr: 'سوهو', nameEn: 'SoHo' },
          { id: 'williamsburg', nameAr: 'ويليامزبرغ', nameEn: 'Williamsburg' },
          { id: 'astoria', nameAr: 'أستوريا', nameEn: 'Astoria' },
        ],
      },
      {
        id: 'la',
        nameAr: 'لوس أنجلوس',
        nameEn: 'Los Angeles',
        neighborhoods: [
          { id: 'venice', nameAr: 'فينيس بيتش', nameEn: 'Venice Beach' },
          { id: 'silver-lake', nameAr: 'سيلفر ليك', nameEn: 'Silver Lake' },
        ],
      },
    ],
  },
];

export function resolveLocationNames(
  countryId: string,
  cityId: string,
  neighborhoodId: string,
  lang: Language
) {
  const country = COUNTRIES.find((c) => c.id === countryId);
  const city = country?.cities.find((c) => c.id === cityId);
  const neighborhood = city?.neighborhoods.find((n) => n.id === neighborhoodId);

  return {
    flag: country?.flag ?? '📍',
    country: country ? (lang === 'ar' ? country.nameAr : country.nameEn) : countryId,
    city: city ? (lang === 'ar' ? city.nameAr : city.nameEn) : cityId,
    neighborhood: neighborhood
      ? lang === 'ar'
        ? neighborhood.nameAr
        : neighborhood.nameEn
      : neighborhoodId,
  };
}

export function formatLocationBreadcrumb(
  countryId: string,
  cityId: string,
  neighborhoodId: string,
  lang: Language
): string {
  const { flag, country, city, neighborhood } = resolveLocationNames(
    countryId,
    cityId,
    neighborhoodId,
    lang
  );
  return `${flag} ${country} • ${city} • ${neighborhood}`;
}

export function matchesLocationFilter(
  item: { countryId: string; cityId: string; neighborhoodId: string },
  filter: LocationFilter
): boolean {
  if (filter.countryId && item.countryId !== filter.countryId) return false;
  if (filter.cityId && item.cityId !== filter.cityId) return false;
  if (filter.neighborhoodId && item.neighborhoodId !== filter.neighborhoodId) return false;
  return true;
}
