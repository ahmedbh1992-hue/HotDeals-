import { Language } from '../types';

function setMetaContent(selector: string, content: string) {
  const el = document.querySelector(selector);
  if (el) {
    el.setAttribute('content', content);
  }
}

export function applyDocumentSeo(params: {
  title: string;
  description: string;
  lang: Language;
  canonicalPath?: string;
}) {
  const { title, description, lang, canonicalPath } = params;

  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = title;

  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);

  const origin = window.location.origin;
  const fullUrl = canonicalPath
    ? `${origin}${canonicalPath}`
    : `${origin}${window.location.pathname}${window.location.search}`;
  setMetaContent('meta[property="og:url"]', fullUrl);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', fullUrl);
}

export function injectJsonLd(id: string, data: Record<string, unknown> | null) {
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }

  let script = existing as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function buildShareUrl(type: 'reel' | 'article', id: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  const param = type === 'reel' ? 'reel' : 'article';
  return `${base}?${param}=${encodeURIComponent(id)}`;
}
