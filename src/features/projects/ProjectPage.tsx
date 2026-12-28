import { lazy, Suspense, useLayoutEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { SmartEdgePanel } from "@/src/components/layout/SmartEdgePanel";
import { SubpageFooter } from "@/src/components/layout/SubpageFooter";
import { SiteSettingsContext, useSiteSettings } from "@/src/hooks/useSiteSettings";
import {
  clearSubpageReturnState,
  getSubpageReturnTarget,
  markReturningToHome,
} from "@/src/lib/homeReturnState";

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
  const settings = useSiteSettings();
  const copy = settings.landing_content.projects_overview;
  const navigate = useNavigate();
  const backTo = `/${modeQuery}#my-projects`;
  const idLang = lang === "id";
  const identityMode = modeQuery === "?mode=seni" ? "creator" : "analyst";
  const backReturn = getSubpageReturnTarget(backTo, { projectId: id });
  const archiveBackTo = `/${modeQuery}#my-projects`;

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
      <header className="relative z-40 border-b bg-card/95 backdrop-blur-md dark:bg-background/95">
        <div className={`${projectGutter} flex min-h-14 items-center justify-between gap-4 py-2.5 md:min-h-16 md:py-3`}>
          <nav aria-label={idLang ? "Jejak navigasi" : "Breadcrumb"} className="min-w-0 font-sans text-[0.74rem] font-medium leading-[1.2] whitespace-nowrap min-[681px]:text-[0.78rem]">
            <ol className="flex items-center overflow-hidden text-ellipsis">
              <li className="flex items-center">
                <Link
                  to={archiveBackTo}
                  state={{ explicitSectionTarget: true }}
                  onClick={clearSubpageReturnState}
                  className="inline-flex min-h-8 items-center hover:underline hover:underline-offset-[0.25em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {idLang ? "Proyek Saya" : "My Projects"}
                </Link>
              </li>
              <li className="flex items-center">
                <span aria-hidden="true" className="mx-[0.45rem] opacity-60 min-[681px]:mx-[0.65rem]">/</span>
                <Link
                  to={archiveBackTo}
                  state={{ ...backReturn.state, openFolderId: id }}
                  onClick={markReturningToHome}
                  className="inline-flex min-h-8 items-center hover:underline hover:underline-offset-[0.25em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {idLang ? "Arsip Proyek" : "Project Archive"}
                </Link>
              </li>
              <li aria-current="page" className="flex min-w-0 items-center text-foreground/68">
                <span aria-hidden="true" className="mx-[0.45rem] opacity-60 min-[681px]:mx-[0.65rem]">/</span>
                <span className="truncate">{idLang ? "Detail Proyek" : "Project Details"}</span>
              </li>
            </ol>
          </nav>
        </div>
      </header>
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
