import { createClient } from "@supabase/supabase-js";
import type { ApiRequest, ApiResponse } from "./_security.js";

const SITE_ORIGIN = "https://mizzulislam.site";

interface SitemapEntry {
  loc: string;
  changefreq: "weekly" | "monthly" | "yearly";
  priority: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export default async function handler(_req: ApiRequest, res: ApiResponse & { send?: (body: string) => unknown }) {
  const entries: SitemapEntry[] = [
    { loc: `${SITE_ORIGIN}/`, changefreq: "weekly", priority: "1.0" },
    { loc: `${SITE_ORIGIN}/about-me`, changefreq: "monthly", priority: "0.9" },
    { loc: `${SITE_ORIGIN}/certifications`, changefreq: "monthly", priority: "0.9" },
    { loc: `${SITE_ORIGIN}/terms-and-conditions`, changefreq: "yearly", priority: "0.3" },
    { loc: `${SITE_ORIGIN}/privacy-policy`, changefreq: "yearly", priority: "0.3" },
    { loc: `${SITE_ORIGIN}/cookie-settings`, changefreq: "yearly", priority: "0.2" },
  ];

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  try {
    if (!supabaseUrl || !supabaseKey) throw new Error("Missing database configuration");
    const client = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const categories = new Set<string>();
    for (const table of ["projects", "cert_categories", "certifications"]) {
      const project = table === "projects";
      const seen = new Set<string>();
      let total: number | null = null;
      do {
        const { data, count, error } = await client.from(table)
          .select(table === "certifications" ? "id,category_id" : "id", { count: "exact" })
          .order("id").range(seen.size, seen.size + 499);
        if (error || !data || count == null || (total !== null && count !== total) ||
            (!data.length && seen.size < count)) throw new Error("Incomplete sitemap");
        total = count;
        for (const { id, category_id } of data as unknown as { id: string; category_id: string }[]) {
          if (!id || seen.has(id)) throw new Error("Invalid page");
          seen.add(id);
          if (table === "cert_categories") { categories.add(id); continue; }
          if (!project && !categories.has(category_id)) continue;
          entries.push({
            loc: SITE_ORIGIN + (project ? "/project/" : "/certifications/") + encodeURIComponent(id),
            changefreq: "monthly", priority: project ? "0.8" : "0.6",
          });
        }
      } while (seen.size < total);
    }
  } catch {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Retry-After", "300");
    return res.status(503).end();
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((entry) => {
      return `  <url><loc>${escapeXml(entry.loc)}</loc><changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`;
    }),
    "</urlset>",
  ].join("\n");

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  if (typeof res.send === "function") {
    return res.send(xml);
  }
  const nodeRes = res as unknown as { statusCode?: number; end: (chunk?: string) => void };
  nodeRes.statusCode = 200;
  return nodeRes.end(xml);
}
