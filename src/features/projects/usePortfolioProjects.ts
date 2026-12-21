import { useEffect, useMemo, useState } from "react";
import { subscribeToChanges } from "../../lib/api/contentEvents";
import { projectsApi } from "../../lib/api/projects";
import { getSafeImageUrl } from "../../lib/imageHelper";
import { localize, mediaUrl, type Localized, type ProjectsOverview } from "../../types/portfolioContent";
import type { Project, Translation } from "../../types";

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
  githubUrl: string;
  isDbProject: boolean;
  gallery: string[];
  detailedContent?: string;
}

// An empty CMS list is intentional. Only use the offline examples after a failed request.
export function usePortfolioProjects(t: Translation, lang: "id" | "en", enabled: boolean, content: ProjectsOverview) {
  const [projectsFromDB, setProjectsFromDB] = useState<Project[] | null>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!enabled) return;
    let request = 0;
    let loaded = false;
    const refresh = async () => {
      const current = ++request;
      try {
        const data = await projectsApi.getAll();
        if (current !== request) return;
        loaded = true;
        setProjectsFromDB(data);
      } catch {
        if (current === request && !loaded) setProjectsFromDB(null);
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
  }, [enabled]);

  const allProjects: NormalizedProject[] = useMemo(() => {
    const copy = localize(content, lang);
    if (projectsFromDB !== null) {
      return projectsFromDB.map((p, idx) => {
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
          githubUrl: mediaUrl(p.github_url),
          isDbProject: true,
          gallery: (p.gallery_images ?? []).map(mediaUrl).filter(Boolean).map(getSafeImageUrl),
          detailedContent:
            (lang === "id"
              ? p.detailed_content_id?.trim() || p.detailed_content
              : p.detailed_content?.trim() || p.detailed_content_id) || "",
        };
      });
    }

    return (t.projectsData || []).map((p, idx) => ({
      copy,
      id: `static-proj-${idx}`,
      title: p.title,
      shortTitle: p.shortTitle || p.title,
      category: p.category || copy.category,
      desc: p.desc || "",
      details: p.details || [],
      image: p.image?.startsWith("/src/") ? "" : p.image || "",
      liveUrl: p.link === "#" ? "" : p.link || "",
      githubUrl: "",
      isDbProject: false,
      gallery: [],
      detailedContent: "",
    }));
  }, [projectsFromDB, t.projectsData, lang, content]);
  return { projects: allProjects, loading };
}
