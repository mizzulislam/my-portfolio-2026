import { subscribeToChanges } from "../lib/api/contentEvents";
import { createContext, useContext, useEffect, useState } from "react";
import { siteSettingsApi, SITE_SETTINGS_UPDATED_EVENT } from "../lib/api/siteSettings";
import { SiteSettings } from "../types/siteSettings";

export const SiteSettingsContext = createContext<SiteSettings | null>(null);

// Shared in-flight request so multiple sections only hit Supabase once per page load
let inflight: Promise<SiteSettings> | null = null;

/**
 * Site settings (CMS) for public sections.
 * - First render uses the localStorage cache (no flash of default content).
 * - Then refreshes from Supabase.
 * - Re-renders instantly when the admin saves settings in the same browser.
 */
export function useSiteSettings(): SiteSettings {
  const shared = useContext(SiteSettingsContext);
  const [settings, setSettings] = useState<SiteSettings>(() =>
    shared ?? siteSettingsApi.getCached(),
  );

  useEffect(() => {
    if (shared) return;
    let active = true;
    if (!inflight) {
      inflight = siteSettingsApi.get().finally(() => {
        window.setTimeout(() => {
          inflight = null;
        }, 0);
      });
    }
    let revision = 0;
    inflight.then((data) => {
      if (!active || revision !== 0) return;
      setSettings((prev) =>
        JSON.stringify(prev) === JSON.stringify(data) ? prev : data,
      );
    });
    // If caching is disabled, the saving tab sends a notification without the content.
    const unsubscribe = subscribeToChanges("settings", () => {
      const request = ++revision;
      void siteSettingsApi.getForEditing().then(data => {
        if (active && request === revision) setSettings(data);
      }).catch(() => { /* Keep the last successfully loaded content. */ });
    });

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<SiteSettings>).detail;
      if (detail) {
        revision++;
        setSettings(detail);
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.newValue && e.key?.startsWith("portfolio_site_settings_cache")) {
        revision++;
        setSettings(siteSettingsApi.getCached());
      }
    };
    window.addEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
      window.removeEventListener("storage", onStorage);
    };
  }, [shared]);

  return shared ?? settings;
}
