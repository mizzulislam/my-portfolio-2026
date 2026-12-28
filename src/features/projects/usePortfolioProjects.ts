import { useCallback, useEffect, useMemo, useState } from "react";
import { subscribeToChanges } from "../../lib/api/contentEvents";
import { getCachedProjects, projectsApi } from "../../lib/api/projects";
import { getSafeImageUrl } from "../../lib/imageHelper";
import { localize, mediaUrl, type Localized, type ProjectsOverview } from "../../types/portfolioContent";
import type { Project } from "../../types";

export interface NormalizedProject {
  id: string;
  copy: Localized<ProjectsOverview>;
  title: string;
  shortTitle: string;
  category: string;
  desc: string;
  details: string[];
  image: string;
  liveUrl: string;
  isDbProject: boolean;
  gallery: string[];
  detailedContent?: string;
}

export function usePortfolioProjects(lang: "id" | "en", enabled: boolean, content: ProjectsOverview) {
  const [projectsFromDB, setProjectsFromDB] = useState<Project[]>(() => getCachedProjects() ?? []);
  const [loading, setLoading] = useState(() => getCachedProjects() === null);
  const [failure, setFailure] = useState<"offline" | "schema" | "server" | null>(null);
  const [lastSuccess, setLastSuccess] = useState<Date | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [details, setDetails] = useState(() => new Map<string, Project>());
  const loadFolder = useCallback(async (id: string, signal: AbortSignal) => {
    const row = await projectsApi.getById(id, signal);
    if (signal.aborted) return;
    if (!row || row.id !== id) throw new Error("Folder unavailable");
    setDetails(prev => new Map(prev).set(id, row));
  }, []);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  useEffect(() => {
    if (!enabled) return;
    let request = 0;
    if (getCachedProjects() === null) setLoading(true);
    const refresh = async () => {
      const current = ++request;
      try {
        const data = await projectsApi.getArchive();
        if (current !== request) return;
        setDetails(new Map());
        setFailure(null);
        setLastSuccess(new Date());
        setProjectsFromDB(data);
      } catch (error) {
        if (current !== request) return;
        const code = (error as { code?: string })?.code || "";
        setFailure(!navigator.onLine ? "offline"
          : ["42703", "42P01", "PGRST204", "PGRST205"].includes(code) ? "schema" : "server");
      } finally {
        if (current === request) setLoading(false);
      }
    };
    void refresh();
    const unsubscribe = subscribeToChanges("projects", refresh);
    return () => {
      request++;
      unsubscribe();
    };
  }, [enabled, attempt]);

  const allProjects: NormalizedProject[] = useMemo(() => {
    const copy = localize(content, lang);
    return projectsFromDB.map((row, idx) => {
      const p = details.get(row.id!) ?? row;
      const fullTitle = lang === "id" && p.title_id ? p.title_id : p.title;
      const shortTitle =
        (lang === "id"
          ? p.short_title_id?.trim() || p.short_title?.trim()
          : p.short_title?.trim()) || fullTitle;

      return {
        copy,
        id: String(p.id ?? `db-proj-${idx}`),
        title: fullTitle,
        shortTitle,
        category:
          lang === "id" && p.category_id
            ? p.category_id
            : p.category || copy.category,
        desc: lang === "id" && p.desc_id ? p.desc_id : p.description || "",
        details:
          lang === "id" && Array.isArray(p.tags_id) && p.tags_id.length > 0
            ? p.tags_id.filter((tag: string) => tag.trim() !== "")
            : Array.isArray(p.tags)
              ? p.tags.filter((tag: string) => tag.trim() !== "")
              : [],
        image: getSafeImageUrl(p.image_url) || "",
        liveUrl: mediaUrl(p.live_url),
        isDbProject: true,
        gallery: (p.gallery_images ?? []).map(mediaUrl).filter(Boolean).map(getSafeImageUrl),
        detailedContent:
          (lang === "id"
            ? p.detailed_content_id?.trim() || p.detailed_content
            : p.detailed_content?.trim() || p.detailed_content_id) || "",
      };
    });
  }, [projectsFromDB, lang, content, details]);
  return { projects: allProjects, loading, failure, lastSuccess, retry, loadFolder, details };
}
