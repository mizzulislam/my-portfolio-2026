import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { escapeHtml, type ApiRequest } from "./_security.js";
import { parseMediaList } from "../src/lib/mediaCarousel.js";
import { isVideoMediaUrl } from "../src/lib/mediaTypes.js";
import { mediaUrl } from "../src/lib/mediaUrl.js";
import { policyPages } from "../src/features/policies/pages.js";

const origin = "https://mizzulislam.site";
const name = "Muhammad Izzul Islam";
type Metadata = { title: string; description: string; image?: string; article?: boolean };
const pages = new Map<string, Metadata>([
  ["about-me", { title: "Tentang " + name + " — Profil & Perjalanan", description: "Profil, pendidikan, dan pengalaman " + name + "." }],
  ["certifications", { title: "Arsip Sertifikat & Lisensi — " + name, description: "Kumpulan lisensi dan sertifikat resmi " + name + "." }],
  ...policyPages.map(({ path, label }) => [path.slice(1), { title: label + " · " + name, description: label + " — " + name + " (mizzulislam.site)." }] as const),
]);

async function lookup(route: string): Promise<Metadata | null> {
  const page = pages.get(route);
  if (page) return page;
  const match = /^(project|certifications)\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.exec(route);
  if (!match) return null;
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Missing configuration");
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const project = match[1] === "project";
  const signal = AbortSignal.timeout(4500);
  const { data, error } = await client.from(project ? "projects" : "certifications")
    .select(project ? "title,title_id,description,desc_id,image_url" : "title,title_id,issuer,image_url,category_id")
    .eq("id", match[2]).abortSignal(signal).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as Record<string, string | null>;
  if (!project) {
    if (!row.category_id) return null;
    const group = await client.from("cert_categories").select("id").eq("id", row.category_id).abortSignal(signal).maybeSingle();
    if (group.error) throw group.error;
    if (!group.data) return null;
  }
  const title = row.title_id?.trim() || row.title?.trim() || name;
  const image = parseMediaList(row.image_url).map(mediaUrl).find(src => src && !isVideoMediaUrl(src));
  return {
    title: title + " — " + name, article: project,
    description: project ? row.desc_id?.trim() || row.description?.trim() || "Studi kasus proyek " + title + " oleh " + name + "."
      : title + (row.issuer ? " (" + row.issuer + ")" : "") + " — Sertifikat & lisensi resmi " + name + ".",
    image: image && new URL(image, origin).href,
  };
}

// Only replace known tags in our built shell. Never interpolate CMS content in JS or a replacement pattern.
export function renderHead(shell: string, route: string, meta: Metadata, status: number) {
  const canonical = origin + "/" + route;
  const image = meta.image || origin + "/assets/og-hero.png";
  const values: Record<string, string> = {
    description: meta.description, "og:title": meta.title, "og:description": meta.description,
    "og:url": canonical, "og:type": meta.article ? "article" : "website",
    "og:image": image, "og:image:alt": meta.title, "twitter:title": meta.title,
    "twitter:description": meta.description, "twitter:image": image,
  };
  if (status !== 200) values.robots = values.googlebot = "noindex, nofollow";
  return shell.replace(/<title>[^<]*<\/title>/, () => "<title>" + escapeHtml(meta.title) + "</title>")
    .replace(/<meta (name|property)="([^"]+)"\s+content="[^"]*"\s*\/?>/g, (tag, attr, key) => {
      if (key === "og:image:width" || key === "og:image:height") return "";
      return Object.hasOwn(values, key)
        ? '<meta ' + attr + '="' + key + '" content="' + escapeHtml(values[key]) + '" />' : tag;
    })
    .replace(/(<link rel="(?:canonical|alternate)"[^>]* href=")[^"]*"/g, (_, start) => start + escapeHtml(canonical) + '"')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "");
}

type HtmlResponse = {
  setHeader(name: string, value: string): unknown;
  status(code: number): { send(body: string): unknown };
};

export default async function share(req: ApiRequest & { query?: { route?: unknown } }, res: HtmlResponse) {
  const route = typeof req.query?.route === "string" ? req.query.route : "";
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  const shell = await readFile(join(process.cwd(), "dist", "index.html"), "utf8");
  let status = 200;
  let meta;
  try {
    meta = await lookup(route);
    if (!meta) status = 404;
  } catch { status = 503; }
  if (status === 200) res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
  const fallback = { title: (status === 404 ? "Halaman tidak ditemukan" : "Gagal memuat halaman") + " — " + name, description: name };
  return res.status(status).send(renderHead(shell, status === 200 ? route : "", meta ?? fallback, status));
}
