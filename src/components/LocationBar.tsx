import { useMemo } from 'react';
import { RotateCcw, Languages } from 'lucide-react';
import { COUNTRIES } from '../data/locations';
import { getText } from '../data/translations';
import { Language, LocationFilter } from '../types';
import { LocationDropdown } from './LocationDropdown';

interface LocationBarProps {
  lang: Language;
  filter: LocationFilter;
  totalCount: number;
  onChange: (next: LocationFilter) => void;
  onToggleLanguage: () => void;
  compactMobile?: boolean;
  hidden?: boolean;
}

export function LocationBar({
  lang,
  filter,
  totalCount,
  onChange,
  onToggleLanguage,
  compactMobile = false,
  hidden = false,
}: LocationBarProps) {
  const t = getText(lang);

  const countryOptions = useMemo(
    () =>
      COUNTRIES.map((c) => ({
        id: c.id,
        prefix: c.flag,
        label: lang === 'ar' ? c.nameAr : c.nameEn,
      })),
    [lang]
  );

  const selectedCountry = useMemo(
    () => COUNTRIES.find((c) => c.id === filter.countryId) ?? null,
    [filter.countryId]
  );

  const cityOptions = useMemo(() => {
    if (!selectedCountry) return [];
    return selectedCountry.cities.map((city) => ({
      id: city.id,
      label: lang === 'ar' ? city.nameAr : city.nameEn,
    }));
  }, [selectedCountry, lang]);

  const selectedCity = useMemo(
    () => selectedCountry?.cities.find((c) => c.id === filter.cityId) ?? null,
    [selectedCountry, filter.cityId]
  );

  const neighborhoodOptions = useMemo(() => {
    if (!selectedCity) return [];
    return selectedCity.neighborhoods.map((n) => ({
      id: n.id,
      label: lang === 'ar' ? n.nameAr : n.nameEn,
    }));
  }, [selectedCity, lang]);

  const hasFilter = Boolean(filter.countryId || filter.cityId || filter.neighborhoodId);

  return (
    <div
      aria-hidden={hidden}
      className={`z-40 w-full max-w-full transition-all duration-300 ${
        compactMobile
          ? 'fixed top-0 inset-x-0 md:sticky md:top-0 bg-gradient-to-b from-[#09090B]/95 via-[#09090B]/80 to-transparent md:from-[#09090B] md:via-[#09090B] md:to-[#09090B]/95 md:border-b md:border-white/8'
          : 'sticky top-0 bg-[#09090B]/92 backdrop-blur-xl border-b border-white/8'
      } ${hidden ? 'opacity-0 -translate-y-2 pointer-events-none' : 'opacity-100'}`}
    >
      <div className="w-full max-w-full px-2 md:px-6 py-2 md:py-3 flex items-center gap-1.5 md:gap-3 box-border">
        <div className="flex-1 min-w-0 flex items-center gap-1.5 sm:gap-2 overflow-x-auto md:overflow-visible no-scrollbar">
          <LocationDropdown
            label={t.location.country}
            placeholder={t.location.allCountries}
            allLabel={t.location.allCountries}
            value={filter.countryId}
            options={countryOptions}
            lang={lang}
            onChange={(countryId) =>
              onChange({
                countryId,
                cityId: null,
                neighborhoodId: null,
              })
            }
          />

          <LocationDropdown
            label={t.location.city}
            placeholder={t.location.allCities}
            allLabel={t.location.allCities}
            value={filter.cityId}
            options={cityOptions}
            disabled={!filter.countryId}
            disabledHint={t.location.selectCityFirst}
            lang={lang}
            onChange={(cityId) =>
              onChange({
                countryId: filter.countryId,
                cityId,
                neighborhoodId: null,
              })
            }
          />

          <LocationDropdown
            label={t.location.neighborhood}
            placeholder={t.location.allNeighborhoods}
            allLabel={t.location.allNeighborhoods}
            value={filter.neighborhoodId}
            options={neighborhoodOptions}
            disabled={!filter.cityId}
            disabledHint={t.location.selectNeighborhoodFirst}
            lang={lang}
            onChange={(neighborhoodId) =>
              onChange({
                ...filter,
                neighborhoodId,
              })
            }
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasFilter && (
            <button
              type="button"
              onClick={() =>
                onChange({ countryId: null, cityId: null, neighborhoodId: null })
              }
              title={t.location.reset}
              aria-label={t.location.reset}
              className="h-9 md:h-10 px-2.5 md:px-3 rounded-xl bg-white/8 hover:bg-white/14 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline">{t.location.reset}</span>
            </button>
          )}

          <span className="hidden md:inline-block text-xs text-zinc-400 tabular-nums whitespace-nowrap shrink-0">
            {totalCount} {t.location.results}
          </span>

          <button
            type="button"
            onClick={onToggleLanguage}
            title={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            className="md:hidden h-9 px-2.5 rounded-xl bg-zinc-900/90 border border-white/12 text-xs font-semibold text-white flex items-center gap-1 whitespace-nowrap shrink-0"
            aria-label="Switch language"
          >
            <Languages className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{t.nav.switchLang}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
