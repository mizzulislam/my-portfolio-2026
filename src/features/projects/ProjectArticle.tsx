import { useSiteSettings } from "@/src/hooks/useSiteSettings";
import { localize, mediaUrl } from "@/src/types/portfolioContent";
import { useState } from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import type { Project } from "@/src/types/project";
import { ProjectBlocks, resolveBlockStyleCss } from "./ProjectBlocks";
import { ProjectGallery, ProjectGalleryContext, ProjectImage } from "./ProjectGallery";
import { collectProjectMedia } from "./projectGalleryData";
import { isProjectVideo, type ProjectContent } from "./projectContent";
import { projectAction, projectGutter, type ProjectLanguage } from "./ProjectPage";
import { useDocumentSeo, buildBreadcrumbSchema, SITE_NAME, SITE_ORIGIN } from "@/src/lib/seo";
import { cn } from "@/src/lib/utils";

export function ProjectArticle({ project, lang, content }: {
  project: Project;
  lang: ProjectLanguage;
  content: ProjectContent;
}) {
  const [failedCover, setFailedCover] = useState("");
  const id = lang === "id";
  const copy = localize(useSiteSettings().landing_content.projects_overview, lang);
  const liveUrl = mediaUrl(project.live_url);
  const actions = [
    { href: liveUrl, label: copy.demo },
    { href: mediaUrl(project.github_url), label: copy.repository },
  ].filter(action => action.href && action.label);
  const title = (id && project.title_id) || project.title;
  const description = (id && project.desc_id) || project.description;
  const category = (id && project.category_id) || project.category;
  const tags = ((id && project.tags_id?.length && project.tags_id) || project.tags || []).filter((tag) => tag.trim());
  const cover = project.image_url;
  const showCover = cover && cover !== failedCover;

  useDocumentSeo({
    title: `${title} — ${SITE_NAME}`,
    description:
      description?.trim() ||
      (id ? `Studi kasus proyek ${title} oleh ${SITE_NAME}.` : `Project case study: ${title} by ${SITE_NAME}.`),
    path: `/project/${project.id}`,
    image: !isProjectVideo(cover) ? cover : undefined,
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
  });
  const gallery = project.gallery_images?.map(mediaUrl).filter(Boolean) || [];
  const { specsLayout, blocks, frame } = content;
  const frameCss = resolveBlockStyleCss(frame?.style);
  const visible = blocks.filter(({ isHidden, container, type, data }) => {
    if (isHidden || container === "canvas") return false;
    if (type === "media") return Boolean(data.url);
    if (type === "carousel") return Boolean(data.images?.length);
    return true;
  });
  const showSpecs = specsLayout !== "hidden" && tags.length > 0;
  const showArticle = visible.length > 0 || gallery.length > 0;

  return (
    <ProjectGalleryContext.Provider value={{
      title, category, description, copy, liveUrl, media: collectProjectMedia(cover, gallery, visible),
    }}>
    <article lang={lang} className="@container/page bg-card text-foreground [overflow-wrap:anywhere] dark:bg-background">
      <div className={cn(projectGutter, "pb-16 sm:pb-24")}>
        <div className={cn("grid items-center gap-8 pt-5 pb-9 sm:pt-6 sm:pb-11 @5xl/page:gap-14", showCover && "@5xl/page:grid-cols-2")}>
          <div className="min-w-0">
            <p className="showcase-title-text max-w-full text-accent-foreground">
              <span aria-hidden="true" className="h-px w-8 shrink-0 bg-current" />
              {category || copy.category}
            </p>
            <h1 className={cn("mt-5 max-w-[24ch] font-display text-[clamp(1.875rem,4.2cqw,3.5rem)] leading-[1.12] font-extrabold tracking-[-0.045em] text-balance",
              !showCover && "max-w-[27ch]")}>{title}</h1>
            {description && <p className="mt-5 max-w-[65ch] text-base leading-relaxed text-pretty text-muted-foreground @5xl/page:text-lg">{description}</p>}
            {actions.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {actions.map(({ href, label }, index) => <a key={index} className={`${projectAction} border-transparent bg-foreground px-5 text-background`} href={href} target="_blank" rel="noopener noreferrer">
                  <span aria-hidden="true" className="glow-border-stroke" />
                  {label}
                  <ArrowUpRight aria-hidden="true" className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
                </a>)}
              </div>
            )}
          </div>
          {showCover && (
            <div className="aspect-[4/3] overflow-hidden bg-muted">
              {isProjectVideo(cover)
                ? <video controls playsInline preload="metadata" aria-label={title} className="size-full object-contain" src={cover} onError={() => setFailedCover(cover)} />
                : <ProjectImage src={cover} alt={title} priority onUnavailable={() => setFailedCover(cover)} />}
            </div>
          )}
        </div>
        <div className={cn("grid items-start gap-10 border-t pt-10 sm:pt-12 @5xl/page:gap-12",
          showSpecs && showArticle && (specsLayout === "left"
            ? "@5xl/page:grid-cols-[minmax(14rem,1fr)_minmax(0,2.5fr)]"
            : "@5xl/page:grid-cols-[minmax(0,2.5fr)_minmax(14rem,1fr)]"))}>
          {showArticle && (
            <div className="@container min-w-0 space-y-12">
              {visible.length > 0 && (
                <section className="space-y-6 rounded-xl" style={frameCss}>
                  <h2 className="showcase-title-text">{copy.detail}</h2>
                  <ProjectBlocks blocks={visible} lang={lang} frameWidth={frame?.w} />
                </section>
              )}
              {gallery.length > 0 && (
                <section className="space-y-6">
                  <h2 className="showcase-title-text">{copy.gallery}</h2>
                  <ProjectGallery images={gallery} title={title} lang={lang} />
                </section>
              )}
            </div>
          )}
          {showSpecs && (
            <aside className={cn("min-w-0", specsLayout === "left" && "@5xl/page:order-first")}>
              <h2 className="showcase-title-text">{copy.outcomes}</h2>
              <ul className="mt-3 max-w-prose divide-y divide-border">
                {tags.map((tag, i) => (
                  <li key={i} className="flex gap-3 py-4 text-sm leading-relaxed">
                    <CheckCircle2 aria-hidden="true" size={17} className="mt-0.5 shrink-0 text-accent-foreground" />{tag}
                  </li>
                ))}
              </ul>
            </aside>
          )}
          {!showArticle && !showSpecs && (
            <p className="text-muted-foreground">{copy.unavailable}</p>
          )}
        </div>
      </div>
    </article>
    </ProjectGalleryContext.Provider>
  );
}
