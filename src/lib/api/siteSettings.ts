import { supabase } from "../supabase";
import { SiteSettings, DEFAULT_SITE_SETTINGS } from "@/src/types/siteSettings";
import { auditLogger } from "../auditLogger";

const LOCAL_STORAGE_KEY = "portfolio_site_settings_cache_v1";

const SITE_SETTINGS_COLUMNS =
  "id, full_name, title_en, title_id, greeting_en, greeting_id, bio_en, bio_id, availability_status, availability_badge_text, email, whatsapp_number, linkedin_url, github_url, instagram_url, resume_url, updated_at";

export const siteSettingsApi = {
  get: async (): Promise<SiteSettings> => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select(SITE_SETTINGS_COLUMNS)
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
        return { ...DEFAULT_SITE_SETTINGS, ...data };
      }
    } catch (e) {
      console.warn("Gagal memuat site_settings dari Supabase, beralih ke cache lokal:", e);
    }

    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        return { ...DEFAULT_SITE_SETTINGS, ...JSON.parse(cached) };
      }
    } catch {}

    return DEFAULT_SITE_SETTINGS;
  },

  update: async (settings: Partial<SiteSettings>): Promise<SiteSettings> => {
    const updated: SiteSettings = {
      ...DEFAULT_SITE_SETTINGS,
      ...settings,
      updated_at: new Date().toISOString(),
    };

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
        .update(updated)
        .eq("id", existing.id);
      if (updateError) {
        throw new Error("Gagal menyimpan perubahan pengaturan situs ke database.");
      }
    } else {
      const { error: insertError } = await supabase
        .from("site_settings")
        .insert([updated]);
      if (insertError) {
        throw new Error("Gagal membuat konfigurasi situs baru di database.");
      }
    }

    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

    auditLogger.log(
      "Update Site & Hero Settings",
      "settings",
      `Konfigurasi profil situs dan hero diperbarui (${updated.full_name}).`
    );

    return updated;
  },
};
