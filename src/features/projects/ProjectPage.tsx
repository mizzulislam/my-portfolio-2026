import { lazy, Suspense, useLayoutEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, Moon, Sun } from "lucide-react";

const ProjectDetail = lazy(() => import("@/src/components/ProjectDetail"));

export type ProjectLanguage = "id" | "en";
export const projectGutter = "mx-auto w-full max-w-7xl px-6 sm:px-10 md:px-14";
export const projectAction = "glow-border-control group inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-sm [&_svg]:size-4";

export function ProjectLoading({ lang }: { lang: ProjectLanguage }) {
  return (
    <div role="status" className={projectGutter}>
      <div className="grid items-center gap-8 border-b py-10 sm:py-12 lg:grid-cols-2 lg:gap-14">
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

export function ProjectPage({ isDark, setIsDark, lang, setLang }: {
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  lang: ProjectLanguage;
  setLang: (lang: ProjectLanguage) => void;
}) {
  const { id } = useParams();
  const { state } = useLocation();
  const backTo = state?.fromCarousel ? "/#project-carousel" : "/#my-projects";
  const idLang = lang === "id";
  const themeTitle = idLang ? (isDark ? "Gunakan tema terang" : "Gunakan tema gelap")
    : (isDark ? "Use light theme" : "Use dark theme");

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("project-main")?.focus({ preventScroll: true });
  }, [id]);

  return (
    <div lang={lang} className="min-h-screen bg-card text-foreground dark:bg-background">
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur-md dark:bg-background/95">
        <nav className={`${projectGutter} flex min-h-16 items-center justify-between gap-2 sm:min-h-20`}>
          <div className="flex items-center gap-3 sm:gap-6">
            <Link to="/" aria-label={idLang ? "Beranda" : "Home"} className="hidden size-11 place-items-center focus-visible:outline-2 focus-visible:outline-ring min-[380px]:grid">
              <img src={`/assets/creative-ledger/brand/${isDark ? "dark" : "light"}-mode-logo.svg`} className="w-10" alt="" />
            </Link>
            <span aria-hidden="true" className="hidden h-6 w-px bg-border min-[380px]:block" />
            <Link to={backTo} state={{ projectId: id }} className={`${projectAction} -ml-3 border-transparent px-3`}>
              <span aria-hidden="true" className="glow-border-stroke" />
              <ArrowLeft aria-hidden="true" className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-translate-x-0.5" />
              {idLang ? "Proyek Saya" : "My Projects"}
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={`${projectAction} w-11 border-input`} aria-label={idLang ? "Switch to English" : "Ganti ke bahasa Indonesia"} onClick={() => setLang(idLang ? "en" : "id")}>
              <span aria-hidden="true" className="glow-border-stroke" />
              {lang.toUpperCase()}
            </button>
            <button type="button" className={`${projectAction} w-11 border-input`} title={themeTitle} aria-label={themeTitle} onClick={() => setIsDark(!isDark)}>
              <span aria-hidden="true" className="glow-border-stroke" />
              {isDark ? <Sun /> : <Moon />}
            </button>
          </div>
        </nav>
      </header>
      <main id="project-main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<ProjectLoading lang={lang} />}>
          <ProjectDetail key={id} id={id} lang={lang} />
        </Suspense>
      </main>
    </div>
  );
}
