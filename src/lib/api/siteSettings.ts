import { supabase } from "../supabase";
import {
  SiteSettings,
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from "@/src/types/siteSettings";
import { auditLogger } from "../auditLogger";

const LOCAL_STORAGE_KEY = "portfolio_site_settings_cache_v1";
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
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch {}
};

export const siteSettingsApi = {
  /** Synchronous read from localStorage cache (used for first paint, no flash). */
  getCached: (): SiteSettings => {
    try {
      if (typeof window === "undefined") return DEFAULT_SITE_SETTINGS;
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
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

  update: async (settings: Partial<SiteSettings>): Promise<SiteSettings> => {
    const updated: SiteSettings = {
      ...normalizeSiteSettings({ ...DEFAULT_SITE_SETTINGS, ...settings }),
      updated_at: new Date().toISOString(),
    };
    const { id: _ignoredId, ...payload } = updated;

    const { data: existing, error: fetchError } = await supabase
      .from("site_settings")
      .select("id")
      .limit(1)
      .maybeSingle();

    if (fetchError) {
      throw new Error("Gagal memeriksa konfigurasi situs di database.");
    }

    if (existing?.id) {
      const { error: updateError } = await supabase
        .from("site_settings")
        .update(payload)
        .eq("id", existing.id);
      if (updateError) {
        if (isMissingColumnError(updateError)) throw new Error(MIGRATION_HINT);
        throw new Error("Gagal menyimpan perubahan pengaturan situs ke database.");
      }
      updated.id = existing.id;
    } else {
      const { error: insertError } = await supabase
        .from("site_settings")
        .insert([payload]);
      if (insertError) {
        if (isMissingColumnError(insertError)) throw new Error(MIGRATION_HINT);
        throw new Error("Gagal membuat konfigurasi situs baru di database.");
      }
    }

    writeCache(updated);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(SITE_SETTINGS_UPDATED_EVENT, { detail: updated }),
      );
    }

    auditLogger.log(
      "Update Site & Hero Settings",
      "settings",
      `Konfigurasi profil situs, Hero, dan Section 2 diperbarui (${updated.full_name}).`
    );

    return updated;
  },
};
