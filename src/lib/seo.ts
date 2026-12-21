import { useEffect } from "react";

export const SITE_ORIGIN = "https://mizzulislam.site";
export const SITE_NAME = "Muhammad Izzul Islam";
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/assets/og-hero.png`;
export const INDEXABLE_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

export interface DocumentSeoOptions {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article" | "profile";
  noindex?: boolean;
  lang?: "id" | "en";
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

function normalizeCanonical(path: string): string {
  const cleaned = path.split("?")[0].split("#")[0];
  if (!cleaned || cleaned === "/") return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}${cleaned.startsWith("/") ? cleaned : `/${cleaned}`}`;
}

function resolveAbsoluteUrl(url?: string): string {
  const candidate = url?.trim();
  if (!candidate) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(candidate)) return candidate;
  return `${SITE_ORIGIN}${candidate.startsWith("/") ? candidate : `/${candidate}`}`;
}

function truncateMetaDescription(raw: string, maxLen = 160): string {
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLen) return normalized;
  const sliced = normalized.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

export function buildBreadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: normalizeCanonical(item.path),
    })),
  };
}

export function useDocumentSeo({
  title,
  description,
  path,
  image,
  type = "website",
  noindex = false,
  lang = "id",
  jsonLd,
}: DocumentSeoOptions) {
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const canonical = normalizeCanonical(path);
    const ogImage = resolveAbsoluteUrl(image);
    const safeDesc = truncateMetaDescription(description);
    const robots = noindex ? "noindex, nofollow" : INDEXABLE_ROBOTS;

    document.documentElement.lang = lang;
    document.title = title;

    upsertMeta("name", "description", safeDesc);
    upsertMeta("name", "robots", robots);
    upsertMeta("name", "googlebot", robots);
    upsertCanonical(canonical);

    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:url", canonical);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", safeDesc);
    upsertMeta("property", "og:image", ogImage);
    upsertMeta("property", "og:locale", lang === "en" ? "en_US" : "id_ID");

    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", safeDesc);
    upsertMeta("name", "twitter:image", ogImage);

    let script = document.head.querySelector<HTMLScriptElement>('script[data-route-seo="true"]');
    if (serializedJsonLd) {
      if (!script) {
        script = document.createElement("script");
        script.type = "application/ld+json";
        script.setAttribute("data-route-seo", "true");
        document.head.appendChild(script);
      }
      script.textContent = serializedJsonLd;
    } else if (script) {
      script.remove();
    }
  }, [description, image, lang, noindex, path, serializedJsonLd, title, type]);
}
