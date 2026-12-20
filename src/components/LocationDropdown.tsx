import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { Language } from '../types';
import { getText } from '../data/translations';

export interface DropdownOption {
  id: string;
  label: string;
  prefix?: string;
}

interface LocationDropdownProps {
  label: string;
  placeholder: string;
  allLabel: string;
  value: string | null;
  options: DropdownOption[];
  disabled?: boolean;
  disabledHint?: string;
  lang: Language;
  onChange: (value: string | null) => void;
}

export function LocationDropdown({
  label,
  placeholder,
  allLabel,
  value,
  options,
  disabled = false,
  disabledHint,
  lang,
  onChange,
}: LocationDropdownProps) {
  const t = getText(lang);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [alignEnd, setAlignEnd] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.id === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.prefix && opt.prefix.toLowerCase().includes(q))
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }

    // Clamp desktop dropdown strictly inside viewport in both RTL & LTR
    if (containerRef.current && window.innerWidth >= 768) {
      const rect = containerRef.current.getBoundingClientRect();
      const panelWidth = 264;
      const isRtl = lang === 'ar';
      if (isRtl) {
        setAlignEnd(rect.right - panelWidth < 12);
      } else {
        setAlignEnd(rect.left + panelWidth > window.innerWidth - 12);
      }
    }

    const timer = window.setTimeout(() => {
      if (window.innerWidth >= 768) {
        searchInputRef.current?.focus();
      }
    }, 60);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    const handleOutside = (e: MouseEvent) => {
      if (
        window.innerWidth >= 768 &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [open, lang]);

  const handleSelect = (nextValue: string | null) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1 sm:flex-initial">
      <button
        type="button"
        disabled={disabled}
        title={disabled ? disabledHint : label}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full sm:w-auto sm:min-w-[140px] max-w-[200px] h-9 md:h-10 px-3 rounded-xl border text-xs md:text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 ${
          disabled
            ? 'bg-zinc-900/40 border-white/5 text-zinc-500 cursor-not-allowed'
            : value
            ? 'bg-rose-500/12 border-rose-500/40 text-white hover:bg-rose-500/18'
            : 'bg-zinc-900/80 border-white/10 text-zinc-200 hover:bg-zinc-800/90 hover:border-white/20'
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="truncate flex items-center gap-1.5">
          {selectedOption?.prefix && <span className="shrink-0">{selectedOption.prefix}</span>}
          <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-zinc-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Desktop popover menu */}
      {open && (
        <div
          role="listbox"
          aria-label={label}
          className={`hidden md:block absolute top-full mt-2 w-[264px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#131317] border border-white/12 shadow-2xl z-[90] overflow-hidden animate-fade-in ${
            alignEnd ? 'end-0' : 'start-0'
          }`}
        >
          <div className="p-2 border-b border-white/8">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute start-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.location.searchPlaceholder}
                className="w-full h-8 ps-8 pe-7 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500/60"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute end-2 text-zinc-400 hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto scrollbar-thin p-1.5 space-y-0.5">
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className={`w-full px-3 py-2 rounded-lg text-start text-xs font-medium flex items-center justify-between transition-colors ${
                value === null
                  ? 'bg-rose-500/15 text-rose-200'
                  : 'text-zinc-300 hover:bg-white/6 hover:text-white'
              }`}
            >
              <span>{allLabel}</span>
              {value === null && <Check className="w-3.5 h-3.5 text-rose-400" />}
            </button>

            {filteredOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelect(opt.id)}
                className={`w-full px-3 py-2 rounded-lg text-start text-xs font-medium flex items-center justify-between transition-colors ${
                  value === opt.id
                    ? 'bg-rose-500/15 text-rose-200'
                    : 'text-zinc-200 hover:bg-white/6 hover:text-white'
                }`}
              >
                <span className="truncate flex items-center gap-2">
                  {opt.prefix && <span>{opt.prefix}</span>}
                  <span className="truncate">{opt.label}</span>
                </span>
                {value === opt.id && <Check className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
              </button>
            ))}

            {filteredOptions.length === 0 && (
              <p className="px-3 py-4 text-center text-xs text-zinc-500">
                {t.location.noMatches}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Mobile slide-up bottom sheet */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-[110] flex flex-col justify-end bg-black/65 backdrop-blur-sm animate-fade-in"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-h-[75vh] bg-[#121216] border-t border-white/12 rounded-t-3xl flex flex-col overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-3 pb-2 px-5 flex items-center justify-between border-b border-white/8">
              <div>
                <div className="w-10 h-1 bg-zinc-700 rounded-full mx-auto mb-3 sm:hidden" />
                <h3 className="text-base font-bold text-white">{label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-9 h-9 rounded-full bg-white/8 flex items-center justify-center text-zinc-300"
                aria-label={t.share.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-white/8">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-zinc-400 absolute start-3 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.location.searchPlaceholder}
                  className="w-full h-11 ps-10 pe-9 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500/60"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute end-3 text-zinc-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 pb-6 space-y-1">
              <button
                type="button"
                onClick={() => handleSelect(null)}
                className={`w-full min-h-[48px] px-4 rounded-xl text-start text-sm font-medium flex items-center justify-between ${
                  value === null ? 'bg-rose-500/18 text-rose-200' : 'text-zinc-200 active:bg-white/10'
                }`}
              >
                <span>{allLabel}</span>
                {value === null && <Check className="w-4 h-4 text-rose-400" />}
              </button>

              {filteredOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelect(opt.id)}
                  className={`w-full min-h-[48px] px-4 rounded-xl text-start text-sm font-medium flex items-center justify-between ${
                    value === opt.id
                      ? 'bg-rose-500/18 text-rose-200'
                      : 'text-zinc-200 active:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {opt.prefix && <span className="text-base">{opt.prefix}</span>}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {value === opt.id && <Check className="w-4 h-4 text-rose-400 shrink-0" />}
                </button>
              ))}

              {filteredOptions.length === 0 && (
                <p className="py-8 text-center text-sm text-zinc-500">{t.location.noMatches}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
