import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useInView, useReducedMotion, useSpring } from "motion/react";
import { MOTION_DURATIONS, MOTION_SPRINGS } from "../../lib/motion-tokens";
import { ProjectDockTitle } from "./ProjectDockTitle";
import { ArchiveFolder, type Paper } from "./ArchiveFolder";
import { archiveArt } from "./archiveArt";
import { isProjectVideo } from "./projectContent";
import type { NormalizedProject } from "./usePortfolioProjects";
import "./projectArchive.css";

type Props = {
  projects: NormalizedProject[];
  loading: boolean;
  isDark: boolean;
  lang: "id" | "en";
};

const pageSize = 8;
const number = (index: number) => String(index + 1).padStart(2, "0");
const folderColors = ["wine", "orange", "teal", "red", "grape", "blue", "rose", "cobalt"];
const folderColor = (i: number, count: number) => {
  if (i === count - 1) return "cobalt";
  return i === count - 2 && count === 7 ? "rose" : folderColors[i % pageSize];
};

// Stagger the protruding tabs like a physical file index. All actions also live inside each folder.
const tabLayouts = ["single", "pair", "single", "notes", "pair", "single", "visit", "notes"];
function destinationLabel(href: string, id: boolean) {
  if (href.includes("github.com/")) return "GitHub";
  if (href.includes("/spreadsheets/")) return id ? "Lembar kerja" : "Spreadsheet";
  if (href.includes("docs.google.com/")) return id ? "Dokumen" : "Document";
  if (href.includes("drive.google.com/")) return "Google Drive";
  return id ? "Kunjungi" : "Visit";
}

function TabShape() {
  return (
    <svg aria-hidden="true" viewBox="0 0 320 44" preserveAspectRatio="none">
      <path fill="currentColor" d="M0 44C23 44 18 0 48 0H272C302 0 297 44 320 44Z" />
    </svg>
  );
}

export function ProjectArchiveSection({ projects, loading, isDark, lang }: Props) {
  const id = lang === "id";
  const { hash, state } = useLocation();
  const returningId = hash === "#my-projects" ? state?.projectId : undefined;
  const section = useRef<HTMLElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const entered = useInView(marker, { once: true });
  const reduced = useReducedMotion();
  const dock = useSpring(0, MOTION_SPRINGS.gentle);
  const [landed, setLanded] = useState(false);
  const skip = !!returningId || !!reduced;
  const ready = skip || landed;
  const [page, setPage] = useState(0);
  const [highlight, setHighlight] = useState<string>();
  const [opened, setOpened] = useState<{ index: number; paper: Paper } | null>(null);
  const origin = useRef<HTMLElement | null>(null);

  // Use the carousel's measured title and glyph reveal, without a second page scroll lock.
  useEffect(() => {
    if (!entered || ready) return;
    const timer = window.setTimeout(() => dock.set(1), 2 * MOTION_DURATIONS.slow * 1000);
    const stop = dock.on("change", (value) => {
      if (value >= 0.996) setLanded(true);
    });
    return () => { clearTimeout(timer); stop(); };
  }, [entered, ready, dock]);

  const returnIndex = returningId && !loading ? projects.findIndex((p) => p.id === returningId) : -1;
  useEffect(() => {
    if (returnIndex < 0) return;
    setPage(Math.floor(returnIndex / pageSize));
    setHighlight(returningId);
  }, [returnIndex, returningId]);

  const start = page * pageSize;
  const rows = projects.slice(start, start + pageSize);
  const active = rows.findIndex((p) => p.id === highlight);
  const selected = active < 0 ? rows.length - 1 : active;
  const heading = id ? "Arsip proyek" : "Project archive";
  const total = String(projects.length).padStart(2, "0");
  const title = id ? "PROYEK SAYA" : "MY PROJECTS";
  const open = (index: number, paper: Paper, trigger: HTMLElement) => {
    origin.current = trigger;
    setHighlight(projects[index].id);
    setOpened({ index, paper });
  };

  return (
    <section ref={section} id="my-projects" tabIndex={-1} aria-labelledby="archive-heading"
      className="project-archive" style={archiveArt} data-glow-theme={isDark ? "light" : "dark"}>
      <div aria-hidden="true" ref={marker} className="pointer-events-none absolute top-[68svh] h-px w-full" />
      <ProjectDockTitle sectionRef={section} sectionTitleText={title} isSectionLight={isDark}
        heroPhase={ready ? "docked" : entered ? "center" : "hidden"} smoothDock={dock}
        showHeroOverlay={!skip && !landed} showDockedTitle={ready} />
      <div className="archive-index" data-ready={ready} onFocusCapture={() => setLanded(true)}>
        <div className="archive-heading showcase-gutter">
          <h2 id="archive-heading">{heading}<sup>{loading ? "…" : total}</sup></h2>
          <a href="#project-carousel" className="archive-action glow-border-control">
            <span className="glow-border-stroke" aria-hidden="true" />
            {id ? "Lihat galeri" : "View gallery"}<ArrowDown size={15} aria-hidden="true" />
          </a>
        </div>
        {projects.length > pageSize && (
          <div className="showcase-gutter mb-5 flex items-center gap-3 font-mono text-sm">
            <button className="archive-action" disabled={!page} onClick={() => setPage(page - 1)}
              aria-label={id ? "Arsip sebelumnya" : "Previous files"}><ChevronLeft size={16} /></button>
            <span aria-live="polite">{number(start)}–{number(start + rows.length - 1)}</span>
            <button className="archive-action" disabled={start + pageSize >= projects.length} onClick={() => setPage(page + 1)}
              aria-label={id ? "Arsip berikutnya" : "Next files"}><ChevronRight size={16} /></button>
          </div>
        )}
        {loading || !rows.length ? (
          <p role="status" className="py-24 text-center">{loading ? (id ? "Memuat arsip…" : "Loading files…") : (id ? "Belum ada proyek." : "No projects yet.")}</p>
        ) : (
          <ol className="archive-stack" style={{ "--rows": rows.length } as CSSProperties}>
            {rows.map((project, i) => {
              const index = start + i;
              const current = i === selected;
              const layout = tabLayouts[i];
              const imageCount = new Set(project.gallery.filter((url) => !isProjectVideo(url))).size;
              const hasGallery = imageCount > 0;
              const showCover = hasGallery || (layout === "pair" && project.image && !isProjectVideo(project.image));
              const coverLabel = hasGallery ? `${id ? "Galeri" : "Gallery"} (${imageCount})` : id ? "Pratinjau" : "Preview";
              const href = project.link && project.link !== "#" ? project.link : null;
              return (
                <li key={project.id} className="archive-row" data-folder={folderColor(i, rows.length)}
                  data-active={current} data-shift={i > selected}
                  style={{ "--row": i } as CSSProperties}
                  onPointerMove={(event) => {
                    // Keep secondary tabs under the pointer until the click lands.
                    if (event.pointerType !== "mouse" || current || (event.target as Element).closest(".archive-extra")) return;
                    setHighlight(project.id);
                  }}
                  onFocus={(event) => {
                    if (event.target.matches(":focus-visible")) setHighlight(project.id);
                  }}>
                  <div className="archive-tabs">
                    <button type="button" className="archive-tab" aria-haspopup="dialog"
                      aria-label={`${id ? "Buka map" : "Open folder"} ${project.title}`}
                      onClick={(event) => open(index, "summary", event.currentTarget)}>
                      <TabShape /><span>{project.shortTitle}</span>
                    </button>
                    {showCover && (
                      <button type="button" className="archive-tab archive-extra" data-folder={i % 2 ? "grape" : "blue"}
                        aria-haspopup="dialog" aria-label={`${coverLabel} · ${project.title}`}
                        onClick={(event) => open(index, "cover", event.currentTarget)}>
                        <TabShape /><span>{coverLabel}</span>
                      </button>
                    )}
                    {layout === "notes" && !showCover && project.details.length > 0 && (
                      <button type="button" className="archive-tab archive-extra" data-folder="blue"
                        aria-haspopup="dialog" aria-label={`${id ? "Hasil utama" : "Key outcomes"} · ${project.title}`}
                        onClick={(event) => open(index, "notes", event.currentTarget)}>
                        <TabShape /><span>{id ? "Hasil utama" : "Key outcomes"}</span>
                      </button>
                    )}
                    {href && (layout === "pair" || layout === "visit") && (
                      <a className="archive-tab archive-extra" data-folder={i % 2 ? "ink" : "lemon"}
                        href={href} target="_blank" rel="noopener noreferrer"
                        aria-label={`${id ? "Buka tautan" : "Visit"} · ${project.title}`}>
                        <TabShape /><span>{destinationLabel(href, id)}<ArrowUpRight size={15} /></span>
                      </a>
                    )}
                  </div>
                  <div className="archive-face" aria-hidden="true"
                    onClick={(event) => open(index, "summary", event.currentTarget)}>
                    <span className="archive-number">{number(index)} / {total}</span>
                    <span className="archive-caption">
                      <strong>{project.title}</strong><span>{project.desc || project.details[0]}</span>
                    </span>
                    <span className="archive-category">
                      <span>{project.category}</span>
                      <ArrowUpRight className="archive-arrow" viewBox="6 6 12 12" strokeWidth={1.8} />
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {opened && projects[opened.index] && (
        <ArchiveFolder projects={projects} index={opened.index} paper={opened.paper}
          lang={lang} light={isDark} assetNumber={number(opened.index)} total={total}
          color={folderColor(opened.index % pageSize, rows.length)}
          onChange={(index) => {
            setPage(Math.floor(index / pageSize));
            setHighlight(projects[index].id);
            setOpened({ index, paper: "summary" });
          }}
          onClose={() => setOpened(null)}
          onRestore={() => {
            const target = section.current?.querySelector<HTMLElement>('[data-active="true"] .archive-tab');
            (origin.current?.matches('.archive-tab') && origin.current.closest('[data-active="true"]') ? origin.current : target)?.focus({ preventScroll: true });
          }} />
      )}
    </section>
  );
}
