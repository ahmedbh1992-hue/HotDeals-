import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Plus,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { getText } from '../data/translations';
import { ArticleCategory, Language, SeoArticle } from '../types';
import { injectJsonLd } from '../utils/seo';

interface SeoGuidesViewProps {
  articles: SeoArticle[];
  lang: Language;
  activeArticleId: string | null;
  authorDefaultName: string;
  onSelectArticle: (id: string | null) => void;
  onAddArticle: (article: SeoArticle) => void;
  onShareArticle: (article: SeoArticle) => void;
}

export function SeoGuidesView({
  articles,
  lang,
  activeArticleId,
  authorDefaultName,
  onSelectArticle,
  onAddArticle,
  onShareArticle,
}: SeoGuidesViewProps) {
  const t = getText(lang);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ArticleCategory | 'all'>('all');
  const [showComposer, setShowComposer] = useState(false);

  // Composer state
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [category, setCategory] = useState<ArticleCategory>('local');
  const [excerpt, setExcerpt] = useState('');
  const [heading, setHeading] = useState('');
  const [body, setBody] = useState('');
  const [keywords, setKeywords] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const activeArticle = useMemo(
    () => articles.find((a) => a.id === activeArticleId) ?? null,
    [articles, activeArticleId]
  );

  // Inject BlogPosting structured data when reading an article
  useEffect(() => {
    if (!activeArticle) {
      injectJsonLd('article-jsonld', null);
      return;
    }

    injectJsonLd('article-jsonld', {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: lang === 'ar' ? activeArticle.titleAr : activeArticle.titleEn,
      description: lang === 'ar' ? activeArticle.excerptAr : activeArticle.excerptEn,
      inLanguage: lang,
      datePublished: activeArticle.publishedAt,
      keywords: activeArticle.keywords.join(', '),
      author: {
        '@type': 'Person',
        name: activeArticle.authorName,
      },
    });

    return () => injectJsonLd('article-jsonld', null);
  }, [activeArticle, lang]);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.titleAr.toLowerCase().includes(q) ||
        a.titleEn.toLowerCase().includes(q) ||
        a.excerptAr.toLowerCase().includes(q) ||
        a.excerptEn.toLowerCase().includes(q) ||
        a.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [articles, categoryFilter, query]);

  const getCategoryLabel = (cat: ArticleCategory) => {
    if (cat === 'local') return t.guides.catLocal;
    if (cat === 'marketing') return t.guides.catMarketing;
    return t.guides.catCreators;
  };

  const handlePublish = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = (titleAr.trim() || titleEn.trim());
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
      setFormError(t.guides.requiredError);
      return;
    }

    const finalTitleAr = titleAr.trim() || cleanTitle;
    const finalTitleEn = titleEn.trim() || cleanTitle;
    const finalExcerpt =
      excerpt.trim() || cleanBody.slice(0, 145) + (cleanBody.length > 145 ? '…' : '');
    const slug = finalTitleEn
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-') || `guide-${Date.now()}`;

    const newArticle: SeoArticle = {
      id: `art-${Date.now()}`,
      slug,
      category,
      titleAr: finalTitleAr,
      titleEn: finalTitleEn,
      excerptAr: finalExcerpt,
      excerptEn: finalExcerpt,
      authorName: authorDefaultName,
      readTimeMinutes: Math.max(2, Math.round(cleanBody.split(/\s+/).length / 120)),
      publishedAt: new Date().toISOString().slice(0, 10),
      keywords: keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
      sections: [
        {
          headingAr: heading.trim() || finalTitleAr,
          headingEn: heading.trim() || finalTitleEn,
          bodyAr: cleanBody,
          bodyEn: cleanBody,
        },
      ],
      isUserCreated: true,
    };

    onAddArticle(newArticle);
    setTitleAr('');
    setTitleEn('');
    setExcerpt('');
    setHeading('');
    setBody('');
    setKeywords('');
    setFormError(null);
    setShowComposer(false);
    onSelectArticle(newArticle.id);
  };

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  if (activeArticle) {
    return (
      <div className="w-full max-w-full md:max-w-3xl mx-auto px-4 md:px-8 pt-4 md:py-10 pb-24 md:pb-16 box-border overflow-x-hidden">
        <div className="w-full min-w-0 flex flex-wrap items-center justify-between gap-3 mb-8">
          <button
            type="button"
            onClick={() => onSelectArticle(null)}
            className="h-10 px-3.5 rounded-xl bg-white/6 hover:bg-white/12 text-sm font-medium text-zinc-200 flex items-center gap-2 transition-colors shrink-0"
          >
            <BackIcon className="w-4 h-4 shrink-0" />
            <span>{t.guides.backToList}</span>
          </button>

          <button
            type="button"
            onClick={() => onShareArticle(activeArticle)}
            className="h-10 px-4 rounded-xl gradient-cta text-white text-xs sm:text-sm font-bold flex items-center gap-2 hover:brightness-110 transition shrink-0"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>{t.guides.shareArticle}</span>
          </button>
        </div>

        <article className="w-full min-w-0 space-y-8">
          <header className="w-full min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="text-amber-300 font-semibold">
                {getCategoryLabel(activeArticle.category)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activeArticle.publishedAt}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {activeArticle.readTimeMinutes} {t.guides.minRead}
              </span>
              <span aria-hidden="true">·</span>
              <span className="break-words">{activeArticle.authorName}</span>
            </div>

            <h1 className="text-2xl md:text-4xl font-extrabold text-white leading-tight break-words [text-wrap:balance]">
              {lang === 'ar' ? activeArticle.titleAr : activeArticle.titleEn}
            </h1>

            <p className="text-base md:text-lg text-zinc-300 leading-relaxed break-words">
              {lang === 'ar' ? activeArticle.excerptAr : activeArticle.excerptEn}
            </p>
          </header>

          {activeArticle.coverUrl && (
            <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden bg-zinc-900 border border-white/10">
              <img
                src={activeArticle.coverUrl}
                alt={lang === 'ar' ? activeArticle.titleAr : activeArticle.titleEn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover block"
              />
            </div>
          )}

          <div className="w-full min-w-0 space-y-8 pt-2">
            {activeArticle.sections.map((section, idx) => (
              <section key={idx} className="w-full min-w-0 space-y-3">
                <h2 className="text-xl md:text-2xl font-bold text-white leading-snug break-words">
                  {lang === 'ar' ? section.headingAr : section.headingEn}
                </h2>
                <p className="text-sm md:text-base text-zinc-300 leading-8 whitespace-pre-line break-words">
                  {lang === 'ar' ? section.bodyAr : section.bodyEn}
                </p>
              </section>
            ))}
          </div>

          {activeArticle.keywords.length > 0 && (
            <footer className="w-full min-w-0 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-zinc-400 break-words min-w-0 flex-1">
                {activeArticle.keywords.join(' · ')}
              </div>
              <button
                type="button"
                onClick={() => onShareArticle(activeArticle)}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 flex items-center gap-1.5 shrink-0"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t.guides.shareArticle}</span>
              </button>
            </footer>
          )}
        </article>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full md:max-w-6xl mx-auto px-4 md:px-8 pt-4 md:py-10 pb-24 md:pb-12 space-y-6 md:space-y-8 box-border overflow-x-hidden">
      <header className="w-full min-w-0 flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="min-w-0 w-full space-y-2 max-w-2xl">
          <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-white break-words [text-wrap:balance]">
            {t.guides.title}
          </h1>
          <p className="text-sm md:text-base text-zinc-400 leading-relaxed break-words">
            {t.guides.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowComposer(true)}
          className="h-11 px-5 rounded-xl gradient-cta text-white text-sm font-bold flex items-center justify-center gap-2 self-start md:self-auto hover:brightness-110 transition whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{t.guides.addArticle}</span>
        </button>
      </header>

      {/* Search & Category Filter */}
      <div className="w-full min-w-0 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative w-full min-w-0 flex-1 sm:max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.guides.searchPlaceholder}
            className="w-full max-w-full h-11 ps-10 pe-4 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500/60 box-border"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full max-w-full min-w-0 pb-1 sm:pb-0">
          {(
            [
              { id: 'all', label: t.guides.allCategories },
              { id: 'local', label: t.guides.catLocal },
              { id: 'marketing', label: t.guides.catMarketing },
              { id: 'creators', label: t.guides.catCreators },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`h-10 px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === tab.id
                  ? 'bg-white text-zinc-950'
                  : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="w-full py-16 text-center text-sm text-zinc-400">{t.guides.noResults}</div>
      ) : (
        <div className="w-full min-w-0 max-w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {filteredArticles.map((article) => (
            <article
              key={article.id}
              className="group w-full max-w-full min-w-0 box-border rounded-2xl bg-[#111114] border border-white/8 hover:border-white/20 overflow-hidden flex flex-col transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectArticle(article.id)}
                className="relative aspect-[16/9] w-full block bg-zinc-900 overflow-hidden text-start shrink-0"
              >
                {article.coverUrl ? (
                  <img
                    src={article.coverUrl}
                    alt={lang === 'ar' ? article.titleAr : article.titleEn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover block group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-rose-950/70 via-zinc-900 to-amber-950/50 p-6 flex flex-col justify-between">
                    <BookOpen className="w-7 h-7 text-amber-300/80" />
                    <span className="text-xs font-semibold text-zinc-300">
                      {getCategoryLabel(article.category)}
                    </span>
                  </div>
                )}
              </button>

              <div className="p-4 sm:p-5 min-w-0 w-full flex-1 flex flex-col gap-3 box-border">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 min-w-0">
                  <span className="text-amber-300 font-semibold">
                    {getCategoryLabel(article.category)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums shrink-0">
                    {article.readTimeMinutes} {t.guides.minRead}
                  </span>
                </div>

                <h2 className="w-full min-w-0 text-base md:text-lg font-bold text-white leading-snug break-words">
                  <button
                    type="button"
                    onClick={() => onSelectArticle(article.id)}
                    className="w-full text-start break-words hover:text-amber-200 transition-colors"
                  >
                    {lang === 'ar' ? article.titleAr : article.titleEn}
                  </button>
                </h2>

                <p className="w-full min-w-0 text-xs md:text-sm text-zinc-400 leading-relaxed line-clamp-3 break-words flex-1">
                  {lang === 'ar' ? article.excerptAr : article.excerptEn}
                </p>

                <div className="w-full min-w-0 pt-3 mt-auto border-t border-white/8 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectArticle(article.id)}
                    className="text-xs font-bold text-white hover:text-amber-300 transition-colors truncate min-w-0"
                  >
                    {t.guides.readArticle}
                  </button>
                  <button
                    type="button"
                    onClick={() => onShareArticle(article)}
                    aria-label={t.guides.shareArticle}
                    className="w-8 h-8 rounded-lg bg-white/6 hover:bg-white/14 flex items-center justify-center text-zinc-300 hover:text-white transition-colors shrink-0"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add Article Modal */}
      {showComposer && (
        <div
          className="fixed inset-0 z-[110] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowComposer(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] bg-[#121216] border border-white/12 rounded-2xl overflow-hidden flex flex-col animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between">
              <h2 className="text-base md:text-lg font-bold text-white">{t.guides.formTitle}</h2>
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                className="w-9 h-9 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublish} className="p-5 overflow-y-auto space-y-4 scrollbar-thin">
              {formError && (
                <p className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-zinc-300">
                    {t.guides.articleTitleAr}
                  </span>
                  <input
                    type="text"
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-zinc-300">
                    {t.guides.articleTitleEn}
                  </span>
                  <input
                    type="text"
                    dir="ltr"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </label>
              </div>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-zinc-300">
                  {t.guides.articleCategory}
                </span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ArticleCategory)}
                  className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500"
                >
                  <option value="local">{t.guides.catLocal}</option>
                  <option value="marketing">{t.guides.catMarketing}</option>
                  <option value="creators">{t.guides.catCreators}</option>
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-zinc-300">
                  {t.guides.articleExcerpt}
                </span>
                <input
                  type="text"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-zinc-300">
                  {t.guides.articleHeading}
                </span>
                <input
                  type="text"
                  value={heading}
                  onChange={(e) => setHeading(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-zinc-300">
                  {t.guides.articleBody}
                </span>
                <textarea
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full p-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500 resize-y"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-zinc-300">
                  {t.guides.articleKeywords}
                </span>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500"
                />
              </label>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  className="h-10 px-4 rounded-xl bg-white/8 text-sm font-semibold text-zinc-200 hover:bg-white/14"
                >
                  {t.guides.cancel}
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl gradient-cta text-white text-sm font-bold hover:brightness-110"
                >
                  {t.guides.publishArticle}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
