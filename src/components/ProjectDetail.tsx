import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, FileQuestion, RefreshCw } from "lucide-react";
import { subscribeToChanges } from "@/src/lib/api/contentEvents";
import { projectsApi } from "@/src/lib/api/projects";
import type { Project } from "@/src/types/project";
import { Button } from "./ui/button";
import { ProjectLoading, type ProjectLanguage } from "@/src/features/projects/ProjectPage";
import { ProjectArticle } from "@/src/features/projects/ProjectArticle";
import { parseMediaList } from "@/src/lib/mediaCarousel";
import { mediaUrl } from "@/src/types/portfolioContent";
import { isProjectVideo, readProjectContent } from "@/src/features/projects/projectContent";
import { useDocumentSeo, SITE_NAME, SITE_ORIGIN, buildBreadcrumbSchema, type DocumentSeoOptions } from "@/src/lib/seo";

function projectSeo(project: Project, lang: ProjectLanguage): DocumentSeoOptions {
  const id = lang === "id";
  const title = (id && project.title_id) || project.title;
  const description = (id && project.desc_id) || project.description;
  const tags = ((id && project.tags_id?.length && project.tags_id) || project.tags || []).filter(tag => tag.trim());
  const cover = project.image_url;
  const coverItems = parseMediaList(cover);
  const seoCover = coverItems.find((item) => !isProjectVideo(item));
  return {
    title: `${title} — ${SITE_NAME}`,
    description:
      description?.trim() ||
      (id ? `Studi kasus proyek ${title} oleh ${SITE_NAME}.` : `Project case study: ${title} by ${SITE_NAME}.`),
    path: `/project/${project.id}`,
    image: mediaUrl(seoCover) || undefined,
    type: "article",
    lang,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CreativeWork",
          name: title,
          headline: title,
          description: description || title,
          url: `${SITE_ORIGIN}/project/${project.id}`,
          author: { "@id": `${SITE_ORIGIN}/#person` },
          keywords: tags.join(", "),
        },
        buildBreadcrumbSchema([
          { name: SITE_NAME, path: "/" },
          { name: id ? "Proyek" : "Projects", path: "/#my-projects" },
          { name: title, path: `/project/${project.id}` },
        ]),
      ],
    },
  };
}

export default function ProjectDetail({ id, lang }: { id?: string; lang: ProjectLanguage }) {
  const [project, setProject] = useState<Project | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const idLang = lang === "id";
  const notFound = status === "ready" && !project;

  useDocumentSeo(project ? projectSeo(project, lang) : {
    title: status === "error"
      ? (idLang ? `Detail proyek gagal dimuat — ${SITE_NAME}` : `Unable to load project — ${SITE_NAME}`)
      : notFound
      ? (idLang ? `Proyek tidak ditemukan — ${SITE_NAME}` : `Project not found — ${SITE_NAME}`)
      : (idLang ? `Detail Proyek — ${SITE_NAME}` : `Project Details — ${SITE_NAME}`),
    description: idLang ? `Studi kasus proyek oleh ${SITE_NAME}.` : `Project case study by ${SITE_NAME}.`,
    path: id ? `/project/${id}` : "/project",
    noindex: true,
    lang,
  });

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const result = id ? await projectsApi.getById(id, controller.signal) : null;
        if (controller.signal.aborted) return;
        setProject(result);
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    };
    void load();
    const unsubscribe = subscribeToChanges("projects", () => setAttempt(n => n + 1));
    return () => { controller.abort(); unsubscribe(); };
  }, [id, attempt]);

  if (status === "loading") return <ProjectLoading lang={lang} />;
  if (!project) {
    const failed = status === "error";
    return (
      <section className="mx-auto flex max-w-lg flex-col items-center gap-5 px-6 py-14 sm:py-16 text-center">
        <FileQuestion size={36} className="text-muted-foreground" />
        <h1 role="status" className="font-display text-2xl font-bold">
          {failed ? (idLang ? "Detail proyek gagal dimuat" : "Unable to load this project")
            : (idLang ? "Proyek tidak ditemukan" : "Project not found")}
        </h1>
        {failed ? (
          <Button className="h-11 rounded-full" onClick={() => { setStatus("loading"); setAttempt((n) => n + 1); }}>
            <RefreshCw />{idLang ? "Coba lagi" : "Try again"}
          </Button>
        ) : (
          <Button asChild className="h-11 rounded-full">
            <Link to="/#my-projects"><ArrowLeft />{idLang ? "Lihat semua proyek" : "View all projects"}</Link>
          </Button>
        )}
      </section>
    );
  }

  const raw = (idLang && project.detailed_content_id?.trim()) || project.detailed_content?.trim() || project.detailed_content_id;
  return <ProjectArticle project={project} lang={lang} content={readProjectContent(raw)} />;
}
