import { createContext, useEffect, useMemo } from "react";
import type { SiteSettings } from "@/src/types/siteSettings";

export type LandingSection = "contact" | "footer" | "projects_overview";
type Draft = { base: SiteSettings; value: SiteSettings };
type Drafts = Map<LandingSection, Draft>;

export const LandingDrafts = createContext<Drafts | null>(null);

// The admin shell survives CMS menu and project route changes. Never persist private drafts.
export function useLandingDrafts(userId?: string) {
  const drafts = useMemo<Drafts>(() => new Map(), [userId]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (drafts.size) {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [drafts]);
  return drafts;
}

function fields(settings: SiteSettings, key: LandingSection) {
  return JSON.stringify([settings.landing_content[key],
    ...(key === "contact" ? [settings.email, settings.whatsapp_number] : [])]);
}

export function rememberDraft(drafts: Drafts, key: LandingSection, base: SiteSettings, value: SiteSettings) {
  if (fields(base, key) === fields(value, key)) drafts.delete(key);
  else drafts.set(key, { base, value });
}

export function restoreDraft(key: LandingSection, pending: Draft | undefined, latest: SiteSettings): Draft {
  if (!pending) return { base: latest, value: latest };
  // A concurrent edit to this section must retain the old version for the server conflict check.
  if (fields(pending.base, key) !== fields(latest, key)) return pending;
  const { value } = pending;
  return { base: latest, value: {
    ...latest,
    ...(key === "contact" && { email: value.email, whatsapp_number: value.whatsapp_number }),
    landing_content: { ...latest.landing_content, [key]: value.landing_content[key] },
  } };
}
