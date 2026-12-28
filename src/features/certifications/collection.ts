import { validateMediaFieldValue } from "../../lib/mediaCarousel";
import { mediaUrl } from "../../lib/mediaUrl";
import type { Certificate, CertificateGroup, CertificateRows, CertCategory } from "../../types/certification";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function credentialUrl(value?: string) {
  if (!value || !mediaUrl(value) || value.trim().startsWith("/")) return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

function dateLabel(month: string, year: string, lang: string) {
  if (!/^\d{4}$/.test(year)) return "";
  const index = months.indexOf(month);
  if (index < 0) return String(year);
  return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-US", { month: "short", year: "numeric" })
    .format(new Date(Number(year), index, 1));
}

export function localizeCollection(rows: CertificateRows | null, fallback: CertCategory[], lang: "id" | "en") {
  if (!rows) {
    const categories: CertificateGroup[] = fallback.map(category => ({
      ...category, id: String(category.id),
      items: category.items.map(item => ({
        ...item, categoryId: String(category.id), link: credentialUrl(item.link),
        id: "local-" + item.image.split("/").pop()!.split(".")[0],
      })),
    }));
    return { categories, items: categories.flatMap(c => c.items) };
  }
  const local = (en?: string, id?: string) =>
    ((lang === "id" ? id : en)?.trim() || en?.trim() || id?.trim() || "");
  const categories: CertificateGroup[] = rows.categories.map(c => ({
    id: c.id, name: local(c.name, c.name_id), description: local(c.description, c.description_id),
    icon: c.icon || "Award", items: [],
  }));
  const groups = new Map(categories.map(c => [c.id, c]));
  const items: Certificate[] = [];
  for (const row of rows.certificates) {
    const group = groups.get(row.category_id);
    if (!group) continue;
    const endMonth = months.indexOf(row.expiry_month);
    const item: Certificate = {
      id: row.id, categoryId: group.id, title: local(row.title, row.title_id),
      image: validateMediaFieldValue(row.image_url, mediaUrl), issuer: row.issuer?.trim(),
      credentialId: row.credential_id?.trim(), link: credentialUrl(row.link),
      issued: dateLabel(row.issue_month, row.issue_year, lang),
      expires: dateLabel(row.expiry_month, row.expiry_year, lang),
      expired: /^\d{4}$/.test(row.expiry_year) &&
        new Date(Number(row.expiry_year), endMonth < 0 ? 12 : endMonth + 1, 1).getTime() <= Date.now(),
    };
    items.push(item);
    group.items.push(item);
  }
  return { categories, items };
}

export function certificateSummary(template: string, count: number, categories: number, lang: "id" | "en") {
  let text = template.trim();
  if (lang === "en") {
    if (count === 1) text = text.replaceAll("{count} certificates", "{count} certificate");
    if (categories === 1) text = text.replaceAll("{categories} categories", "{categories} category");
  }
  return text.replaceAll("{count}", String(count)).replaceAll("{categories}", String(categories));
}

export const TRAIL_LIMIT = 9;

export function categoryLabel(name: string) {
  return name.trim().replace(/^(?:sertifika[tn]|certificate of)\s+/i, "") || name;
}

// IDs resolve against the current archive, so replacing a scan updates both displays.
function selectedImages(items: Certificate[], categories: CertificateGroup[], selection: string[] | null, limit: number) {
  const candidates = [];
  if (selection === null) {
    for (const group of categories) candidates.push(group.items.find(item => item.image));
    candidates.push(...items);
  } else {
    const byId = new Map(items.map(item => [item.id, item]));
    for (const id of selection) candidates.push(byId.get(id));
  }
  const unique = new Map<string, Certificate>();
  for (const item of candidates) {
    if (item?.image && !unique.has(item.image)) unique.set(item.image, item);
    if (unique.size === limit) break;
  }
  return [...unique.values()];
}

export function trailItems(items: Certificate[], categories: CertificateGroup[], selection: string[] | null) {
  return selectedImages(items, categories, selection, TRAIL_LIMIT);
}

export function featuredItems(items: Certificate[], categories: CertificateGroup[], selection: string[] | null) {
  // Give a professional qualification the front position without changing the CMS archive order.
  const main = categories.find(group => group.id === "competency" || /\b(kompetensi|competency)\b/i.test(group.name));
  const priority = main ? [main, ...categories.filter(group => group !== main)] : categories;
  return selectedImages(items, priority, selection, 3);
}
