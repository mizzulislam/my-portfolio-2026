import { createClient } from "@supabase/supabase-js";
import type { ApiRequest, ApiResponse } from "./_security";

const SITE_ORIGIN = "https://mizzulislam.site";

interface SitemapEntry {
  loc: string;
  lastmod?: string;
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

function formatDate(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString().slice(0, 10);
}

export default async function handler(_req: ApiRequest, res: ApiResponse & { send?: (body: string) => unknown }) {
  const today = new Date().toISOString().slice(0, 10);
  const entries: SitemapEntry[] = [
    { loc: `${SITE_ORIGIN}/`, lastmod: today, changefreq: "weekly", priority: "1.0" },
    { loc: `${SITE_ORIGIN}/about-me`, lastmod: today, changefreq: "monthly", priority: "0.9" },
    { loc: `${SITE_ORIGIN}/certifications`, lastmod: today, changefreq: "monthly", priority: "0.9" },
    { loc: `${SITE_ORIGIN}/terms-and-conditions`, changefreq: "yearly", priority: "0.3" },
    { loc: `${SITE_ORIGIN}/privacy-policy`, changefreq: "yearly", priority: "0.3" },
    { loc: `${SITE_ORIGIN}/cookie-settings`, changefreq: "yearly", priority: "0.2" },
  ];

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      const client = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: projects } = await client
        .from("projects")
        .select("id, created_at")
        .order("order", { ascending: true })
        .limit(100);

      for (const project of projects || []) {
        if (!project?.id) continue;
        entries.push({
          loc: `${SITE_ORIGIN}/project/${encodeURIComponent(String(project.id))}`,
          lastmod: formatDate(project.created_at) ?? today,
          changefreq: "monthly",
          priority: "0.8",
        });
      }
    } catch {
      // Fall back to static sitemap entries when database lookup is unavailable.
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((entry) => {
      const lastmodTag = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "";
      return `  <url><loc>${escapeXml(entry.loc)}</loc>${lastmodTag}<changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`;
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
