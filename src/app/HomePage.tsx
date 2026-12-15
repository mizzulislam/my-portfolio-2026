import React, { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion, useMotionValue } from "motion/react";
import { ReactLenis } from "lenis/react";
import { useCareerExperience } from "../hooks/useCareerExperience";
import { useSiteSettings } from "../hooks/useSiteSettings";
import type { Translation } from "../types";

// Layout Components
import { Navbar } from '../components/layout/Navbar';
import { Sidebar } from '../components/layout/Sidebar';
import { Footer } from '../components/layout/Footer';

// Section Components
import { Hero } from '../components/sections/Hero';
import { ModeVideoShowcase } from '../components/sections/ModeVideoShowcase';
import { EducationDeskShowcase } from '../components/sections/EducationDeskShowcase';
import { WorkExperienceDeskShowcase } from '../components/sections/WorkExperienceDeskShowcase';
import { WorkApproachSection } from '../components/sections/WorkApproachSection';
import { PixelTransition } from '../components/ui/PixelTransition';
import { ProjectsShowcaseSection } from '../components/sections/ProjectsShowcaseSection';
import { ProjectArchiveSection } from '../features/projects/ProjectArchiveSection';
import { usePortfolioProjects } from '../features/projects/usePortfolioProjects';
import { IdentityShowcase } from '../components/sections/IdentityShowcase';
import { HobbyMap } from '../components/ui/creative-ledger/HobbyMap';
import { KineticMarquee } from '../components/ui/creative-ledger/KineticMarquee';
import { Skills } from '../components/sections/Skills';
import { Certifications } from '../components/sections/Certifications';
import { Contact } from '../components/sections/Contact';

const workSectionId = "experience-showcase";
const educationSectionId = "education-showcase";
const navEnKeys = ['mode-showcase', educationSectionId, workSectionId, 'my-projects', 'skills', 'certifications'];

interface HomePageProps {
  t: Translation;
  lang: "id" | "en";
  setLang: (lang: "id" | "en") => void;
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  isMusicPlaying: boolean;
  toggleMusic: () => void;
  identityMode: "analyst" | "creator";
  setIdentityMode: (mode: "analyst" | "creator") => void;
  section3Slide: "education" | "work";
  setSection3Slide: (slide: "education" | "work") => void;
}

export default function HomePage({
  t, lang, setLang, isDark, setIsDark, isMusicPlaying, toggleMusic,
  identityMode, setIdentityMode, section3Slide, setSection3Slide,
}: HomePageProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isTechnicalScannerActive, setIsTechnicalScannerActive] = useState(false);
  const globalMouseX = useMotionValue(0);
  const globalMouseY = useMotionValue(0);
  const [isSkillsHovering, setIsSkillsHovering] = useState(false);
  const skillsSectionRef = useRef<HTMLDivElement>(null);
  const [deskNavigation, setDeskNavigation] = useState<{ id: string; direct: boolean } | null>(() => {
    const id = window.location.hash.slice(1);
    return id === "my-projects" || id === "project-carousel" ? { id, direct: true } : null;
  });
  const portfolio = usePortfolioProjects(t, lang);
  const careerExperience = useCareerExperience(lang);
  const { full_name, landing_content } = useSiteSettings();

  const navigateToDesk = (id: string) => {
    if (id === workSectionId || id === educationSectionId) {
      setSection3Slide(id === workSectionId ? "work" : "education");
    } else if (id !== "my-projects") return false;
    setDeskNavigation({ id, direct: false });
    return true;
  };

  useEffect(() => {
    const openLinkedDesk = () => {
      const hash = window.location.hash.slice(1);
      const id = hash === "experience" ? workSectionId : hash;
      if (id !== workSectionId && id !== educationSectionId) return;

      setSection3Slide(id === workSectionId ? "work" : "education");
      setDeskNavigation({ id, direct: true });
    };

    openLinkedDesk();
    window.addEventListener("hashchange", openLinkedDesk);
    return () => window.removeEventListener("hashchange", openLinkedDesk);
  }, [setSection3Slide]);

  useEffect(() => {
    if (!deskNavigation) return;
    const { id, direct } = deskNavigation;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (!target) return;
      const instant = direct || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.history.replaceState(window.history.state, "", `#${id}`);
      window.scrollTo({ top: window.scrollY + target.getBoundingClientRect().top, behavior: instant ? "instant" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [deskNavigation]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleGlobalMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    globalMouseX.set(clientX);
    globalMouseY.set(clientY);
  };

  return (
    <ReactLenis root>
      <div
        className={`min-h-screen w-full overflow-x-clip font-sans transition-colors duration-500 ${isDark ? "bg-[#020617] text-slate-200" : "bg-slate-50 text-slate-900"}`}
      >

      <Sidebar
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
        isDark={isDark}
        setIsDark={setIsDark}
        lang={lang}
        setLang={setLang}
        toggleMusic={toggleMusic}
        isMusicPlaying={isMusicPlaying}
        t={t}
        navEnKeys={navEnKeys}
        onNavigateSection={navigateToDesk}
      />

      <Navbar
        scrolled={scrolled}
        isDark={isDark}
        setIsDark={setIsDark}
        lang={lang}
        setLang={setLang}
        toggleMusic={toggleMusic}
        isMusicPlaying={isMusicPlaying}
        setIsMenuOpen={setIsMenuOpen}
        t={t}
        navEnKeys={navEnKeys}
        onNavigateSection={navigateToDesk}
      />

      <main>
        <Hero
          isDark={isDark}
          t={t}
          lang={lang}
          mode={identityMode}
          setMode={setIdentityMode}
          skipIntro={deskNavigation !== null}
        />
        <ModeVideoShowcase isDark={isDark} lang={lang} skipIntro={deskNavigation !== null} />
        <div className="relative z-20 bg-background">
          {/* Section 3: Horizontal Carousel between Education & Work/Organization */}
          <div className="relative w-full overflow-hidden">
            <motion.div
              initial={false}
              animate={{ x: section3Slide === "education" ? "0%" : "-50%" }}
              transition={{
                duration: 0.52,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex w-[200%] items-stretch will-change-transform"
            >
              <div
                className={
                  section3Slide === "education"
                    ? "w-1/2 shrink-0"
                    : "w-1/2 shrink-0 pointer-events-none"
                }
              >
                <EducationDeskShowcase
                  isDark={isDark}
                  lang={lang}
                  isActive={section3Slide === "education"}
                  autoStartGuide={!isMenuOpen}
                  onPrevSection={() => setSection3Slide("work")}
                  onNextSection={() => setSection3Slide("work")}
                />
              </div>
              <div
                className={
                  section3Slide === "work"
                    ? "w-1/2 shrink-0"
                    : "w-1/2 shrink-0 pointer-events-none"
                }
              >
                <WorkExperienceDeskShowcase
                  isDark={isDark}
                  lang={lang}
                  workExperience={careerExperience.work}
                  organizationExperience={careerExperience.org}
                  isExperienceLoading={careerExperience.loading}
                  experienceFailed={careerExperience.failed}
                  content={landing_content}
                  fullName={full_name}
                  isActive={section3Slide === "work"}
                  autoStartGuide={!isMenuOpen}
                  onPrevSection={() => setSection3Slide("education")}
                  onNextSection={() => setSection3Slide("education")}
                />
              </div>
            </motion.div>
          </div>
          <div className="relative">
            <WorkApproachSection isDark={isDark} lang={lang} mode={identityMode} content={landing_content.work_approach} />
            <PixelTransition isDark={isDark} />
            <ProjectArchiveSection
              {...portfolio}
              isDark={isDark}
              setIsDark={setIsDark}
              lang={lang}
              setLang={setLang}
              isMusicPlaying={isMusicPlaying}
              toggleMusic={toggleMusic}
              contactLabel={t.contactBtn}
            />
            <ProjectsShowcaseSection {...portfolio} isDark={isDark} lang={lang} />
          </div>
        {identityMode === "creator" && (
          <>
            <IdentityShowcase isDark={isDark} t={t} lang={lang} mode={identityMode} />
            <section id="hobby-map" className="py-14 px-4 sm:px-6 max-w-7xl mx-auto">
              <HobbyMap />
            </section>
          </>
        )}
        <KineticMarquee
          items={[
            "Sharia Accounting",
            "Tax Compliance",
            "Financial Analysis",
            "Visual Storytelling",
            "Photography",
            "Songwriting & Guitar",
            "Graphic Design",
          ]}
        />
        <Skills
          lang={lang}
          isDark={isDark}
          t={t}
          skillsSectionRef={skillsSectionRef}
          handleGlobalMouseMove={handleGlobalMouseMove}
          isTechnicalScannerActive={isTechnicalScannerActive}
          setIsTechnicalScannerActive={setIsTechnicalScannerActive}
          globalMouseX={globalMouseX}
          globalMouseY={globalMouseY}
          isSkillsHovering={isSkillsHovering}
          setIsSkillsHovering={setIsSkillsHovering}
        />
        <Certifications isDark={isDark} t={t} lang={lang} />
        <Contact isDark={isDark} t={t} lang={lang} />
        </div>
      </main>

      <Footer isDark={isDark} />

      {/* Music Notifier at Bottom Right */}
      <AnimatePresence>
        {isMusicPlaying && (
          <div className="fixed bottom-6 right-6 z-[100]">
            <MusicPlayingIndicator isDark={isDark} />
          </div>
        )}
      </AnimatePresence>
      </div>
    </ReactLenis>
  );
}

function MusicPlayingIndicator({ isDark }: { isDark: boolean }) {
  return (
    <div className={`px-5 py-3 rounded-2xl border backdrop-blur-md flex items-center gap-3 shadow-2xl ${isDark ? 'bg-slate-900/80 border-white/10' : 'bg-white/80 border-slate-200'}`}>
      <div className="flex gap-0.5 items-end h-4">
        {[0.4, 0.7, 0.3, 0.9, 0.5].map((h, i) => (
          <div
            key={i}
            className="w-0.5 bg-blue-500 rounded-full animate-music-bar"
            style={{
              animationDelay: `${i * 0.1}s`,
              height: `${h * 100}%`
            }}
          />
        ))}
      </div>
      <div className="flex flex-col">
        <span className={`text-[8px] font-black uppercase tracking-widest opacity-50 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Now Playing
        </span>
        <span className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
          Perunggu - Gemilang
        </span>
      </div>
    </div>
  );
}
