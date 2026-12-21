import { supabase } from "../supabase";
import {
  SiteSettings,
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from "@/src/types/siteSettings";
import { auditLogger } from "../auditLogger";
import { readStoragePreferences, SITE_CACHE_KEY } from "../storagePreferences";

export const SITE_SETTINGS_UPDATED_EVENT = "site-settings-updated";

const MIGRATION_HINT =
  "Kolom baru (youtube_url / landing_content) belum ada di tabel site_settings. Jalankan file supabase/migrations/20261205_site_settings_landing_content.sql di Supabase SQL Editor, lalu coba simpan lagi.";

const isMissingColumnError = (err: { code?: string; message?: string } | null) =>
  !!err &&
  (err.code === "PGRST204" ||
    err.code === "42703" ||
    /column .* (does not exist|not find)|could not find the .* column/i.test(
      err.message || "",
    ));

const writeCache = (data: unknown) => {
  try {
    if (readStoragePreferences().cache) localStorage.setItem(SITE_CACHE_KEY, JSON.stringify(data));
  } catch {}
};

export const siteSettingsApi = {
  /** Synchronous read from localStorage cache (used for first paint, no flash). */
  getCached: (): SiteSettings => {
    try {
      if (typeof window === "undefined") return DEFAULT_SITE_SETTINGS;
      const cached = readStoragePreferences().cache && localStorage.getItem(SITE_CACHE_KEY);
      if (cached) return normalizeSiteSettings(JSON.parse(cached));
    } catch {}
    return normalizeSiteSettings(null);
  },

  get: async (): Promise<SiteSettings> => {
    try {
      // select("*") so the site keeps working even before new columns are migrated
      const { data, error } = await supabase
        .from("site_settings")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        writeCache(data);
        return normalizeSiteSettings(data);
      }
    } catch (e) {
      console.warn("Gagal memuat site_settings dari Supabase, beralih ke cache lokal:", e);
    }

    return siteSettingsApi.getCached();
  },

  update: async (
    settings: Partial<SiteSettings>,
    auditDetails?: string,
    landingKey?: keyof SiteSettings["landing_content"],
  ): Promise<SiteSettings> => {
    const updated: SiteSettings = {
      ...normalizeSiteSettings({ ...DEFAULT_SITE_SETTINGS, ...settings }),
      updated_at: new Date().toISOString(),
    };
    const { id: _ignoredId, ...payload } = updated;

    const source = supabase.from("site_settings");
    const check = landingKey
      ? source.select("id, updated_at, landing_content")
      : source.select("id, updated_at");
    const { data: existing, error: fetchError } = await check.limit(1).maybeSingle();

    if (fetchError) {
      if (isMissingColumnError(fetchError)) throw new Error(MIGRATION_HINT);
      throw new Error("Gagal memeriksa konfigurasi situs di database.");
    }

    if (existing && (settings.id !== existing.id || (settings.updated_at ?? null) !== existing.updated_at)) {
      throw new Error("Pengaturan sudah berubah sejak dibuka. Salin draft yang ingin dipertahankan, lalu muat ulang CMS.");
    }

    // Preserve the raw JSON for other sections, including fields this editor doesn't know about.
    const storedLanding = existing && "landing_content" in existing ? existing.landing_content : undefined;
    if (landingKey && existing && (!storedLanding || typeof storedLanding !== "object" || Array.isArray(storedLanding))) {
      throw new Error("Konten beranda tidak valid. Periksa pengaturan situs sebelum menyimpan.");
    }
    const changes = landingKey && existing
      ? {
          updated_at: updated.updated_at,
          landing_content: {
            ...(typeof storedLanding === "object" ? storedLanding : {}),
            [landingKey]: updated.landing_content[landingKey],
          },
        }
      : payload;
    const table = supabase.from("site_settings");
    let mutation = existing?.id ? table.update(changes).eq("id", existing.id) : table.insert(payload);
    if (existing) {
      mutation = existing.updated_at
        ? mutation.eq("updated_at", existing.updated_at)
        : mutation.is("updated_at", null);
    }
    const { data, error } = await mutation.select().single();
    if (error || !data) {
      if (isMissingColumnError(error)) throw new Error(MIGRATION_HINT);
      throw new Error("Gagal menyimpan perubahan pengaturan situs ke database.");
    }

    const saved = normalizeSiteSettings(data);
    writeCache(data);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(SITE_SETTINGS_UPDATED_EVENT, { detail: saved }),
      );
    }

    auditLogger.log(
      auditDetails ? "Update Site Settings" : "Update Site & Hero Settings",
      "settings",
      auditDetails ?? `Konfigurasi profil situs, Hero, dan Section 2 diperbarui (${saved.full_name}).`
    );

    return saved;
  },
};
