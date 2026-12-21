import { useEffect, useState } from "react";
import { siteSettingsApi, SITE_SETTINGS_UPDATED_EVENT } from "../lib/api/siteSettings";
import { SiteSettings } from "../types/siteSettings";

// Shared in-flight request so multiple sections only hit Supabase once per page load
let inflight: Promise<SiteSettings> | null = null;

/**
 * Site settings (CMS) for public sections.
 * - First render uses the localStorage cache (no flash of default content).
 * - Then refreshes from Supabase.
 * - Re-renders instantly when the admin saves settings in the same browser.
 */
export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(() =>
    siteSettingsApi.getCached(),
  );

  useEffect(() => {
    let active = true;
    if (!inflight) {
      inflight = siteSettingsApi.get().finally(() => {
        window.setTimeout(() => {
          inflight = null;
        }, 0);
      });
    }
    inflight.then((data) => {
      if (active) setSettings(data);
    });

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<SiteSettings>).detail;
      if (detail) setSettings(detail);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.newValue && e.key?.startsWith("portfolio_site_settings_cache")) {
        setSettings(siteSettingsApi.getCached());
      }
    };
    window.addEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      window.removeEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return settings;
}
