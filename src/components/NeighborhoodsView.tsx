import { useMemo, useState } from 'react';
import { ArrowUpRight, MapPin, Search } from 'lucide-react';
import { COUNTRIES } from '../data/locations';
import { getText } from '../data/translations';
import { Language, LocationFilter, Reel } from '../types';

interface NeighborhoodsViewProps {
  reels: Reel[];
  lang: Language;
  onSelectLocation: (filter: LocationFilter) => void;
}

export function NeighborhoodsView({
  reels,
  lang,
  onSelectLocation,
}: NeighborhoodsViewProps) {
  const t = getText(lang);
  const [selectedCountryId, setSelectedCountryId] = useState<string>('all');
  const [query, setQuery] = useState('');

  const reelCountByKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reels) {
      const key = `${r.countryId}:${r.cityId}:${r.neighborhoodId}`;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [reels]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COUNTRIES.filter((c) => selectedCountryId === 'all' || c.id === selectedCountryId)
      .map((country) => {
        const cities = country.cities
          .map((city) => {
            const cityMatch =
              !q ||
              city.nameAr.toLowerCase().includes(q) ||
              city.nameEn.toLowerCase().includes(q) ||
              country.nameAr.toLowerCase().includes(q) ||
              country.nameEn.toLowerCase().includes(q);
            const neighborhoods = city.neighborhoods.filter(
              (n) =>
                cityMatch ||
                n.nameAr.toLowerCase().includes(q) ||
                n.nameEn.toLowerCase().includes(q)
            );
            return { ...city, neighborhoods };
          })
          .filter((city) => city.neighborhoods.length > 0);
        return { ...country, cities };
      })
      .filter((country) => country.cities.length > 0);
  }, [selectedCountryId, query]);

  return (
    <div className="w-full max-w-full md:max-w-6xl mx-auto px-4 md:px-8 pt-4 md:py-10 pb-24 md:pb-12 space-y-6 md:space-y-8 box-border overflow-x-hidden">
      <header className="w-full min-w-0 space-y-4">
        <div className="min-w-0 w-full space-y-2 max-w-2xl">
          <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-white break-words [text-wrap:balance]">
            {t.neighborhoods.title}
          </h1>
          <p className="w-full min-w-0 text-sm md:text-base text-zinc-400 leading-relaxed break-words">
            {t.neighborhoods.subtitle}
          </p>
        </div>

        <div className="w-full min-w-0 flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <div className="relative w-full min-w-0 flex-1 sm:max-w-md">
            <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.neighborhoods.searchPlaceholder}
              className="w-full max-w-full h-11 ps-10 pe-4 rounded-xl bg-zinc-900/90 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500/60 box-border"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full max-w-full min-w-0 pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setSelectedCountryId('all')}
              className={`h-10 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedCountryId === 'all'
                  ? 'bg-white text-zinc-950'
                  : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
              }`}
            >
              {t.neighborhoods.allRegions}
            </button>
            {COUNTRIES.map((country) => (
              <button
                key={country.id}
                type="button"
                onClick={() => setSelectedCountryId(country.id)}
                className={`h-10 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
                  selectedCountryId === country.id
                    ? 'bg-white text-zinc-950'
                    : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
                }`}
              >
                <span>{country.flag}</span>
                <span>{lang === 'ar' ? country.nameAr : country.nameEn}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {filteredCountries.length === 0 ? (
        <div className="w-full py-16 text-center text-sm text-zinc-400">
          {t.neighborhoods.noResults}
        </div>
      ) : (
        <div className="w-full max-w-full min-w-0 space-y-10">
          {filteredCountries.map((country) => (
            <section key={country.id} className="w-full max-w-full min-w-0 space-y-6">
              <div className="w-full min-w-0 flex items-center gap-2.5 pb-2 border-b border-white/8">
                <span className="text-xl shrink-0">{country.flag}</span>
                <h2 className="text-lg md:text-xl font-bold text-white truncate min-w-0">
                  {lang === 'ar' ? country.nameAr : country.nameEn}
                </h2>
              </div>

              <div className="w-full max-w-full min-w-0 space-y-6">
                {country.cities.map((city) => (
                  <div key={city.id} className="w-full max-w-full min-w-0 space-y-3">
                    <div className="w-full min-w-0 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2 min-w-0">
                        <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                        <span className="truncate">{lang === 'ar' ? city.nameAr : city.nameEn}</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          onSelectLocation({
                            countryId: country.id,
                            cityId: city.id,
                            neighborhoodId: null,
                          })
                        }
                        className="text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors shrink-0 whitespace-nowrap"
                      >
                        {t.neighborhoods.exploreBtn}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full max-w-full min-w-0">
                      {city.neighborhoods.map((neighborhood) => {
                        const count =
                          reelCountByKey.get(`${country.id}:${city.id}:${neighborhood.id}`) ?? 0;
                        return (
                          <button
                            key={neighborhood.id}
                            type="button"
                            onClick={() =>
                              onSelectLocation({
                                countryId: country.id,
                                cityId: city.id,
                                neighborhoodId: neighborhood.id,
                              })
                            }
                            className={`group w-full max-w-full min-w-0 box-border rounded-2xl p-4 text-start border transition-colors flex flex-col justify-between gap-2 min-h-[84px] ${
                              count > 0
                                ? 'bg-zinc-900/90 border-amber-500/30 hover:border-amber-400/60'
                                : 'bg-zinc-900/45 border-white/8 hover:bg-zinc-900/80 hover:border-white/18'
                            }`}
                          >
                            <div className="w-full min-w-0 flex items-start justify-between gap-2">
                              <span className="min-w-0 flex-1 text-sm font-bold text-white group-hover:text-amber-200 transition-colors break-words">
                                {lang === 'ar' ? neighborhood.nameAr : neighborhood.nameEn}
                              </span>
                              <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-white shrink-0 rtl:-scale-x-100 transition-colors" />
                            </div>
                            <span
                              className={`w-full min-w-0 text-xs tabular-nums break-words ${
                                count > 0 ? 'text-amber-300 font-semibold' : 'text-zinc-500'
                              }`}
                            >
                              {count} {t.neighborhoods.videosCount}
                              {count > 0 ? ` · ${t.neighborhoods.activeHighlight}` : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
