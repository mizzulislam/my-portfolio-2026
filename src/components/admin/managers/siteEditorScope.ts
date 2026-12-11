import type { SiteSettings } from "@/src/types/siteSettings";
import type { WorkDeskContent } from "@/src/features/work-experience/workDeskContent";

export const siteEditorModes = ["hero", "about-me", "experience", "settings"] as const;
export type SiteEditorMode = (typeof siteEditorModes)[number];

export const experienceCopyKeys = [
  "heading", "workTitle", "workSubtitle", "organizationTitle", "notesTitle", "notesDescription",
  "profileTitle", "profileDescription", "contributions", "emptyTitle", "emptyHint",
  "loadError",
] as const satisfies readonly (keyof WorkDeskContent["labels"])[];

const contentKeys = new Set<keyof WorkDeskContent["labels"]>(experienceCopyKeys);
export const isExperienceCopy = (key: keyof WorkDeskContent["labels"]) => contentKeys.has(key);

export function hasSiteEditorChanges(base: SiteSettings, draft: SiteSettings, mode: SiteEditorMode) {
  return JSON.stringify(applySiteEditorScope(base, draft, mode)) !== JSON.stringify(base);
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

export function applySiteEditorScope(base: SiteSettings, draft: SiteSettings, mode: SiteEditorMode): SiteSettings {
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
        work_desk: {
          ...oldDesk, labels,
          notes: withPositions(nextDesk.notes, oldDesk.notes),
          stickers: withPositions(nextDesk.stickers, oldDesk.stickers),
        },
      },
    };
  }

  const certificates = new Map(edited.non_formal_certs?.map((entry) => [entry.id, entry]));
  const educationStyles = new Map(edited.education_desk?.map((entry) => [entry.id, entry.bookStyle]));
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
      work_id_card_holder_url: edited.work_id_card_holder_url,
      non_formal_prompt_template: edited.non_formal_prompt_template,
      ...(settings.education_desk && {
        education_desk: settings.education_desk.map((entry) => ({
          ...entry,
          bookStyle: educationStyles.get(entry.id) ?? entry.bookStyle,
        })),
      }),
      non_formal_certs: settings.non_formal_certs?.map((entry) => {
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
