const PREFERENCES = "portfolio:storage-preferences:v1";
export const SITE_CACHE_KEY = "portfolio_site_settings_cache_v1";
export const tourStorageKey = (kind: "education" | "work") => `portfolio:desk-tour:${kind}:seen`;

export interface StoragePreferences {
  cache: boolean;
  tours: boolean;
}

// Keep the original site behavior until a visitor changes it. Never touch admin sessions.
export function readStoragePreferences(): StoragePreferences {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES) ?? "null");
    return { cache: saved?.cache !== false, tours: saved?.tours !== false };
  } catch {
    return { cache: false, tours: false };
  }
}

export function saveStoragePreferences(preferences: StoragePreferences) {
  try {
    if (!preferences.cache) localStorage.removeItem(SITE_CACHE_KEY);
    if (!preferences.tours) {
      localStorage.removeItem(tourStorageKey("education"));
      localStorage.removeItem(tourStorageKey("work"));
    }
    localStorage.setItem(PREFERENCES, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}
