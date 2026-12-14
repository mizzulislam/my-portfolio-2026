import { useEffect, useMemo, useState } from "react";
import { projectsApi } from "../../lib/api/projects";
import { getSafeImageUrl } from "../../lib/imageHelper";
import type { Project, Translation } from "../../types";

export interface NormalizedProject {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  desc: string;
  details: string[];
  image: string;
  link: string;
  isDbProject: boolean;
  gallery: string[];
}

// The archive and carousel share the same ordered snapshot, including the offline fallback.
export function usePortfolioProjects(t: Translation, lang: "id" | "en") {
  const [projectsFromDB, setProjectsFromDB] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let mounted = true;
    projectsApi.getAll().then((data) => {
      if (mounted) setProjectsFromDB(data);
    }).catch(() => {
      if (mounted) setProjectsFromDB([]);
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  const allProjects: NormalizedProject[] = useMemo(() => {
    if (projectsFromDB.length > 0) {
      return projectsFromDB.map((p, idx) => {
        const fullTitle = lang === "id" && p.title_id ? p.title_id : p.title;
        const shortTitle =
          (lang === "id"
            ? p.short_title_id?.trim() || p.short_title?.trim()
            : p.short_title?.trim()) || fullTitle;

        return {
          id: String(p.id ?? `db-proj-${idx}`),
          title: fullTitle,
          shortTitle,
          category:
            lang === "id" && p.category_id
              ? p.category_id
              : p.category || (lang === "id" ? "Proyek" : "Project"),
          desc: lang === "id" && p.desc_id ? p.desc_id : p.description || "",
          details:
            lang === "id" && Array.isArray(p.tags_id) && p.tags_id.length > 0
              ? p.tags_id.filter((tag: string) => tag.trim() !== "")
              : Array.isArray(p.tags)
                ? p.tags.filter((tag: string) => tag.trim() !== "")
                : [],
          image: getSafeImageUrl(p.image_url) || "",
          link: p.live_url || p.github_url || "#",
          isDbProject: true,
          gallery: (p.gallery_images || []).filter(Boolean).map(getSafeImageUrl),
        };
      });
    }

    return (t.projectsData || []).map((p, idx) => ({
      id: `static-proj-${idx}`,
      title: p.title,
      shortTitle: p.shortTitle || p.title,
      category: p.category || (lang === "id" ? "Proyek" : "Project"),
      desc: p.desc || "",
      details: p.details || [],
      image: p.image || "",
      link: p.link || "#",
      isDbProject: false,
      gallery: [],
    }));
  }, [projectsFromDB, t.projectsData, lang]);
  return { projects: allProjects, loading };
}
