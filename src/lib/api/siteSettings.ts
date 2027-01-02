import { mergeAboutSection, type AboutSection } from "./aboutSection";
import { publishChange } from "./contentEvents";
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
    if (readStoragePreferences().cache) {
      localStorage.setItem(SITE_CACHE_KEY, JSON.stringify(data));
      return true;
    }
  } catch {}
  return false;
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

  getForEditing: async (): Promise<SiteSettings> => {
    const { data, error } = await supabase.from("site_settings").select("*").limit(1).maybeSingle();
    if (error) throw error;
    if (data) writeCache(data);
    return normalizeSiteSettings(data);
  },

  get: async (): Promise<SiteSettings> => {
    try {
      return await siteSettingsApi.getForEditing();
    } catch (e) {
      console.warn("Gagal memuat site_settings dari Supabase, beralih ke cache lokal:", e);
      return siteSettingsApi.getCached();
    }
  },

  update: async (
    settings: Partial<SiteSettings>,
    auditDetails?: string,
    scope?: keyof SiteSettings["landing_content"] | { about: AboutSection },
  ): Promise<SiteSettings> => {
    const updated: SiteSettings = {
      ...normalizeSiteSettings(settings),
      updated_at: new Date().toISOString(),
    };
    const { id: _ignoredId, ...payload } = updated;

    const about = typeof scope === "object" ? scope.about : undefined;
    const landingKey = typeof scope === "string" ? scope : undefined;
    const source = supabase.from("site_settings");
    const { data: existing, error: fetchError } = about
      ? await source.select("id, updated_at, about_page_content").limit(1).maybeSingle()
      : await source.select("id, updated_at, landing_content").limit(1).maybeSingle();

    if (fetchError) {
      if (isMissingColumnError(fetchError)) throw new Error(MIGRATION_HINT);
      throw new Error("Gagal memeriksa konfigurasi situs di database.");
    }

    if (settings.id !== existing?.id || (settings.updated_at ?? null) !== (existing?.updated_at ?? null)) {
      throw new Error("Pengaturan sudah berubah sejak dibuka. Salin draft yang ingin dipertahankan, lalu muat ulang CMS.");
    }

    // Preserve the raw JSON for other sections, including fields this editor doesn't know about.
    const storedLanding = existing && "landing_content" in existing ? existing.landing_content ?? {} : {};
    if (!about && (typeof storedLanding !== "object" || Array.isArray(storedLanding))) {
      throw new Error("Konten beranda tidak valid. Periksa pengaturan situs sebelum menyimpan.");
    }
    const changes = about
      ? {
          updated_at: updated.updated_at,
          about_page_content: mergeAboutSection(
            existing && "about_page_content" in existing ? existing.about_page_content : null,
            updated.about_page_content,
            about,
          ),
        }
      : landingKey
      ? {
          updated_at: updated.updated_at,
          ...(landingKey === "contact" && { email: updated.email.trim(), whatsapp_number: updated.whatsapp_number.trim() }),
          landing_content: { ...storedLanding, [landingKey]: updated.landing_content[landingKey] },
        }
      : { ...payload, landing_content: { ...storedLanding, ...payload.landing_content } };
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
      if (error?.code === "PGRST116") throw new Error("Data telah berubah. Muat ulang CMS sebelum menyimpan kembali.");
      throw new Error("Gagal menyimpan perubahan pengaturan situs ke database.");
    }

    const saved = normalizeSiteSettings(data);
    if (!writeCache(data)) publishChange("settings");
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
