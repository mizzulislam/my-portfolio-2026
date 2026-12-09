/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, useLocation } from "react-router-dom";
import Login from "./components/Login";
import Admin from "./components/Admin";
import ProjectDetail from "./components/ProjectDetail";
import AboutDetailPage from "./components/AboutDetailPage";
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { translations } from './constants';
import { Toaster } from "./components/ui/sonner";
import { useMotionValue } from "motion/react";
import { ReactLenis } from 'lenis/react';
import { useCareerExperience } from './hooks/useCareerExperience';

// Layout Components
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { Footer } from './components/layout/Footer';
import { OverlayScrollbar } from './components/layout/OverlayScrollbar';

// Section Components
import { Hero } from './components/sections/Hero';
import { ModeVideoShowcase } from './components/sections/ModeVideoShowcase';
import { EducationDeskShowcase } from './components/sections/EducationDeskShowcase';
import { WorkExperienceDeskShowcase } from './components/sections/WorkExperienceDeskShowcase';
import { IdentityShowcase } from './components/sections/IdentityShowcase';
import { HobbyMap } from './components/ui/creative-ledger/HobbyMap';
import { Experience } from './components/sections/Experience';
import { Projects } from './components/sections/Projects';
import { Skills } from './components/sections/Skills';
import { Certifications } from './components/sections/Certifications';
import { Contact } from './components/sections/Contact';

export default function App() {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const [lang, setLang] = useState<'en' | 'id'>('id');
  const [isDark, setIsDark] = useState(true);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'work' | 'org'>('work');
  const [scrolled, setScrolled] = useState(false);
  const [identityMode, setIdentityMode] = useState<"analyst" | "creator">("analyst");
  const [section3Slide, setSection3Slide] = useState<'education' | 'work'>('education');
  const [isTechnicalScannerActive, setIsTechnicalScannerActive] = useState(false);
  const globalMouseX = useMotionValue(0);
  const globalMouseY = useMotionValue(0);
  const [isSkillsHovering, setIsSkillsHovering] = useState(false);
  const skillsSectionRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const t = translations[lang];
  const careerExperience = useCareerExperience(t, lang, isHome);
  const navEnKeys = ['mode-showcase', 'education-showcase', 'experience', 'projects', 'skills', 'certifications'];

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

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

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (isMusicPlaying) { 
      audioRef.current.pause(); 
    } else { 
      audioRef.current.play().catch(() => {}); 
    }
    setIsMusicPlaying(!isMusicPlaying);
  };

  return (
    <MotionConfig reducedMotion="user">
      <Toaster theme={isDark ? "dark" : "light"} />
      <OverlayScrollbar isDark={isDark} />
      <audio
        ref={audioRef}
        loop
        src="/assets/portfolio/perunggu-gemilang.mp3"
      />
      <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/admin/projects/edit-detail/:id" element={<Admin />} />
      <Route
        path="/project/:id"
        element={
          <ProjectDetail
            isDark={isDark}
            setIsDark={setIsDark}
            lang={lang}
            setLang={setLang}
          />
        }
      />
      <Route
        path="/about-me"
        element={
          <AboutDetailPage
            isDark={isDark}
            setIsDark={setIsDark}
            lang={lang}
            setLang={setLang}
            toggleMusic={toggleMusic}
            isMusicPlaying={isMusicPlaying}
            contactLabel={t.contactBtn}
            aboutText={t.aboutText}
            stat1={t.stat1}
            stat2={t.stat2}
          />
        }
      />
      <Route
        path="/"
        element={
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
            />

            <main>
              <Hero
                isDark={isDark}
                t={t}
                lang={lang}
                mode={identityMode}
                setMode={setIdentityMode}
              />
              <ModeVideoShowcase isDark={isDark} lang={lang} />
              <div className="relative z-20 bg-background">
                {/* Section 3: Horizontal Carousel between Education & Work/Organization */}
                <div className="relative w-full overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ x: section3Slide === "education" ? "0%" : "-50%" }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 30,
                      mass: 0.9,
                    }}
                    className="flex w-[200%] items-stretch"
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
                        isActive={section3Slide === "work"}
                        onPrevSection={() => setSection3Slide("education")}
                        onNextSection={() => setSection3Slide("education")}
                      />
                    </div>
                  </motion.div>
                </div>
                <IdentityShowcase
                isDark={isDark}
                t={t}
                lang={lang}
                mode={identityMode}
              />
              {identityMode === "creator" && (
                <section id="hobby-map" className="py-14 px-4 sm:px-6 max-w-7xl mx-auto">
                  <HobbyMap />
                </section>
              )}
              <Experience
                isDark={isDark}
                t={t}
                data={careerExperience}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                lang={lang}
              />
              <Projects isDark={isDark} t={t} lang={lang} />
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
        }
      />
      </Routes>
    </MotionConfig>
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
