/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { Routes, Route } from "react-router-dom";
import { MotionConfig } from 'motion/react';
import { translations } from './constants';
import { Toaster } from "./components/ui/sonner";
import { OverlayScrollbar } from "./components/layout/OverlayScrollbar";
import type { PortfolioMode } from "./types/portfolioMode";

const HomePage = lazy(() => import("./app/HomePage"));
const Login = lazy(() => import("./components/Login"));
const Admin = lazy(() => import("./components/Admin"));
const ProjectDetail = lazy(() => import("./components/ProjectDetail"));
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
  const audioRef = useRef<HTMLAudioElement>(null);

  const t = translations[lang];

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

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
        preload="none"
        src="/assets/portfolio/perunggu-gemilang.mp3"
      />
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background text-foreground" role="status">{lang === "id" ? "Memuat halaman…" : "Loading page…"}</div>}>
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
      </Routes>
      </Suspense>
    </MotionConfig>
  );
}
