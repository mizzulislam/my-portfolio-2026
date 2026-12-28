import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import { getCachedProjects } from "@/src/lib/api/projects";
import { readPortfolioRows } from "@/src/lib/api/readPortfolioRows";
import { folderNumber } from "./folderNumber";
import { SubpageBreadcrumb, SubpageHeader } from "@/src/components/layout/SubpageBreadcrumb";
import { useNavigate, useParams } from "react-router-dom";
import { SmartEdgePanel } from "@/src/components/layout/SmartEdgePanel";
import { SubpageFooter } from "@/src/components/layout/SubpageFooter";
import { SiteSettingsContext, useSiteSettings } from "@/src/hooks/useSiteSettings";
import {
  clearSubpageReturnState,
  getSubpageReturnTarget,
  markReturningToHome,
} from "@/src/lib/homeReturnState";

function useFolderNumber(id?: string) {
  const [archive, setArchive] = useState(getCachedProjects);
  useEffect(() => {
    if (archive) return;
    const controller = new AbortController();
    // Deep links have no archive cache. Use its exact sort order, including ties.
    readPortfolioRows("projects", "id,title", controller.signal)
      .then(rows => { if (!controller.signal.aborted) setArchive(rows); })
      .catch(() => { /* Keep the folder link usable without guessing its number. */ });
    return () => controller.abort();
  }, [archive, id]);
  const index = archive?.findIndex(project => String(project.id) === id) ?? -1;
  return index < 0 ? null : folderNumber(index);
}

const ProjectDetail = lazy(() => import("@/src/components/ProjectDetail"));

export type ProjectLanguage = "id" | "en";
export const projectGutter = "mx-auto w-full max-w-7xl px-6 sm:px-10 md:px-14";
export const projectAction = "glow-border-control group inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-sm [&_svg]:size-4";

export function ProjectLoading({ lang }: { lang: ProjectLanguage }) {
  return (
    <div role="status" className={projectGutter}>
      <div className="grid items-center gap-8 border-b pt-5 pb-9 sm:pt-6 sm:pb-11 lg:grid-cols-2 lg:gap-14">
        <div>
          <p className="showcase-title-text text-muted-foreground">
            <span className="size-2 rounded-full bg-primary motion-safe:animate-pulse" />
            {lang === "id" ? "Memuat detail proyek…" : "Loading project details…"}
          </p>
          <div aria-hidden="true" className="mt-6 space-y-3 motion-safe:animate-pulse">
            <div className="h-9 w-11/12 rounded-md bg-muted sm:h-12" />
            <div className="h-9 w-3/4 rounded-md bg-muted sm:h-12" />
            <div className="h-9 w-1/2 rounded-md bg-muted sm:h-12" />
            <div className="mt-7 h-4 rounded bg-muted" />
            <div className="h-4 w-4/5 rounded bg-muted" />
          </div>
        </div>
        <div aria-hidden="true" className="aspect-[4/3] bg-muted motion-safe:animate-pulse" />
      </div>
      <div aria-hidden="true" className="mt-10 h-6 w-1/3 rounded bg-muted motion-safe:animate-pulse" />
    </div>
  );
}

export function ProjectPage({
  isDark,
  setIsDark,
  lang,
  setLang,
  toggleMusic,
  isMusicPlaying,
  modeQuery = "",
}: {
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  lang: ProjectLanguage;
  setLang: (lang: ProjectLanguage) => void;
  toggleMusic: () => void;
  isMusicPlaying?: boolean;
  modeQuery?: string;
}) {
  const { id } = useParams();
  const number = useFolderNumber(id);
  const settings = useSiteSettings();
  const copy = settings.landing_content.projects_overview;
  const navigate = useNavigate();
  const backTo = `/${modeQuery}#my-projects`;
  const idLang = lang === "id";
  const identityMode = modeQuery === "?mode=seni" ? "creator" : "analyst";
  const backReturn = getSubpageReturnTarget(backTo, { projectId: id });

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("project-main")?.focus({ preventScroll: true });
  }, [id]);

  return (
    <SiteSettingsContext.Provider value={settings}>
    <div lang={lang} className="flex min-h-screen flex-col bg-card text-foreground dark:bg-background">
      <SmartEdgePanel
        isDark={isDark}
        setIsDark={setIsDark}
        lang={lang}
        setLang={setLang}
        toggleMusic={toggleMusic}
        isMusicPlaying={isMusicPlaying}
        contactLabel={copy.contact[lang].trim()}
        contactHref={`/${modeQuery}#contact`}
        onContactClick={() => {
          clearSubpageReturnState();
          navigate(`/${modeQuery}#contact`, { state: { explicitSectionTarget: true } });
        }}
      />
      <SubpageHeader className="sticky top-0 z-40 pb-px">
        <div className={`${projectGutter} flex min-h-14 items-center justify-between gap-4 py-2.5 md:min-h-16 md:py-3`}>
          <SubpageBreadcrumb
            lang={lang}
            parents={[
              {
                label: idLang ? "Proyek" : "Projects",
                to: backTo,
                state: { explicitSectionTarget: true },
                onClick: clearSubpageReturnState,
              },
              {
                label: [idLang ? "Map" : "Folder", number].filter(Boolean).join(" "),
                to: backTo,
                state: { ...backReturn.state, openFolderId: id },
                onClick: markReturningToHome,
              },
            ]}
            current={idLang ? "Detail Proyek" : "Project Details"}
          />
        </div>
      </SubpageHeader>
      <main id="project-main" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<ProjectLoading lang={lang} />}>
          <ProjectDetail key={id} id={id} lang={lang} />
        </Suspense>
      </main>
      <SubpageFooter isDark={isDark} lang={lang} identityMode={identityMode} />
    </div>
    </SiteSettingsContext.Provider>
  );
}
