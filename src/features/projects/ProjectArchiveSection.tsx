import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import { useLenis } from "lenis/react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useProjectTitleIntro } from "./useProjectTitleIntro";
import { ProjectDockTitle } from "./ProjectDockTitle";
import type { Paper } from "./ArchiveFolder";
import { useSectionPreload } from "../../hooks/useSectionPreload";
import { useSectionActivity } from "../../hooks/useSectionActivity";
import { archiveArt } from "./archiveArt";
import type { Translation } from "../../types";
import { usePortfolioProjects, type NormalizedProject } from "./usePortfolioProjects";
import "./projectArchive.css";

type Props = {
  t: Translation;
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
const folderColors = ["navy", "emerald", "cobalt", "kraft", "slate", "terracotta", "indigo", "teal"];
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
  t,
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
  const near = useSectionPreload(section, 2);
  // Start the CMS request first. Keep the reader and paper textures out of
  // the transition into Education, unless navigation targets this archive.
  const prepareReader = useSectionPreload(section, 1.25);
  const visible = useSectionActivity(section);
  const { projects, loading } = usePortfolioProjects(t, lang, near || !!returningId);
  const [reader, setReader] = useState<typeof import("./ArchiveFolder")>();
  const [loadFailed, setLoadFailed] = useState(false);
  const intro = useProjectTitleIntro(section, !!returningId);
  const [page, setPage] = useState(0);
  const [highlight, setHighlight] = useState<string>();
  const [mobile, setMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 680px)").matches : false,
  );
  const [opened, setOpened] = useState<{ id: string; paper: Paper } | null>(null);
  const openIndex = opened ? projects.findIndex((project) => project.id === opened.id) : -1;
  const origin = useRef<HTMLElement | null>(null);
  const ArchiveFolder = reader?.ArchiveFolder;
  const FolderPreparation = reader?.FolderPreparation;
  const requested = opened !== null;

  // Resolve the component itself ahead of the click so the first open is synchronous.
  useEffect(() => {
    if (reader || (!prepareReader && !requested)) return;
    let cancelled = false;
    import("./ArchiveFolder").then(module => {
      if (!cancelled) setReader(module);
    }).catch(() => {
      if (!cancelled && requested) {
        setOpened(null);
        setLoadFailed(true);
      }
    });
    return () => { cancelled = true; };
  }, [prepareReader, requested, reader]);

  useEffect(() => {
    if (!reader) return;
    const invalidate = reader.clearFolderLayouts;
    document.fonts?.addEventListener("loadingdone", invalidate);
    window.addEventListener("resize", invalidate);
    return () => {
      document.fonts?.removeEventListener("loadingdone", invalidate);
      window.removeEventListener("resize", invalidate);
    };
  }, [reader]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 680px)");
    const sync = () => setMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const folderColorFor = (index: number) => folderColor(index % pageSize);

  const returnIndex = returningId && !loading ? projects.findIndex((p) => p.id === returningId) : -1;
  useEffect(() => {
    if (returnIndex < 0) return;
    setPage(Math.floor(returnIndex / pageSize));
  }, [returnIndex]);

  // A CMS edit can reorder or remove a folder while this tab is open.
  useEffect(() => {
    if (opened && openIndex < 0) setOpened(null);
    const lastPage = Math.max(0, Math.ceil(projects.length / pageSize) - 1);
    setPage(current => openIndex >= 0 ? Math.floor(openIndex / pageSize) : Math.min(current, lastPage));
  }, [projects.length, opened, openIndex]);

  const start = page * pageSize;
  const rows = projects.slice(start, start + pageSize);
  const candidateIndex = Math.max(0, rows.findIndex(project => project.id === highlight));
  const candidate = rows[candidateIndex];
  const groupedRows = groupArchiveRows(rows, start, mobile);
  const activeRow = groupedRows.findIndex((group) => group.some((item) => item.project.id === highlight));
  const hasActiveRow = activeRow >= 0;
  const heading = id ? "Arsip proyek" : "Project archive";
  const total = String(projects.length).padStart(2, "0");
  const title = id ? "PROYEK SAYA" : "MY PROJECTS";
  const open = (index: number, paper: Paper, trigger: HTMLElement) => {
    setLoadFailed(false);
    origin.current = trigger;
    setHighlight(undefined);
    setOpened({ id: projects[index].id, paper });
  };

  return (
    <section ref={section} id="my-projects" onClick={intro.onClick} tabIndex={-1} aria-labelledby="archive-heading"
      className="project-archive" style={near ? archiveArt : undefined} data-glow-theme={isDark ? "light" : "dark"}>
      {near && (
        <ProjectDockTitle sectionRef={section} sectionTitleText={title} isSectionLight={isDark}
          heroPhase={intro.ready ? "docked" : intro.phase} smoothDock={intro.smoothDock}
          showHeroOverlay={!intro.ready} showDockedTitle={intro.ready} />
      )}
      <div className="archive-index" data-ready={intro.ready} aria-busy={loading} onFocusCapture={intro.finish}>
        <div className="archive-heading showcase-gutter">
          <h2 id="archive-heading">{heading}<sup>{loading ? "…" : total}</sup></h2>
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
                      <div className="archive-meta">
                        <span className="archive-number">{number(displayed.index)} / {total}</span>
                        <strong className="archive-title">{displayed.project.title}</strong>
                      </div>
                      <div className="archive-body">
                        <p className="archive-desc">
                          {displayed.project.desc ||
                            displayed.project.details[0] ||
                            (id
                              ? "Dokumentasi arsip proyek, hasil penerapan, serta lampiran antarmuka dalam berkas lengkap."
                              : "Complete project dossier covering architecture notes, key outcomes, and visual evidence.")}
                        </p>
                        <div className="archive-tags">
                          {displayed.project.category
                            .split(",")
                            .map((tag) => tag.trim())
                            .filter(Boolean)
                            .map((tag, idx) => (
                              <span key={idx} className="archive-tag-pill">{tag}</span>
                            ))}
                        </div>
                      </div>
                      <span className="archive-open-cue">
                        {id ? "Buka berkas" : "Open dossier"}
                        <ArrowUpRight className="archive-arrow" viewBox="6 6 12 12" strokeWidth={1.9} />
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {FolderPreparation && visible && intro.ready && !requested && candidate && (
        <FolderPreparation
          project={candidate}
          assetNumber={number(start + candidateIndex)}
          targeted={!!highlight}
          lang={lang}
        />
      )}
      {loadFailed && (
        <p role="alert" className="text-center">{id ? "Map gagal dimuat. Silakan buka kembali." : "Failed to load. Please reopen the folder."}</p>
      )}
      {opened && !ArchiveFolder && <p role="status">{id ? "Memuat map..." : "Loading folder..."}</p>}
      {opened && openIndex >= 0 && ArchiveFolder && (
        <ArchiveFolder projects={projects} index={openIndex} paper={opened.paper}
          lang={lang} setLang={setLang} light={isDark} setIsDark={setIsDark}
          isMusicPlaying={isMusicPlaying} toggleMusic={toggleMusic}
          contactLabel={contactLabel}
          assetNumber={number(openIndex)}
          color={folderColorFor(openIndex)}
          prevColor={folderColorFor((openIndex + projects.length - 1) % projects.length)}
          nextColor={folderColorFor((openIndex + 1) % projects.length)}
          onChange={(index) => {
            setPage(Math.floor(index / pageSize));
            setOpened({ id: projects[index].id, paper: "summary" });
          }}
          onNavigateContact={() => {
            window.requestAnimationFrame(() => {
              window.requestAnimationFrame(() => {
                const contactEl = document.getElementById("contact");
                if (!contactEl) return;
                const freezeTrack = contactEl.closest<HTMLElement>("[data-contact-freeze-track]");
                const settledY = freezeTrack
                  ? window.scrollY + freezeTrack.getBoundingClientRect().bottom - contactEl.getBoundingClientRect().height
                  : contactEl;
                window.history.replaceState(null, "", "#contact");
                if (lenis) {
                  lenis.resize();
                  lenis.scrollTo(settledY, {
                    duration: 1.4,
                    easing: (x) => 1 - Math.pow(1 - x, 4),
                  });
                } else if (typeof settledY === "number") {
                  window.scrollTo({ top: settledY, behavior: "smooth" });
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
