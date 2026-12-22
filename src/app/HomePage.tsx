import { lazy, Suspense, useCallback, useLayoutEffect, useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocation } from "react-router-dom";
import { ReactLenis, useLenis } from "lenis/react";
import {
  consumeHomeReturnSnapshot,
  writeHomeReturnSnapshot,
  type HomeReturnSnapshot,
} from "../lib/homeReturnState";
import { preloadSection, sectionPreloadEnabled, useIdlePreload, useSectionPreload } from "../hooks/useSectionPreload";
import { useSiteSettings } from "../hooks/useSiteSettings";
import { usePortfolioSkills } from "../hooks/usePortfolioSkills";
import { useDocumentSeo, SITE_NAME, SITE_ORIGIN, DEFAULT_OG_IMAGE } from "../lib/seo";
import type { Translation } from "../types";

// Layout Components
import { Navbar } from '../components/layout/Navbar';
import { Sidebar } from '../components/layout/Sidebar';
import { Footer } from '../components/layout/Footer';

// Section Components
import { Hero } from '../components/sections/Hero';
import { ModeVideoShowcase } from '../components/sections/ModeVideoShowcase';
import { WorkApproachSection } from '../components/sections/WorkApproachSection';
import { PixelTransition } from '../components/ui/PixelTransition';
import { ProjectArchiveSection } from '../features/projects/ProjectArchiveSection';
import { SkillsOverview } from '../components/sections/SkillsOverview';
import { CertificationSection } from "../features/certifications/CertificationSection";
import { useCertificateCollection } from "../hooks/usePortfolioCertifications";
import { ContactPostcard } from '../components/sections/ContactPostcard';
import { CertificationContactTransition } from '../components/sections/CertificationContactTransition';

// The desk anchors stay available while each interactive scene loads.
const EducationDeskShowcase = lazy(() => import("../components/sections/EducationDeskShowcase")
  .then(module => ({ default: module.EducationDeskShowcase })));
const WorkExperienceDeskShowcase = lazy(() => import("../components/sections/WorkExperienceDeskShowcase")
  .then(module => ({ default: module.WorkExperienceDeskShowcase })));

function DeskMounted({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

function DeskScene({ ready, id, children, onReady }: {
  ready: boolean; id: string; children: React.ReactNode; onReady: () => void;
}) {
  const placeholder = <section id={id} className="min-h-screen" />;
  if (!ready) return placeholder;
  return <Suspense fallback={placeholder}>{children}<DeskMounted onReady={onReady} /></Suspense>;
}

const workSectionId = "experience-showcase";
const educationSectionId = "education-showcase";
const contentSections = ["skills", "certifications", "contact", "footer"];
// Keep links saved before the 35mm section was retired working.
const linkedSection = () => window.location.hash === "#certifications-backup"
  ? "certifications" : window.location.hash.slice(1);
// The old form link now opens the dialog inside the single contact section.
const isContentSection = (id: string) => id === "contact-form" || contentSections.includes(id);
const navEnKeys = ['mode-showcase', educationSectionId, workSectionId, 'my-projects', 'skills', 'certifications'];

function getSectionTargetTop(target: HTMLElement) {
  const freezeTrack = target.closest<HTMLElement>("[data-contact-freeze-track]");
  if (freezeTrack) {
    return freezeTrack.getBoundingClientRect().bottom - target.getBoundingClientRect().height;
  }
  const beforeTrack = target.closest<HTMLElement>("[data-cct-before-track]");
  if (beforeTrack) {
    return beforeTrack.getBoundingClientRect().top;
  }
  if (target.id === "skills") {
    const coverStage = target.closest<HTMLElement>("[data-skills-cover-stage]");
    if (coverStage) return coverStage.getBoundingClientRect().top;
  }
  return target.getBoundingClientRect().top;
}

function getSectionDocumentTop(id: string): number | null {
  if (id === "hero") return 0;
  if (id === "mode-showcase") {
    const anchor =
      document.querySelector<HTMLElement>("[data-mode-showcase-anchor]") ??
      document.getElementById("mode-showcase");
    return anchor ? Math.round(anchor.getBoundingClientRect().top + window.scrollY) : null;
  }
  if (id === educationSectionId || id === workSectionId) {
    const track =
      document.querySelector<HTMLElement>("[data-desks-track]") ??
      document.getElementById(id);
    return track ? Math.round(track.getBoundingClientRect().top + window.scrollY) : null;
  }
  const el = document.getElementById(id);
  if (!el) return null;
  return Math.round(getSectionTargetTop(el) + window.scrollY);
}

function captureHomeSnapshot(
  slide: "education" | "work",
  mode: "analyst" | "creator",
): HomeReturnSnapshot {
  const scrollY = Math.round(window.scrollY);
  if (mode === "creator") {
    return {
      scrollY,
      sectionId: "hero",
      sectionOffset: Math.max(0, scrollY),
      slide,
      mode,
      updatedAt: Date.now(),
    };
  }
  const activeDesk = slide === "work" ? workSectionId : educationSectionId;
  const order = [
    "hero",
    "mode-showcase",
    activeDesk,
    "work-approach",
    "my-projects",
    "skills",
    "certifications",
    "contact",
    "footer",
  ];
  const footerTop = getSectionDocumentTop("footer");
  const nearBottom =
    scrollY + window.innerHeight >= document.documentElement.scrollHeight - 48;
  if (
    footerTop !== null &&
    (footerTop <= scrollY + window.innerHeight * 0.6 || nearBottom)
  ) {
    return {
      scrollY,
      sectionId: "footer",
      sectionOffset: Math.round(scrollY - footerTop),
      slide,
      mode,
      updatedAt: Date.now(),
    };
  }
  const focusY = scrollY + Math.min(220, window.innerHeight * 0.3);
  let chosenId = "hero";
  let chosenTop = 0;
  for (const id of order) {
    const top = getSectionDocumentTop(id);
    if (top === null) continue;
    if (top <= focusY) {
      chosenId = id;
      chosenTop = top;
    }
  }
  return {
    scrollY,
    sectionId: chosenId,
    sectionOffset:
      chosenId === "hero" ? Math.max(0, scrollY) : Math.round(scrollY - chosenTop),
    slide,
    mode,
    updatedAt: Date.now(),
  };
}

function HomeReturnRestorer({
  snapshot,
  focusCertificateLink,
  onFinish,
}: {
  snapshot: HomeReturnSnapshot | null;
  focusCertificateLink: boolean;
  onFinish: () => void;
}) {
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  lenisRef.current = lenis;
  const doneRef = useRef(false);
  const aligningRef = useRef(false);
  const lastAlignedYRef = useRef<number | null>(null);

  const computeTargetY = useCallback(() => {
    if (!snapshot) return 0;
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (snapshot.sectionId === "hero") {
      return Math.min(Math.max(0, snapshot.scrollY), maxY);
    }
    const docTop = getSectionDocumentTop(snapshot.sectionId);
    const rawY =
      docTop !== null
        ? Math.max(0, docTop + snapshot.sectionOffset)
        : Math.max(0, snapshot.scrollY);
    return Math.min(rawY, maxY);
  }, [snapshot]);

  useLayoutEffect(() => {
    if (!snapshot || doneRef.current) return;

    const applyTarget = (force: boolean) => {
      if (doneRef.current) return;
      const targetY = computeTargetY();
      if (
        !force &&
        lastAlignedYRef.current !== null &&
        Math.abs(targetY - lastAlignedYRef.current) <= 2
      ) {
        return;
      }
      aligningRef.current = true;
      lastAlignedYRef.current = targetY;
      try {
        if (lenisRef.current) {
          lenisRef.current.stop();
          lenisRef.current.scrollTo(targetY, { immediate: true, force: true });
          lenisRef.current.start();
        }
        if (Math.abs(window.scrollY - targetY) > 1) {
          window.scrollTo({ top: targetY, behavior: "instant" });
        }
      } finally {
        window.requestAnimationFrame(() => {
          aligningRef.current = false;
        });
      }
    };

    applyTarget(true);

    if (focusCertificateLink && snapshot.sectionId === "certifications") {
      const certCta = document.querySelector<HTMLElement>("#certifications .certificate-cta");
      certCta?.focus({ preventScroll: true });
    }

    const events = new AbortController();
    const observer = new ResizeObserver(() => applyTarget(false));
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      aligningRef.current = false;
      observer.disconnect();
      events.abort();
      window.clearTimeout(timeoutId);
      onFinish();
    };

    const handleScroll = () => {
      if (doneRef.current || aligningRef.current || lastAlignedYRef.current === null) return;
      if (Math.abs(window.scrollY - lastAlignedYRef.current) > 24) {
        finish();
      }
    };

    const timeoutId = window.setTimeout(finish, 1400);
    const watched = [
      "hero",
      "mode-showcase",
      educationSectionId,
      workSectionId,
      "work-approach",
      "my-projects",
      "skills",
      "certifications",
      "contact",
      "footer",
    ];
    for (const id of watched) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    window.addEventListener("scroll", handleScroll, { passive: true, signal: events.signal });
    window.addEventListener("portfolio:navigate", finish, { signal: events.signal });
    for (const evt of ["wheel", "pointerdown", "touchstart", "keydown", "hashchange"]) {
      window.addEventListener(evt, finish, { passive: true, signal: events.signal });
    }

    return () => {
      observer.disconnect();
      events.abort();
      window.clearTimeout(timeoutId);
    };
  }, [snapshot, focusCertificateLink, computeTargetY, onFinish]);

  useEffect(() => {
    if (!snapshot || doneRef.current || !lenis) return;
    const targetY = computeTargetY();
    aligningRef.current = true;
    lastAlignedYRef.current = targetY;
    lenis.scrollTo(targetY, { immediate: true, force: true });
    window.requestAnimationFrame(() => {
      aligningRef.current = false;
    });
  }, [lenis, snapshot, computeTargetY]);

  return null;
}

function focusContentSection(target: HTMLElement, returnToArchiveLink: boolean) {
  const navbar = document.querySelector<HTMLElement>("nav.fixed");
  let offset = 0;
  const align = () => {
    const top = getSectionTargetTop(target);
    // A downward correction hides the smart header. Moving up reveals it again.
    if (top > offset + 1) offset = 0;
    if (top < -1) offset = navbar?.offsetHeight ?? 0;
    // Leave room for the last row of links when returning with the header visible.
    if (target.id === "certifications") target.style.setProperty("--cert-header-offset", offset + "px");
    if (target.id === "contact") target.style.setProperty("--contact-header-offset", offset + "px");
    if (Math.abs(top - offset) > 1) window.scrollBy({ top: top - offset, behavior: "instant" });
  };
  align();
  const focus = target.id === "certifications" && returnToArchiveLink
    ? target.querySelector<HTMLElement>(".certificate-cta") ?? target : target;
  focus.focus({ preventScroll: true });

  // The project archive and the new list can still change height above a direct link.
  // Stop correcting the position as soon as the visitor takes over.
  const events = new AbortController();
  const observer = new ResizeObserver(align);
  const stop = () => {
    observer.disconnect();
    events.abort();
  };
  const above = [
    "mode-showcase",
    educationSectionId,
    workSectionId,
    "work-approach",
    "my-projects",
    ...contentSections.slice(0, contentSections.indexOf(target.id)),
  ];
  if (target.id === "contact" || target.id === "footer") above.push("identity", "hobby-map");
  for (const id of above) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }
  for (const event of ["wheel", "pointerdown", "touchstart", "keydown", "click", "hashchange"]) {
    window.addEventListener(event, stop, { passive: true, signal: events.signal });
  }
  // Back can restore the anchor before the navbar finishes sliding into view.
  navbar?.addEventListener("transitionend", event => {
    if (event.target !== navbar || document.activeElement !== focus) return;
    offset = Math.max(0, navbar.getBoundingClientRect().bottom);
    align();
  }, { signal: events.signal });
  focus.addEventListener("blur", stop, { signal: events.signal });
  return stop;
}

interface HomePageProps {
  t: Translation;
  lang: "id" | "en";
  setLang: (lang: "id" | "en") => void;
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  isMusicPlaying: boolean;
  toggleMusic: () => void;
  musicVolumePercent: number;
  onHeroScrollStart: () => void;
  onScrollMusicProgress: (progress: {
    introRatio: number;
    verticalRatio: number;
    heroOnly: boolean;
  }) => void;
  identityMode: "analyst" | "creator";
  setIdentityMode: (mode: "analyst" | "creator") => void;
  section3Slide: "education" | "work";
  setSection3Slide: (slide: "education" | "work") => void;
}

export default function HomePage({
  t, lang, setLang, isDark, setIsDark, isMusicPlaying, toggleMusic,
  musicVolumePercent, onHeroScrollStart, onScrollMusicProgress,
  identityMode, setIdentityMode, section3Slide, setSection3Slide,
}: HomePageProps) {
  const { state } = useLocation();
  const [heroIntroRatio, setHeroIntroRatio] = useState(0);
  const heroIntroRatioRef = useRef(0);
  const [initialReturn] = useState<HomeReturnSnapshot | null>(() =>
    consumeHomeReturnSnapshot(state),
  );
  const [isRestoringReturn, setIsRestoringReturn] = useState(() => initialReturn !== null);
  const isRestoringReturnRef = useRef(isRestoringReturn);
  isRestoringReturnRef.current = isRestoringReturn;
  const finishReturnRestore = useCallback(() => {
    isRestoringReturnRef.current = false;
    setIsRestoringReturn(false);
  }, []);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [contactFormOpen, setContactFormOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [deskNavigation, setDeskNavigation] = useState<{ id: string; direct: boolean } | null>(() => {
    if (initialReturn) return null;
    const id = linkedSection();
    if (isContentSection(id)) return { id, direct: true };
    return id === "mode-showcase" || id === "work-approach" || id === "my-projects" || id === "project-carousel"
      ? { id: id === "project-carousel" ? "my-projects" : id, direct: true }
      : null;
  });
  const desksRef = useRef<HTMLDivElement>(null);
  const [introStarted, setIntroStarted] = useState(false);
  const [deskMounted, setDeskMounted] = useState(false);
  const onIntroStart = useCallback(() => setIntroStarted(true), []);
  const onDeskReady = useCallback(() => setDeskMounted(true), []);
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const prepareEarly = sectionPreloadEnabled && introStarted && !saveData && !deskNavigation;
  const desksNear = useSectionPreload(desksRef, 1);
  const earlyDesk = useIdlePreload(prepareEarly && !desksNear, 300);
  const requestedDesk =
    deskNavigation?.id === workSectionId ||
    deskNavigation?.id === educationSectionId ||
    Boolean(
      initialReturn &&
        initialReturn.sectionId !== "hero" &&
        initialReturn.sectionId !== "mode-showcase",
    );
  const returningSkipProjectIntro = Boolean(
    initialReturn &&
      ["my-projects", "skills", "certifications", "contact", "footer"].includes(
        initialReturn.sectionId,
      ),
  );
  const returningNearCert = Boolean(
    initialReturn &&
      ["certifications", "contact", "footer"].includes(initialReturn.sectionId),
  );
  const showActive = earlyDesk || desksNear || requestedDesk || deskMounted;
  // Mount the other slide only after the active lazy module has committed.
  // Keep both in place on approach, including during the horizontal animation.
  const otherReady = useIdlePreload(deskMounted && (!saveData || desksNear), 600);
  const desksInView = useSectionPreload(desksRef, 0);
  const showBoth = otherReady || desksInView;
  const settings = useSiteSettings();
  const skills = usePortfolioSkills(t, lang);
  const skillsPinRef = useRef<HTMLDivElement>(null);
  const certRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const pin = skillsPinRef.current;
    if (!pin) return;
    const syncTop = () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        pin.style.removeProperty("top");
        return;
      }
      const excess = Math.max(0, pin.getBoundingClientRect().height - window.innerHeight);
      pin.style.top = `${-excess}px`;
    };
    syncTop();
    const ro = new ResizeObserver(syncTop);
    ro.observe(pin);
    window.addEventListener("resize", syncTop, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", syncTop);
    };
  }, []);
  const certNear = useSectionPreload(certRef, 1.5);
  const certificates = useCertificateCollection(certNear || returningNearCert);
  const modeQuery = identityMode === "creator" ? "?mode=seni" : "";
  const { full_name, landing_content } = settings;
  const displayName = full_name?.trim() || SITE_NAME;
  const homeTitle = `${displayName}, FAT & AI Enthusiast`;
  const homeDesc =
    (lang === "en" ? settings.bio_en : settings.bio_id)?.trim() ||
    (lang === "en"
      ? `${displayName}, FAT & AI Enthusiast — Sharia Accounting graduate (UIN Sunan Kalijaga) & Certified Tax Technician (CTT).`
      : `${displayName}, FAT & AI Enthusiast — Sarjana Akuntansi Syariah UIN Sunan Kalijaga Yogyakarta & Teknisi Pajak Bersertifikat (CTT).`);
  const sameAs = [settings.linkedin_url, settings.github_url, settings.instagram_url, settings.youtube_url]
    .map((u) => u?.trim())
    .filter((u): u is string => Boolean(u && /^https?:\/\//i.test(u)));

  useDocumentSeo({
    title: homeTitle,
    description: homeDesc,
    path: "/",
    type: "website",
    lang,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${SITE_ORIGIN}/#website`,
          name: displayName,
          alternateName: ["Izzul Islam", "mizzulislam", `Portofolio ${displayName}`],
          url: `${SITE_ORIGIN}/`,
          inLanguage: ["id-ID", "en-US"],
        },
        {
          "@type": "Person",
          "@id": `${SITE_ORIGIN}/#person`,
          name: displayName,
          alternateName: ["Izzul Islam", "mizzulislam", "Izzul"],
          url: `${SITE_ORIGIN}/`,
          image: DEFAULT_OG_IMAGE,
          jobTitle: (lang === "en" ? settings.title_en : settings.title_id)?.trim() || "Tax & Financial Analyst | Web Developer",
          description: homeDesc,
          alumniOf: { "@type": "CollegeOrUniversity", name: "Universitas Islam Negeri Sunan Kalijaga Yogyakarta" },
          hasCredential: { "@type": "EducationalOccupationalCredential", name: "Certified Tax Technician (CTT)" },
          sameAs,
        },
        {
          "@type": "ProfilePage",
          "@id": `${SITE_ORIGIN}/#webpage`,
          url: `${SITE_ORIGIN}/`,
          name: homeTitle,
          isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
          mainEntity: { "@id": `${SITE_ORIGIN}/#person` },
        },
      ],
    },
  });

  const navigateToDesk = (id: string) => {
    if (identityMode === "creator") {
      setIdentityMode("analyst");
    }
    if (isContentSection(id)) window.dispatchEvent(new Event("portfolio:navigate"));
    preloadSection(id);
    if (id === workSectionId || id === educationSectionId) {
      setSection3Slide(id === workSectionId ? "work" : "education");
    } else if (id !== "mode-showcase" && id !== "work-approach" && id !== "my-projects" && !isContentSection(id)) return false;
    setDeskNavigation({ id, direct: false });
    return true;
  };

  useLayoutEffect(() => {
    if (!initialReturn) return;
    if (initialReturn.mode !== identityMode) {
      setIdentityMode(initialReturn.mode);
    }
    if (initialReturn.slide !== section3Slide) {
      setSection3Slide(initialReturn.slide);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (window.location.pathname !== "/") return;
    let timer: number | null = null;
    const persistSnapshot = () => {
      if (window.location.pathname !== "/") return;
      if (isRestoringReturnRef.current) return;
      writeHomeReturnSnapshot(captureHomeSnapshot(section3Slide, identityMode));
    };
    const handleScrollSave = () => {
      if (timer !== null) return;
      timer = window.setTimeout(() => {
        timer = null;
        persistSnapshot();
      }, 120);
    };
    const handleBeforeAction = () => {
      if (window.location.pathname !== "/") return;
      writeHomeReturnSnapshot(captureHomeSnapshot(section3Slide, identityMode));
    };

    if (!isRestoringReturnRef.current) {
      persistSnapshot();
    }
    window.addEventListener("scroll", handleScrollSave, { passive: true });
    document.addEventListener("click", handleBeforeAction, true);
    document.addEventListener("pointerdown", handleBeforeAction, true);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener("scroll", handleScrollSave);
      document.removeEventListener("click", handleBeforeAction, true);
      document.removeEventListener("pointerdown", handleBeforeAction, true);
    };
  }, [section3Slide, identityMode]);

  useEffect(() => {
    if (initialReturn) return;
    const openLinkedDesk = () => {
      const hash = linkedSection();
      if (hash === "my-projects" || hash === "project-carousel" || hash === "work-approach" || hash === "mode-showcase") {
        setDeskNavigation({ id: hash === "project-carousel" ? "my-projects" : hash, direct: true });
        return;
      }
      const id = hash === "experience" ? workSectionId : hash;
      if (isContentSection(id)) {
        preloadSection(id);
        setDeskNavigation({ id, direct: true });
        return;
      }
      if (id !== workSectionId && id !== educationSectionId) return;

      setSection3Slide(id === workSectionId ? "work" : "education");
      setDeskNavigation({ id, direct: true });
    };

    openLinkedDesk();
    window.addEventListener("hashchange", openLinkedDesk);
    return () => window.removeEventListener("hashchange", openLinkedDesk);
  }, [setSection3Slide, initialReturn]);

  useEffect(() => {
    if (!deskNavigation) return;
    const { direct } = deskNavigation;
    const openForm = deskNavigation.id === "contact-form";
    const id = openForm ? "contact" : deskNavigation.id;
    let stopAligning: (() => void) | undefined;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (!target) return;
      const instant = direct || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const params = new URLSearchParams(window.location.search);
      if (identityMode === "creator") params.set("mode", "seni");
      else params.delete("mode");
      window.history.replaceState(window.history.state, "", (params.size ? "?" + params : "") + "#" + id);
      if (isContentSection(id)) {
        stopAligning = focusContentSection(target, direct && state?.focusCertificateLink);
        setContactFormOpen(openForm);
        return;
      }
      window.scrollTo({ top: window.scrollY + target.getBoundingClientRect().top, behavior: instant ? "instant" : "smooth" });
    });
    return () => {
      cancelAnimationFrame(frame);
      stopAligning?.();
    };
  }, [deskNavigation]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hasSeni = params.get("mode") === "seni";
    const clearCreatorHash = identityMode === "creator" && Boolean(window.location.hash);
    if (identityMode === "creator" && (!hasSeni || clearCreatorHash)) {
      params.set("mode", "seni");
    } else if (identityMode === "analyst" && hasSeni) {
      params.delete("mode");
    } else {
      return;
    }
    const query = params.size ? `?${params}` : "";
    const nextHash = identityMode === "creator" ? "" : window.location.hash;
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + query + nextHash,
    );
    if (identityMode === "creator") {
      setIsMenuOpen(false);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [identityMode]);

  const handleHeroIntroProgress = useCallback((ratio: number) => {
    heroIntroRatioRef.current = ratio;
    setHeroIntroRatio(ratio);
  }, []);

  const heroOnly = identityMode === "creator";

  useEffect(() => {
    const computeVerticalRatio = () => {
      if (heroOnly) return 0;
      const section2Top = getSectionDocumentTop("mode-showcase") ?? window.innerHeight;
      const span = Math.max(1, section2Top);
      return Math.max(0, Math.min(1, window.scrollY / span));
    };

    onScrollMusicProgress({
      introRatio: heroIntroRatioRef.current,
      verticalRatio: computeVerticalRatio(),
      heroOnly,
    });
  }, [heroIntroRatio, heroOnly, onScrollMusicProgress]);

  useEffect(() => {
    const getVerticalRatio = () => {
      if (heroOnly) return 0;
      const section2Top = getSectionDocumentTop("mode-showcase") ?? window.innerHeight;
      return Math.max(0, Math.min(1, window.scrollY / Math.max(1, section2Top)));
    };

    let touchStartY: number | null = null;
    let touchSwiped = false;
    const mountedAt = performance.now();

    const handleScroll = () => {
      if (
        !isRestoringReturnRef.current &&
        deskNavigation === null &&
        window.scrollY > 4 &&
        performance.now() - mountedAt > 250
      ) {
        onHeroScrollStart();
      }
      onScrollMusicProgress({
        introRatio: heroIntroRatioRef.current,
        verticalRatio: getVerticalRatio(),
        heroOnly,
      });
    };

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 1) {
        onHeroScrollStart();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "ArrowDown" ||
        e.key === "PageDown" ||
        e.key === "ArrowUp" ||
        e.key === "PageUp" ||
        e.key === " "
      ) {
        onHeroScrollStart();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchSwiped = false;
      touchStartY = e.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartY === null || !e.touches[0]) return;
      if (Math.abs(touchStartY - e.touches[0].clientY) > 4) {
        touchSwiped = true;
        onHeroScrollStart();
      }
    };

    const handleTouchEnd = () => {
      if (!touchSwiped) return;
      touchSwiped = false;
      onHeroScrollStart();
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("keydown", handleKeyDown, { passive: true });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [heroOnly, deskNavigation, onHeroScrollStart, onScrollMusicProgress]);

  return (
    <ReactLenis root>
      <div
        className={`min-h-screen w-full overflow-x-clip font-sans transition-colors duration-500 ${isDark ? "bg-[#020617] text-slate-200" : "bg-slate-50 text-slate-900"}`}
      >

      {!heroOnly && (
        <Sidebar
          settings={settings}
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
      )}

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
        heroOnly={heroOnly}
      />

      <main tabIndex={-1} className="outline-none">
        <Hero
          hero={landing_content.hero}
          isDark={isDark}
          t={t}
          lang={lang}
          mode={identityMode}
          setMode={setIdentityMode}
          onIntroStart={onIntroStart}
          onScrollStart={onHeroScrollStart}
          onIntroProgress={handleHeroIntroProgress}
          skipIntro={deskNavigation !== null || initialReturn !== null}
        />
        {!heroOnly && (
          <>
        <ModeVideoShowcase settings={settings} isDark={isDark} lang={lang} skipIntro={deskNavigation !== null || initialReturn !== null} prepareEarly={prepareEarly} />
        <div className="relative z-20 bg-background">
          {/* Section 3: Horizontal Carousel between Education & Work/Organization */}
          <div ref={desksRef} data-desks-track="true" className="relative z-30 w-full overflow-x-clip">
            <motion.div
              initial={false}
              animate={{ x: section3Slide === "education" ? "0%" : "-50%" }}
              transition={{
                duration: 0.52,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex w-[200%] items-stretch md:will-change-transform"
            >
              <div
                className={
                  section3Slide === "education"
                    ? "w-1/2 shrink-0"
                    : "w-1/2 shrink-0 pointer-events-none"
                }
              >
                <DeskScene id={educationSectionId} onReady={onDeskReady} ready={showBoth || (showActive && section3Slide === "education")}>
                  <EducationDeskShowcase
                    content={landing_content}
                    isDark={isDark}
                    lang={lang}
                    isActive={section3Slide === "education"}
                    autoStartGuide={!isMenuOpen}
                    onPrevSection={() => setSection3Slide("work")}
                    onNextSection={() => setSection3Slide("work")}
                  />
                </DeskScene>
              </div>
              <div
                className={
                  section3Slide === "work"
                    ? "w-1/2 shrink-0"
                    : "w-1/2 shrink-0 pointer-events-none"
                }
              >
                <DeskScene id={workSectionId} onReady={onDeskReady} ready={showBoth || (showActive && section3Slide === "work")}>
                  <WorkExperienceDeskShowcase
                    isDark={isDark}
                    lang={lang}
                    content={landing_content}
                    fullName={full_name}
                    isActive={section3Slide === "work"}
                    autoStartGuide={!isMenuOpen}
                    onPrevSection={() => setSection3Slide("education")}
                    onNextSection={() => setSection3Slide("education")}
                  />
                </DeskScene>
              </div>
            </motion.div>
          </div>
          <div className="relative z-20">
            <WorkApproachSection isDark={isDark} lang={lang} mode={identityMode} content={landing_content.work_approach} />
            <PixelTransition isDark={isDark} />
            <ProjectArchiveSection
              t={t}
              isDark={isDark}
              setIsDark={setIsDark}
              lang={lang}
              setLang={setLang}
              isMusicPlaying={isMusicPlaying}
              toggleMusic={toggleMusic}
              content={landing_content.projects_overview}
              skipIntro={returningSkipProjectIntro}
            />
          </div>
        {/* Section 7 follows the project archive; next section slides over it like Hero -> Section 2. */}
        <div data-skills-cover-stage className="relative">
          <div
            ref={skillsPinRef}
            className="sticky top-0 z-0 motion-reduce:static"
            onFocus={(event) => {
              const target = event.target;
              const stage = event.currentTarget.closest<HTMLElement>("[data-skills-cover-stage]");
              if (!(target instanceof HTMLElement) || !target.matches(":focus-visible") || !stage) return;
              const stageTop = stage.getBoundingClientRect().top;
              if (stageTop < -1) window.scrollBy({ top: stageTop, behavior: "instant" });
            }}
          >
            <SkillsOverview t={t} lang={lang} data={skills.data} content={landing_content.skills_overview} sectionRef={skills.overviewRef} />
          </div>
          <div className="relative z-10 bg-card text-foreground shadow-[0_-18px_48px_-16px_rgba(2,6,23,0.14)] dark:bg-background dark:shadow-[0_-24px_60px_-16px_rgba(0,0,0,0.65)]">
            <CertificationContactTransition
              isDark={isDark}
              modeKey={identityMode}
              beforeSection={
                <CertificationSection lang={lang} sectionRef={certRef} data={certificates}
                  content={landing_content.certifications_overview} modeQuery={modeQuery} />
              }
              contactSection={
                <ContactPostcard lang={lang} settings={settings}
                  formOpen={contactFormOpen} onFormOpenChange={setContactFormOpen} />
              }
            />
          </div>
        </div>
        </div>
          </>
        )}
      </main>

      {!heroOnly && (
        <Footer
          isDark={isDark}
          lang={lang}
          identityMode={identityMode}
          settings={settings}
          onNavigateSection={navigateToDesk}
        />
      )}

      {/* Music Notifier at Bottom Right */}
      <AnimatePresence>
        {isMusicPlaying && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-[100] max-w-[calc(100vw-1.5rem)]"
          >
            <MusicPlayingIndicator
              isDark={isDark}
              lang={lang}
              volumePercent={musicVolumePercent}
              onToggle={toggleMusic}
            />
          </motion.div>
        )}
      </AnimatePresence>
      </div>
      <HomeReturnRestorer
        snapshot={initialReturn}
        focusCertificateLink={Boolean((state as { focusCertificateLink?: boolean } | null)?.focusCertificateLink)}
        onFinish={finishReturnRestore}
      />
    </ReactLenis>
  );
}

function MusicPlayingIndicator({
  isDark,
  lang,
  volumePercent,
  onToggle,
}: {
  isDark: boolean;
  lang: "id" | "en";
  volumePercent: number;
  onToggle: () => void;
}) {
  const statusLabel = lang === "id" ? "Sedang Diputar" : "Now Playing";
  const toggleLabel =
    lang === "id"
      ? "Jeda musik latar: Perunggu — Gemilang"
      : "Pause background music: Perunggu — Gemilang";

  return (
    <button
      type="button"
      data-music-toggle="true"
      onClick={onToggle}
      aria-label={toggleLabel}
      title={toggleLabel}
      data-glow-theme={isDark ? "dark" : "light"}
      className={`glow-border-control group relative inline-flex min-h-11 items-center gap-2.5 sm:gap-3 rounded-full border backdrop-blur-md pl-2 pr-3.5 py-1.5 sm:pl-2.5 sm:pr-4 sm:py-1.5 text-left cursor-pointer transition-transform duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
        isDark
          ? "bg-card/88 border-white/15 text-foreground"
          : "bg-card/92 border-border/90 text-foreground"
      }`}
    >
      <span aria-hidden="true" className="glow-border-stroke" />

      {/* Rotating Vinyl Emblem */}
      <span
        aria-hidden="true"
        className={`relative z-10 flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-full border ${
          isDark
            ? "border-white/15 bg-slate-950 text-slate-100"
            : "border-slate-900/15 bg-slate-900 text-white"
        }`}
      >
        <svg
          viewBox="0 0 28 28"
          className="size-full animate-[spin_7.5s_linear_infinite] motion-reduce:animate-none"
          fill="none"
        >
          <circle cx="14" cy="14" r="11.5" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.9" />
          <circle cx="14" cy="14" r="8.5" stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.8" />
          <path
            d="M14 4.2A9.8 9.8 0 0 1 23.8 14"
            stroke="currentColor"
            strokeOpacity="0.48"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <circle cx="14" cy="14" r="4.2" fill="var(--primary)" />
          <circle cx="14" cy="14" r="1.35" fill="var(--card)" />
        </svg>
      </span>

      {/* Track Metadata & Live Scroll Volume */}
      <span className="relative z-10 flex min-w-0 flex-col">
        <span className="flex items-center gap-1.5 text-[10px] font-medium leading-none uppercase tracking-[0.14em] text-muted-foreground">
          <span>{statusLabel}</span>
          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="tabular-nums font-semibold text-primary dark:text-blue-400">
            {volumePercent}%
          </span>
        </span>
        <span className="mt-1 truncate text-xs font-semibold leading-none tracking-tight text-foreground">
          Perunggu — Gemilang
        </span>
      </span>

      {/* Equalizer Visualizer */}
      <span
        aria-hidden="true"
        className="relative z-10 ml-0.5 flex h-3.5 items-end gap-[2.5px] pl-1"
      >
        {[
          { delay: "0s", peak: "100%" },
          { delay: "0.18s", peak: "68%" },
          { delay: "0.09s", peak: "90%" },
          { delay: "0.26s", peak: "55%" },
        ].map((bar, i) => (
          <span
            key={i}
            className="w-[2.5px] rounded-full bg-primary animate-music-bar"
            style={{
              height: bar.peak,
              animationDelay: bar.delay,
            }}
          />
        ))}
      </span>
    </button>
  );
}
