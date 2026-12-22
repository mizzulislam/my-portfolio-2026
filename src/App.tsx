/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { Routes, Route, Outlet, useLocation } from "react-router-dom";
import { MotionConfig } from 'motion/react';
const ProjectPage = lazy(() =>
  import("./features/projects/ProjectPage").then((m) => ({ default: m.ProjectPage })),
);
import { translations } from './constants';
import { Toaster } from "./components/ui/sonner";
import { OverlayScrollbar } from "./components/layout/OverlayScrollbar";
import { PageReady } from "./components/layout/PageReady";
import { trackPublicRouteVisit } from "./lib/homeReturnState";
import type { PortfolioMode } from "./types/portfolioMode";

import { usePortfolioCertifications } from "./hooks/usePortfolioCertifications";
import { CertificateBoundary } from "./features/certifications/CertificateBoundary";
import { policyPages } from "./features/policies/pages";

function PublicPortfolio({ lang }: { lang: "id" | "en" }) {
  return <Outlet context={usePortfolioCertifications(translations[lang], lang)} />;
}

const CertificateArchivePage = lazy(() => import("./features/certifications/CertificateArchivePage"));
const HomePage = lazy(() => import("./app/HomePage"));
const PolicyPage = lazy(() => import("./features/policies/PolicyPage"));
const Login = lazy(() => import("./components/Login"));
const Admin = lazy(() => import("./components/Admin"));
const AboutDetailPage = lazy(() => import("./components/AboutDetailPage"));

export default function App() {
  const [lang, setLang] = useState<'en' | 'id'>('id');
  const [isDark, setIsDark] = useState(true);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [identityMode, setIdentityMode] = useState<PortfolioMode>(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mode") === "seni"
      ? "creator"
      : "analyst",
  );
  const [section3Slide, setSection3Slide] = useState<'education' | 'work'>('education');
  const { pathname } = useLocation();
  trackPublicRouteVisit(pathname);
  const audioRef = useRef<HTMLAudioElement>(null);
  const userToggledMusicRef = useRef(false);

  const t = translations[lang];

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const pathname = window.location.pathname;
    if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return;
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;
    const events: (keyof WindowEventMap)[] = ["pointerup", "touchend", "click", "keydown"];

    const cleanupListeners = () => {
      events.forEach((evt) => window.removeEventListener(evt, handleGesture, true));
    };

    const handleGesture = (event: Event) => {
      if (cancelled || userToggledMusicRef.current) {
        cleanupListeners();
        return;
      }
      const target = event.target as Element | null;
      if (target?.closest?.("[data-music-toggle]")) return;
      audio
        .play()
        .then(() => {
          if (!cancelled) cleanupListeners();
        })
        .catch(() => {});
    };

    events.forEach((evt) =>
      window.addEventListener(evt, handleGesture, { capture: true, passive: true }),
    );

    audio
      .play()
      .then(() => {
        if (!cancelled) cleanupListeners();
      })
      .catch(() => {
        // Browsers block unmuted autoplay before a user gesture; first interaction starts it.
      });

    return () => {
      cancelled = true;
      cleanupListeners();
    };
  }, []);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    userToggledMusicRef.current = true;
    if (!audio.paused) {
      audio.pause();
      setIsMusicPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsMusicPlaying(true))
        .catch(() => setIsMusicPlaying(false));
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <Toaster theme={isDark ? "dark" : "light"} />
      <OverlayScrollbar isDark={isDark} />
      <audio
        ref={audioRef}
        autoPlay
        loop
        preload="auto"
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
        onEnded={() => setIsMusicPlaying(false)}
        src="/assets/portfolio/perunggu-gemilang.mp3"
      />
      <Suspense fallback={null}>
      <PageReady lang={lang} />
      <Routes>
      {policyPages.map(({ path }) => (
        <Route key={path} path={path} element={
          <PolicyPage path={path} modeQuery={identityMode === "creator" ? "?mode=seni" : ""}
            lang={lang} setLang={setLang} isDark={isDark} setIsDark={setIsDark}
            isMusicPlaying={isMusicPlaying} toggleMusic={toggleMusic} contactLabel={t.contactBtn} />
        } />
      ))}
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/admin/projects/edit-detail/:id" element={<Admin />} />
      <Route path="/admin/projects/preview/:id" element={<Admin />} />
      <Route
        path="/project/:id"
        element={
          <ProjectPage
            isDark={isDark}
            setIsDark={setIsDark}
            lang={lang}
            setLang={setLang}
            toggleMusic={toggleMusic}
            isMusicPlaying={isMusicPlaying}
            modeQuery={identityMode === "creator" ? "?mode=seni" : ""}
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
            identityMode={identityMode}
          />
        }
      />
      <Route element={<PublicPortfolio lang={lang} />}>
      <Route path="/certifications/:id?" element={
        <CertificateBoundary lang={lang} returnHome={identityMode === "creator" ? "/?mode=seni#certifications" : "/#certifications"}>
          <CertificateArchivePage lang={lang} setLang={setLang} isDark={isDark} setIsDark={setIsDark}
            isMusicPlaying={isMusicPlaying} toggleMusic={toggleMusic} contactLabel={t.contactBtn} mode={identityMode} />
        </CertificateBoundary>
      } />
      <Route
        path="/"
        element={
          <HomePage
            t={t}
            lang={lang}
            setLang={setLang}
            isDark={isDark}
            setIsDark={setIsDark}
            isMusicPlaying={isMusicPlaying}
            toggleMusic={toggleMusic}
            identityMode={identityMode}
            setIdentityMode={setIdentityMode}
            section3Slide={section3Slide}
            setSection3Slide={setSection3Slide}
          />
        }
      />
      </Route>
      </Routes>
      </Suspense>
    </MotionConfig>
  );
}
