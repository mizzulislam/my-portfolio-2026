import { mediaFieldUrl } from "@/src/types/portfolioContent";
import type { SiteSettings } from "@/src/types/siteSettings";
import type { WorkDeskContent } from "@/src/features/work-experience/workDeskContent";
import type { PortfolioMode } from "@/src/types/portfolioMode";

export const siteEditorModes = ["hero", "about-me", "experience", "work-approach", "settings"] as const;
export type SiteEditorMode = (typeof siteEditorModes)[number];
export const siteEditorScopes = [
  "hero", "about-me", "experience", "work-approach-label", "work-approach-analyst", "work-approach-creator", "settings",
] as const;
export type SiteEditorScope = (typeof siteEditorScopes)[number];

export function getSiteEditorScope(menu: SiteEditorMode, portfolioMode: PortfolioMode): SiteEditorScope {
  return menu === "work-approach" ? `work-approach-${portfolioMode}` : menu;
}

export function isSiteEditorMode(mode: string): mode is SiteEditorMode {
  return siteEditorModes.some((scope) => scope === mode);
}

export function invalidEditorMedia(settings: SiteSettings, mode: SiteEditorMode) {
  const url = mode === "hero" ? settings.landing_content.hero.backdrop_url
    : mode === "about-me" ? settings.landing_content.showcase.video_url : "";
  return Boolean(url?.trim() && !mediaFieldUrl(url));
}

export const experienceCopyKeys = [
  "heading", "workTitle", "workSubtitle", "organizationTitle", "notesTitle", "notesDescription",
  "profileTitle", "profileDescription", "contributions", "emptyTitle", "emptyHint",
  "loadError",
] as const satisfies readonly (keyof WorkDeskContent["labels"])[];

const contentKeys = new Set<keyof WorkDeskContent["labels"]>(experienceCopyKeys);
export const isExperienceCopy = (key: keyof WorkDeskContent["labels"]) => contentKeys.has(key);

function equalSettingsValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) &&
      left.length === right.length && left.every((entry, index) => equalSettingsValue(entry, right[index]));
  }
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
  const first = left as Record<string, unknown>;
  const second = right as Record<string, unknown>;
  const keys = Object.keys(first).filter((key) => first[key] !== undefined);
  return keys.length === Object.keys(second).filter((key) => second[key] !== undefined).length &&
    keys.every((key) => Object.hasOwn(second, key) && equalSettingsValue(first[key], second[key]));
}

export function hasSiteEditorChanges(base: SiteSettings, draft: SiteSettings, scope: SiteEditorScope) {
  return base !== draft && !equalSettingsValue(applySiteEditorScope(base, draft, scope), base);
}

function withPositions<T extends { id: string; left: number; top: number; width: number; rotation?: number }>(entries: T[], from: T[]) {
  const positions = new Map(from.map((entry) => [entry.id, entry]));
  return entries.map((entry) => {
    const position = positions.get(entry.id);
    if (!position) return entry;
    const { left, top, width, rotation } = position;
    return { ...entry, left, top, width, ...("rotation" in entry ? { rotation } : {}) };
  });
}

export function applySiteEditorScope(base: SiteSettings, draft: SiteSettings, mode: SiteEditorScope): SiteSettings {
  const settings = base.landing_content;
  const edited = draft.landing_content;
  const { intro, presents, title, backdrop_url, ...heroControls } = edited.hero;
  const { label, quote, video_url, ...showcaseControls } = edited.showcase;
  if (mode === "hero") {
    return {
      ...base,
      landing_content: {
        ...settings,
        hero: { ...settings.hero, intro, presents, title, backdrop_url },
      },
    };
  }
  if (mode === "about-me") {
    return {
      ...base,
      landing_content: {
        ...settings,
        showcase: { ...settings.showcase, label, quote, video_url },
      },
    };
  }
  if (mode === "work-approach-label") {
    return {
      ...base,
      landing_content: {
        ...settings,
        work_approach: { ...settings.work_approach, label: edited.work_approach.label },
      },
    };
  }
  if (mode === "work-approach-analyst" || mode === "work-approach-creator") {
    const portfolioMode = mode === "work-approach-analyst" ? "analyst" : "creator";
    return {
      ...base,
      landing_content: {
        ...settings,
        work_approach: { ...settings.work_approach, [portfolioMode]: edited.work_approach[portfolioMode] },
      },
    };
  }

  const oldDesk = settings.work_desk;
  const nextDesk = edited.work_desk;
  const labels = { ...oldDesk.labels };
  for (const key of Object.keys(labels) as (keyof typeof labels)[]) {
    if (isExperienceCopy(key) === (mode === "experience")) labels[key] = nextDesk.labels[key];
  }
  if (mode === "experience") {
    return {
      ...base,
      landing_content: {
        ...settings,
        work_id_card_image_url: edited.work_id_card_image_url,
        work_id_card_lanyard_url: edited.work_id_card_lanyard_url,
        work_desk: {
          ...oldDesk, labels,
          notes: withPositions(nextDesk.notes, oldDesk.notes),
          stickers: withPositions(nextDesk.stickers, oldDesk.stickers),
        },
      },
    };
  }

  // Other editors retain these arrays by reference. Only merge positions when they changed.
  const certificates = edited.non_formal_certs === settings.non_formal_certs
    ? null : new Map(edited.non_formal_certs?.map((entry) => [entry.id, entry]));
  const educationStyles = edited.education_desk === settings.education_desk
    ? null : new Map(edited.education_desk?.map((entry) => [entry.id, entry.bookStyle]));
  return {
    ...base,
    full_name: draft.full_name,
    email: draft.email,
    whatsapp_number: draft.whatsapp_number,
    resume_url: draft.resume_url,
    linkedin_url: draft.linkedin_url,
    instagram_url: draft.instagram_url,
    youtube_url: draft.youtube_url,
    github_url: draft.github_url,
    landing_content: {
      ...settings,
      hero: { ...settings.hero, ...heroControls },
      showcase: { ...settings.showcase, ...showcaseControls },
      work_approach: {
        ...settings.work_approach,
        projects: edited.work_approach.projects,
      },
      work_id_card_holder_url: edited.work_id_card_holder_url,
      non_formal_prompt_template: edited.non_formal_prompt_template,
      ...(educationStyles && settings.education_desk && {
        education_desk: settings.education_desk.map((entry) => ({
          ...entry,
          bookStyle: educationStyles.get(entry.id) ?? entry.bookStyle,
        })),
      }),
      non_formal_certs: !certificates ? settings.non_formal_certs : settings.non_formal_certs?.map((entry) => {
        const editedEntry = certificates.get(entry.id);
        return editedEntry ? { ...entry, stackedPos: editedEntry.stackedPos, spreadPos: editedEntry.spreadPos } : entry;
      }),
      work_desk: {
        ...oldDesk, labels,
        assets: nextDesk.assets,
        showCardHolder: nextDesk.showCardHolder,
        notes: withPositions(oldDesk.notes, nextDesk.notes),
        stickers: withPositions(oldDesk.stickers, nextDesk.stickers),
      },
    },
  };
}
