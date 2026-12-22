import { lazy, Suspense, useLayoutEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SmartEdgePanel } from "@/src/components/layout/SmartEdgePanel";
import { SubpageFooter } from "@/src/components/layout/SubpageFooter";
import { useSiteSettings } from "@/src/hooks/useSiteSettings";
import {
  clearSubpageReturnState,
  getSubpageReturnTarget,
  markReturningToHome,
} from "@/src/lib/homeReturnState";
import { useDocumentSeo, SITE_NAME } from "@/src/lib/seo";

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
  isMusicPlaying: boolean;
  modeQuery?: string;
}) {
  const { id } = useParams();
  const copy = useSiteSettings().landing_content.projects_overview;
  const navigate = useNavigate();
  const backTo = `/${modeQuery}#my-projects`;
  const idLang = lang === "id";
  const identityMode = modeQuery === "?mode=seni" ? "creator" : "analyst";
  const logoReturn = getSubpageReturnTarget(`/${modeQuery}`);
  const backReturn = getSubpageReturnTarget(backTo, { projectId: id });

  useDocumentSeo({
    title: idLang ? `Detail Proyek — ${SITE_NAME}` : `Project Details — ${SITE_NAME}`,
    description: idLang
      ? `Dokumentasi dan studi kasus proyek karya ${SITE_NAME}.`
      : `Project documentation and case study by ${SITE_NAME}.`,
    path: id ? `/project/${id}` : "/project",
    type: "article",
    lang,
  });

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("project-main")?.focus({ preventScroll: true });
  }, [id]);

  return (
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
        <nav className={`${projectGutter} flex min-h-14 items-center justify-between gap-2 sm:min-h-16`}>
          <div className="flex items-center gap-3 sm:gap-6">
            <Link to={logoReturn.to} state={logoReturn.state} onClick={markReturningToHome} aria-label={idLang ? "Beranda" : "Home"} className="hidden size-11 place-items-center focus-visible:outline-2 focus-visible:outline-ring min-[380px]:grid">
              <img src={`/assets/creative-ledger/brand/${isDark ? "dark" : "light"}-mode-logo.svg`} className="w-10" alt="" />
            </Link>
            <span aria-hidden="true" className="hidden h-6 w-px bg-border min-[380px]:block" />
            <Link to={backReturn.to} aria-label={copy.back[lang] || (idLang ? "Kembali" : "Back")} state={backReturn.state} onClick={markReturningToHome} className={`${projectAction} -ml-3 border-transparent px-3`}>
              <span aria-hidden="true" className="glow-border-stroke" />
              <ArrowLeft aria-hidden="true" className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-translate-x-0.5" />
              {copy.back[lang]}
            </Link>
          </div>
        </nav>
      </header>
      <main id="project-main" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<ProjectLoading lang={lang} />}>
          <ProjectDetail key={id} id={id} lang={lang} />
        </Suspense>
      </main>
      <SubpageFooter isDark={isDark} lang={lang} identityMode={identityMode} />
    </div>
  );
}
