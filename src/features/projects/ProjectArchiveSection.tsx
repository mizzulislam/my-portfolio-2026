import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import { useLenis } from "lenis/react";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useInView, useReducedMotion, useSpring } from "motion/react";
import { MOTION_DURATIONS, MOTION_SPRINGS } from "../../lib/motion-tokens";
import { ProjectDockTitle } from "./ProjectDockTitle";
import { ArchiveFolder, type Paper } from "./ArchiveFolder";
import { archiveArt } from "./archiveArt";
import type { NormalizedProject } from "./usePortfolioProjects";
import "./projectArchive.css";

type Props = {
  projects: NormalizedProject[];
  loading: boolean;
  isDark: boolean;
  setIsDark?: (dark: boolean) => void;
  lang: "id" | "en";
  setLang?: (lang: "id" | "en") => void;
  isMusicPlaying?: boolean;
  toggleMusic?: () => void;
  contactLabel?: string;
};

const pageSize = 8;
const number = (index: number) => String(index + 1).padStart(2, "0");
const folderColors = ["wine", "orange", "teal", "ink", "grape", "red", "cobalt", "rose"];
const folderColor = (i: number) => folderColors[i % pageSize];

// Pack real projects into staggered desktop rows ([1, 3, 1, 2]) so middle/right tabs hold real projects.
const desktopRowPattern = [1, 3, 1, 2];

type ArchiveRowItem = {
  project: NormalizedProject;
  index: number;
};

function groupArchiveRows(rows: NormalizedProject[], start: number, mobile: boolean): ArchiveRowItem[][] {
  const items: ArchiveRowItem[] = rows.map((project, offset) => ({ project, index: start + offset }));
  if (mobile) return items.map((item) => [item]);

  const groups: ArchiveRowItem[][] = [];
  let cursor = 0;
  let patternIndex = 0;
  while (cursor < items.length) {
    const size = desktopRowPattern[patternIndex % desktopRowPattern.length];
    groups.push(items.slice(cursor, cursor + size));
    cursor += size;
    patternIndex += 1;
  }
  return groups;
}

function TabShape() {
  return <span className="archive-tab-bg" aria-hidden="true" />;
}

export function ProjectArchiveSection({
  projects,
  loading,
  isDark,
  setIsDark,
  lang,
  setLang,
  isMusicPlaying = false,
  toggleMusic,
  contactLabel,
}: Props) {
  const id = lang === "id";
  const lenis = useLenis();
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
  const [mobile, setMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 680px)").matches : false,
  );
  const [opened, setOpened] = useState<{ index: number; paper: Paper } | null>(null);
  const origin = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 680px)");
    const sync = () => setMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const folderColorFor = (index: number) => folderColor(index % pageSize);

  // Reveal index promptly after the entrance dock transition (no unnecessary stall).
  useEffect(() => {
    if (!entered || ready) return;
    const timer = window.setTimeout(() => dock.set(1), MOTION_DURATIONS.slow * 760);
    const stop = dock.on("change", (value) => {
      if (value >= 0.996) setLanded(true);
    });
    return () => { clearTimeout(timer); stop(); };
  }, [entered, ready, dock]);

  const returnIndex = returningId && !loading ? projects.findIndex((p) => p.id === returningId) : -1;
  useEffect(() => {
    if (returnIndex < 0) return;
    setPage(Math.floor(returnIndex / pageSize));
  }, [returnIndex]);

  const start = page * pageSize;
  const rows = projects.slice(start, start + pageSize);
  const groupedRows = groupArchiveRows(rows, start, mobile);
  const activeRow = groupedRows.findIndex((group) => group.some((item) => item.project.id === highlight));
  const hasActiveRow = activeRow >= 0;
  const heading = id ? "Arsip proyek" : "Project archive";
  const total = String(projects.length).padStart(2, "0");
  const title = id ? "PROYEK SAYA" : "MY PROJECTS";
  const open = (index: number, paper: Paper, trigger: HTMLElement) => {
    origin.current = trigger;
    setHighlight(undefined);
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
          <ol className="archive-stack" data-open={hasActiveRow} style={{ "--rows": groupedRows.length } as CSSProperties}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setHighlight(undefined);
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHighlight(undefined);
            }}>
            {groupedRows.map((group, r) => {
              const rowKey = group[0].index;
              const currentRow = r === activeRow;
              const displayed = currentRow
                ? (group.find((item) => item.project.id === highlight) ?? group[0])
                : group[0];
              return (
                <li key={rowKey} className="archive-row" data-folder={folderColorFor(displayed.index)}
                  data-active={currentRow} data-shift={hasActiveRow && r > activeRow}
                  style={{ "--row": r } as CSSProperties}
                  onPointerMove={(event) => {
                    if (event.pointerType !== "mouse" || currentRow) return;
                    const hoveredTab = (event.target as Element).closest<HTMLElement>("[data-project-id]");
                    setHighlight(hoveredTab?.dataset.projectId ?? displayed.project.id);
                  }}
                  onFocus={(event) => {
                    if (!event.target.matches(":focus-visible")) return;
                    const focusedId = (event.target as HTMLElement).dataset.projectId;
                    setHighlight(focusedId ?? displayed.project.id);
                  }}>
                  <div className="archive-tabs" data-count={group.length}>
                    {group.map((item, col) => {
                      const isSelectedTab = item.project.id === displayed.project.id;
                      return (
                        <button key={item.project.id} type="button"
                          className={col === 0 ? "archive-tab" : "archive-tab archive-extra"}
                          data-folder={folderColorFor(item.index)}
                          data-current={isSelectedTab}
                          data-project-id={item.project.id}
                          aria-haspopup="dialog"
                          aria-label={`${id ? "Buka map" : "Open folder"} ${item.project.title}`}
                          onPointerEnter={(event) => {
                            if (event.pointerType === "mouse") setHighlight(item.project.id);
                          }}
                          onClick={(event) => open(item.index, "summary", event.currentTarget)}>
                          <TabShape /><span className="archive-tab-label">{item.project.shortTitle}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="archive-face" aria-hidden="true"
                    onClick={(event) => open(displayed.index, "summary", event.currentTarget)}>
                    <div className="archive-back" />
                    <div className="archive-sheet">
                      <span className="archive-number">{number(displayed.index)} / {total}</span>
                      <span className="archive-caption">
                        <strong>{displayed.project.title}</strong>
                        <span>{displayed.project.desc || displayed.project.details[0]}</span>
                      </span>
                      <span className="archive-category">
                        <span>{displayed.project.category}</span>
                        <ArrowUpRight className="archive-arrow" viewBox="6 6 12 12" strokeWidth={1.8} />
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {opened && projects[opened.index] && (
        <ArchiveFolder projects={projects} index={opened.index} paper={opened.paper}
          lang={lang} setLang={setLang} light={isDark} setIsDark={setIsDark}
          isMusicPlaying={isMusicPlaying} toggleMusic={toggleMusic}
          contactLabel={contactLabel}
          assetNumber={number(opened.index)}
          color={folderColorFor(opened.index)}
          prevColor={folderColorFor((opened.index + projects.length - 1) % projects.length)}
          nextColor={folderColorFor((opened.index + 1) % projects.length)}
          onChange={(index) => {
            setPage(Math.floor(index / pageSize));
            setOpened({ index, paper: "summary" });
          }}
          onNavigateContact={() => {
            window.requestAnimationFrame(() => {
              window.requestAnimationFrame(() => {
                const contactEl = document.getElementById("contact");
                if (!contactEl) return;
                window.history.replaceState(null, "", "#contact");
                if (lenis) {
                  lenis.resize();
                  lenis.scrollTo(contactEl, {
                    duration: 1.4,
                    easing: (x) => 1 - Math.pow(1 - x, 4),
                  });
                } else {
                  contactEl.scrollIntoView({ behavior: "smooth" });
                }
              });
            });
          }}
          onClose={() => {
            setOpened(null);
            setHighlight(undefined);
          }}
          onRestore={() => {
            const target = section.current?.querySelector<HTMLElement>(".archive-tab");
            (origin.current?.isConnected && origin.current.matches(".archive-tab") ? origin.current : target)?.focus({ preventScroll: true });
          }} />
      )}
    </section>
  );
}
