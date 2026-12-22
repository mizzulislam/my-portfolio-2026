/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Routes, Route, Outlet, useLocation } from "react-router-dom";
import { MotionConfig } from 'motion/react';
const ProjectPage = lazy(() =>
  import("./features/projects/ProjectPage").then((m) => ({ default: m.ProjectPage })),
);
import { translations } from './constants';
import { Toaster } from "./components/ui/sonner";
import { OverlayScrollbar } from "./components/layout/OverlayScrollbar";
import { PageReady } from "./components/layout/PageReady";
import { isPublicSubpagePath, trackPublicRouteVisit } from "./lib/homeReturnState";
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
  const userPausedMusicRef = useRef(false);
  const scrollInitiatedMusicRef = useRef(false);
  const pendingActivationAfterScrollRef = useRef(false);
  const targetVolumeRef = useRef(0.25);
  const reverseVolumeModeRef = useRef(false);
  const prevVerticalProgressRef = useRef(0);
  const volumeRafRef = useRef<number | null>(null);

  const t = translations[lang];

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const clampVolume = (value: number) => Math.max(0.25, Math.min(1, value));

  const scheduleVolumeRamp = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.volume = targetVolumeRef.current;
      return;
    }
    if (volumeRafRef.current !== null) return;

    let lastTime = performance.now();
    const stepRamp = (now: number) => {
      volumeRafRef.current = null;
      const el = audioRef.current;
      if (!el || el.paused) return;
      const target = targetVolumeRef.current;
      const diff = target - el.volume;
      if (Math.abs(diff) <= 0.004) {
        el.volume = target;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const factor = 1 - Math.exp(-12 * dt);
      el.volume = Math.max(0, Math.min(1, el.volume + diff * factor));
      volumeRafRef.current = window.requestAnimationFrame(stepRamp);
    };

    volumeRafRef.current = window.requestAnimationFrame(stepRamp);
  }, []);

  useEffect(() => {
    return () => {
      if (volumeRafRef.current !== null) {
        window.cancelAnimationFrame(volumeRafRef.current);
        volumeRafRef.current = null;
      }
    };
  }, []);

  const attemptScrollPlay = useCallback(() => {
    if (typeof window === "undefined") return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return;
    scrollInitiatedMusicRef.current = true;
    if (userPausedMusicRef.current) return;
    const audio = audioRef.current;
    if (!audio || !audio.paused) return;

    const initialVol = clampVolume(targetVolumeRef.current);
    audio.volume = initialVol;
    audio
      .play()
      .then(() => {
        pendingActivationAfterScrollRef.current = false;
      })
      .catch(() => {
        // Browsers block unmuted audio on bare mouseWheel until a valid user activation occurs.
        pendingActivationAfterScrollRef.current = true;
      });
  }, [pathname]);

  const handleScrollMusicProgress = useCallback(
    ({
      introRatio,
      verticalRatio,
      heroOnly,
    }: {
      introRatio: number;
      verticalRatio: number;
      heroOnly: boolean;
    }) => {
      const clampedVertical = Math.max(0, Math.min(1, verticalRatio));
      const clampedIntro = Math.max(0, Math.min(1, introRatio));

      let nextTarget: number;
      if (heroOnly) {
        reverseVolumeModeRef.current = false;
        nextTarget = clampVolume(0.25 + 0.75 * clampedIntro);
      } else {
        const scrollingUp = clampedVertical < prevVerticalProgressRef.current - 0.004;
        if (scrollingUp && clampedVertical < 0.995) {
          reverseVolumeModeRef.current = true;
        }
        prevVerticalProgressRef.current = clampedVertical;

        if (reverseVolumeModeRef.current) {
          nextTarget = clampVolume(0.25 + 0.75 * clampedVertical);
        } else {
          // Climb 25% -> 100% during Hero scroll intro so volume hits 100% BEFORE leaving Hero for Section 2.
          nextTarget = clampVolume(
            0.25 + 0.75 * Math.max(clampedIntro, clampedVertical),
          );
        }
      }

      targetVolumeRef.current = nextTarget;
      scheduleVolumeRamp();
    },
    [scheduleVolumeRamp],
  );

  // Full 100% default volume on public subpages.
  useEffect(() => {
    if (!isPublicSubpagePath(pathname)) return;
    targetVolumeRef.current = 1;
    scheduleVolumeRamp();
  }, [pathname, scheduleVolumeRamp]);

  // Only fulfill a browser-blocked play request AFTER the visitor already scrolled in Hero.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return;
    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "touchend",
      "keydown",
      "pointerup",
      "click",
    ];

    const retryPendingPlay = (event: Event) => {
      if (
        !pendingActivationAfterScrollRef.current ||
        !scrollInitiatedMusicRef.current ||
        userPausedMusicRef.current
      ) {
        return;
      }
      const target = event.target as Element | null;
      if (target?.closest?.("[data-music-toggle]")) return;
      const audio = audioRef.current;
      if (!audio || !audio.paused) {
        pendingActivationAfterScrollRef.current = false;
        return;
      }
      audio.volume = clampVolume(targetVolumeRef.current);
      audio
        .play()
        .then(() => {
          pendingActivationAfterScrollRef.current = false;
        })
        .catch(() => {});
    };

    events.forEach((evt) =>
      window.addEventListener(evt, retryPendingPlay, { capture: true, passive: true }),
    );
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, retryPendingPlay, true));
    };
  }, [pathname]);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    pendingActivationAfterScrollRef.current = false;
    if (!audio.paused) {
      userPausedMusicRef.current = true;
      audio.pause();
      setIsMusicPlaying(false);
    } else {
      userPausedMusicRef.current = false;
      audio.volume = clampVolume(targetVolumeRef.current);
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
      </Routes>
      </Suspense>
    </MotionConfig>
  );
}
