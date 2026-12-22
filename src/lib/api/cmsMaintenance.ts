import { supabase } from "../supabase";

export const CMS_DATABASE_PING_EVENT = "cms:db-ping";

export async function measureDatabaseLatency(): Promise<number | null> {
  const start = performance.now();
  try {
    const { error } = await supabase.from("projects").select("id", { head: true }).limit(1);
    return error ? null : Math.round(performance.now() - start);
  } catch {
    return null;
  }
}

export async function getRecentCmsAuditEvents() {
  const { data, error } = await supabase.from("portfolio_audit_events")
    .select("id, occurred_at, actor_id, table_name, operation, row_id")
    .order("id", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data;
}

const contentTables = {
  projects: "projects",
  certifications: "certifications",
  categories: "cert_categories",
  experience: "experience",
  // Education desk entries are stored in site_settings.landing_content.
  skills: "skills",
  softSkills: "soft_skills",
  hardSkills: "hard_skills",
  aboutPhotos: "about_photos",
  siteSettings: "site_settings",
};

async function readBackupTable(table: string) {
  const rows = [];
  const pageSize = 100;
  for (;;) {
    const { data, error, count } = await supabase.from(table).select("*", { count: "exact" })
      .order("id").range(rows.length, rows.length + pageSize - 1);
    if (error || !data) throw new Error(`Gagal membaca tabel ${table}.`);
    rows.push(...data);
    if (rows.length === count) return rows;
    if (!data.length || count === null || rows.length > count) {
      throw new Error(`Jumlah baris tabel ${table} berubah selama ekspor. Coba lagi.`);
    }
  }
}

export async function downloadCmsBackup(author: string | undefined, scope: "content" | "inbox") {
  const tables = scope === "content" ? contentTables : { messages: "messages" };
  const entries = await Promise.all(Object.entries(tables).map(async ([key, table]) =>
    [key, await readBackupTable(table)] as const,
  ));
  const exportTime = new Date().toISOString();
  const backup = {
    exportedAt: exportTime,
    site: "Portfolio Muhamad Izzul Islam",
    author: author || "Administrator",
    counts: Object.fromEntries(entries.map(([key, rows]) => [key, rows.length])),
    data: Object.fromEntries(entries),
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `portfolio-${scope}-backup-${exportTime.slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { tables: entries.length, rows: entries.reduce((total, [, rows]) => total + rows.length, 0) };
}
