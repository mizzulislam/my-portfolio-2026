import type { AboutPageContent } from "@/src/types/siteSettings";

// Tags have no persisted IDs. Keep a private identity while editing, including duplicate labels.
type ProfileDraft = Omit<AboutPageContent, "chapters" | "tags"> & { tags: { id: string; label: string }[] };

export function profileDraft(content: AboutPageContent): ProfileDraft {
  const { chapters, tags, ...profile } = content;
  return { ...profile, tags: tags.map(label => ({ id: crypto.randomUUID(), label })) };
}

export function withProfile(saved: AboutPageContent, draft: ProfileDraft): AboutPageContent {
  return { ...saved, ...draft, tags: draft.tags.map(tag => tag.label), chapters: saved.chapters };
}

export function upsertDraftItem<T extends { id: string }>(items: T[], entry: T): T[] | null {
  if (!entry.id) return [...items, { ...entry, id: crypto.randomUUID() }];
  if (items.filter(item => item.id === entry.id).length !== 1) return null;
  return items.map(item => item.id === entry.id ? entry : item);
}
