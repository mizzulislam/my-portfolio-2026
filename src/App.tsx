/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Outlet, useLocation } from "react-router-dom";
import { MotionConfig } from 'motion/react';
const ProjectPage = lazy(() =>
  import("./features/projects/ProjectPage").then((m) => ({ default: m.ProjectPage })),
);
import { RouteBoundary, RouteFallback } from "./app/RouteBoundary";
import { ThemeContext } from "./app/ThemeContext";
import { translations } from './constants';
import { Toaster } from "./components/ui/sonner";
import { OverlayScrollbar } from "./components/layout/OverlayScrollbar";
import { PageReady } from "./components/layout/PageReady";
import { usePortfolioMusic } from "./hooks/usePortfolioMusic";
import { trackPublicRouteVisit } from "./lib/homeReturnState";
import type { PortfolioMode } from "./types/portfolioMode";

import { useCertificationOutletContext } from "./hooks/usePortfolioCertifications";
import { CertificateBoundary } from "./features/certifications/CertificateBoundary";
import { policyPages } from "./features/policies/pages";

function PublicPortfolio({ lang }: { lang: "id" | "en" }) {
  return <Outlet context={useCertificationOutletContext(translations[lang], lang)} />;
}

import HomePage from "./app/HomePage";
const CertificateArchivePage = lazy(() => import("./features/certifications/CertificateArchivePage"));
const PolicyPage = lazy(() => import("./features/policies/PolicyPage"));
const Login = lazy(() => import("./components/Login"));
const Admin = lazy(() => import("./components/Admin"));
const AboutDetailPage = lazy(() => import("./components/AboutDetailPage"));

export default function App() {
  const [lang, setLang] = useState<'en' | 'id'>('id');
  const [isDark, setIsDark] = useState(true);
  const [identityMode, setIdentityMode] = useState<PortfolioMode>(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mode") === "seni"
      ? "creator"
      : "analyst",
  );
  const [section3Slide, setSection3Slide] = useState<'education' | 'work'>('education');
  const { pathname } = useLocation();
  trackPublicRouteVisit(pathname);
  const { audioRef, setIsMusicPlaying, toggleMusic, attemptScrollPlay, handleScrollMusicProgress } = usePortfolioMusic(pathname);
  const t = translations[lang];

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const home = identityMode === "creator" ? "/?mode=seni" : "/";
  return (
    <ThemeContext.Provider value={{ isDark, setIsDark }}>
    <MotionConfig reducedMotion="user">
      <Toaster theme={isDark ? "dark" : "light"} />
      <OverlayScrollbar isDark={isDark} />
      <audio
        ref={audioRef}
        loop
        preload="none"
        onPlaying={() => setIsMusicPlaying(true)}
        onError={() => setIsMusicPlaying(false)}
        onPause={() => setIsMusicPlaying(false)}
        onEnded={() => setIsMusicPlaying(false)}
        src="/assets/portfolio/perunggu-gemilang.mp3"
      />
      <RouteBoundary lang={lang} home={home}>
      <Suspense fallback={null}>
      <PageReady lang={lang} />
      <Routes>
      {policyPages.map(({ path }) => (
        <Route key={path} path={path} element={
          <PolicyPage path={path} modeQuery={identityMode === "creator" ? "?mode=seni" : ""}
            lang={lang} setLang={setLang} isDark={isDark} setIsDark={setIsDark}
            toggleMusic={toggleMusic} contactLabel={t.contactBtn} />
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
            toggleMusic={toggleMusic} contactLabel={t.contactBtn} mode={identityMode} />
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
            toggleMusic={toggleMusic}
            onHeroScrollStart={attemptScrollPlay}
            onScrollMusicProgress={handleScrollMusicProgress}
            identityMode={identityMode}
            setIdentityMode={setIdentityMode}
            section3Slide={section3Slide}
            setSection3Slide={setSection3Slide}
          />
        }
      />
      </Route>
      <Route path="*" element={<RouteFallback lang={lang} home={home} />} />
      </Routes>
      </Suspense>
      </RouteBoundary>
    </MotionConfig>
    </ThemeContext.Provider>
  );
}
