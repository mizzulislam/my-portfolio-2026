import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowUpRight, Github, Instagram, Linkedin, Mail, Youtube } from "lucide-react";
import { Link } from "react-router-dom";
import { useLenis } from "lenis/react";
import { useReducedMotionPreference } from "../../hooks/useReducedMotionPreference";
import { useSectionActivity } from "../../hooks/useSectionActivity";
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "../../types/siteSettings";
import type { PortfolioMode } from "../../types/portfolioMode";
import { FooterWordmark } from "./FooterWordmark";
import { policyPages } from "../../features/policies/pages";
import "../sections/contactSection.css";
import "./footer.css";

interface FooterProps {
  isDark: boolean;
  lang: "id" | "en";
  identityMode: PortfolioMode;
  settings: SiteSettings;
  onNavigateSection: (id: string) => boolean;
  variant?: "landing" | "subpage";
}

const isSafeHref = (value?: string) =>
  Boolean(value && (/^https?:\/\//i.test(value.trim()) || value.trim().startsWith("/")));

const jakartaTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
});

function LocalClock({ active }: { active: boolean }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!active) return;
    let timer: number;
    const tick = () => {
      const date = new Date();
      setNow(date);
      timer = window.setTimeout(tick, 1000 - date.getMilliseconds());
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [active]);

  const time = jakartaTime.format(now);
  const [hours, minutes, seconds] = time.split(":").map(Number);
  const minuteAngle = 6 * minutes + seconds / 10;
  const hourAngle = 30 * (hours % 12) + minuteAngle / 12;

  return (
    <div className="footer-clock flex flex-wrap items-center gap-2 font-mono">
      <svg viewBox="0 0 28 28" className="size-6 text-accent-foreground" aria-hidden="true"
        fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <circle cx="14" cy="14" r="12" />
        <path d="M14 14V8" transform={`rotate(${hourAngle} 14 14)`} />
        <path d="M14 14V5" transform={`rotate(${minuteAngle} 14 14)`} />
        <path d="M14 16V4" strokeWidth=".95" transform={`rotate(${seconds * 6} 14 14)`} />
        <circle cx="14" cy="14" r=".9" fill="currentColor" />
      </svg>
      <time dateTime={time} aria-label={time + " WIB"} className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums">
        {time.split(":").map((part, index) => (
          <span className="inline-flex items-center gap-1" key={index}>
            {index > 0 && <span className="text-muted-foreground">:</span>}
            <span className="rounded-md border border-border bg-card/85 px-1.5 py-0.5 shadow-2xs">{part}</span>
          </span>
        ))}
      </time>
      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">WIB · Yogyakarta, ID</span>
    </div>
  );
}

function resolveWhatsappHref(raw?: string) {
  const digits = raw?.trim().replace(/\D/g, "") ?? "";
  if (!digits || digits === "6281234567890") {
    return "https://wa.me/6287802568095";
  }
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export function Footer({ isDark, lang, identityMode, settings: site, onNavigateSection, variant = "landing" }: FooterProps) {
  const isSubpage = variant === "subpage";
  const footerRef = useRef<HTMLElement>(null);
  const active = useSectionActivity(footerRef);
  const lenis = useLenis();
  const reduced = useReducedMotionPreference();
  const id = lang === "id";

  const brandName = id ? "Portofolionya Izzul" : "Izzul's Portfolio";
  const emailAddress = site.email?.trim() || DEFAULT_SITE_SETTINGS.email;
  const whatsappHref = resolveWhatsappHref(site.whatsapp_number);
  const resumeHref = isSafeHref(site.resume_url) ? site.resume_url.trim() : "/CV-Muhammad-Izzul-Islam.pdf";
  const modeQuery = identityMode === "creator" ? "?mode=seni" : "";

  const socials = [
    { label: "LinkedIn", href: site.linkedin_url, icon: Linkedin },
    { label: "GitHub", href: site.github_url, icon: Github },
    { label: "Instagram", href: site.instagram_url, icon: Instagram },
    { label: "YouTube", href: site.youtube_url, icon: Youtube },
  ].filter((item) => isSafeHref(item.href));

  const focusTop = () => {
    const hero = document.getElementById("hero");
    const main = document.querySelector("main");
    const target = hero instanceof HTMLElement && hero.hasAttribute("tabindex") ? hero : main;
    if (target instanceof HTMLElement) {
      target.focus({ preventScroll: true });
    }
  };

  const scrollToTop = () => {
    if (onNavigateSection("hero")) return;
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    if (lenis && !reduced) {
      lenis.scrollTo(0, {
        duration: 0.9,
        easing: (x) => 1 - Math.pow(1 - x, 4),
        onComplete: focusTop,
      });
    } else {
      window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
      focusTop();
    }
  };

  const handleAnchorClick = (
    event: MouseEvent<HTMLAnchorElement>,
    targetId: string,
  ) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (onNavigateSection(targetId)) return;
    const el = document.getElementById(targetId);
    if (!el) return;
    if (lenis && !reduced) {
      lenis.scrollTo(el, {
        duration: 0.85,
        easing: (x) => 1 - Math.pow(1 - x, 4),
      });
    } else {
      el.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
    }
    window.history.replaceState(window.history.state, "", `#${targetId}`);
  };

  const sectionLinks = [
    { id: "mode-showcase", label: lang === "id" ? "Tentang" : "About" },
    { id: "education-showcase", label: lang === "id" ? "Pendidikan" : "Education" },
    { id: "experience-showcase", label: lang === "id" ? "Pengalaman" : "Experience" },
    { id: "my-projects", label: lang === "id" ? "Proyek" : "Projects" },
    { id: "skills", label: lang === "id" ? "Keahlian" : "Skills" },
    { id: "certifications", label: lang === "id" ? "Sertifikasi" : "Certifications" },
  ];

  const bioText = identityMode === "creator"
    ? (id
      ? "Lewat foto, musik, dan ilustrasi, saya bercerita tentang hal-hal kecil yang saya jumpai sehari-hari."
      : "A photograph, a song, a sketch. Different ways to tell the stories I find in everyday life.")
    : (id ? site.bio_id?.trim() || DEFAULT_SITE_SETTINGS.bio_id
          : site.bio_en?.trim() || DEFAULT_SITE_SETTINGS.bio_en);

  return (
    <footer ref={footerRef} id="footer" tabIndex={-1} lang={lang}
      className={`portfolio-footer flex flex-col justify-between overflow-hidden bg-card text-foreground outline-none dark:bg-background ${isSubpage ? "portfolio-footer--subpage" : "min-h-svh"}`}>
      <div className="showcase-gutter footer-directory pt-10 sm:pt-12">
        <div className="footer-identity flex flex-col gap-7">
          <div>
            <a href="#hero" className="footer-brand inline-flex items-center gap-3 font-display text-sm font-bold tracking-tight"
              onClick={event => {
                if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                event.preventDefault();
                scrollToTop();
              }}>
              <img src={`/assets/creative-ledger/brand/${isDark ? "dark" : "light"}-mode-logo.svg`}
                alt="" width={4480} height={2366} className="h-7 w-auto" />
              <span>{brandName}</span>
              <span className="sr-only">{id ? "Kembali ke atas" : "Back to top"}</span>
            </a>
            <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-pretty text-muted-foreground">{bioText}</p>
          </div>
          <LocalClock active={active} />
        </div>
        <nav aria-labelledby="footer-sections">
          <h3 id="footer-sections">{id ? "Navigasi" : "Menu"}</h3>
          <ul>
            {sectionLinks.map(item => (
              <li key={item.id}>
                <a href={`#${item.id}`} onClick={event => handleAnchorClick(event, item.id)}>
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-archive">
          <h3 id="footer-archive">{id ? "Arsip & Laman" : "Explore"}</h3>
          <ul>
            <li><Link to={`/about-me${modeQuery}`}><span>{id ? "Profil Lengkap" : "Full Story"}</span></Link></li>
            <li><Link to={`/certifications${modeQuery}`}><span>{id ? "Arsip Sertifikat" : "Certificate Archive"}</span></Link></li>
            <li>
              <a href={resumeHref} target="_blank" rel="noopener noreferrer">
                <span>{id ? "Unduh CV (PDF)" : "Resume (PDF)"}</span><ArrowUpRight aria-hidden="true" />
              </a>
            </li>
            <li>
              <a href="#contact-form" onClick={event => handleAnchorClick(event, "contact-form")}>
                <span>{id ? "Formulir Kontak" : "Contact Form"}</span>
              </a>
            </li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-network">
          <h3 id="footer-network">{id ? "Jejaring" : "Connect"}</h3>
          <ul>
            {socials.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <Icon className="footer-network-icon" aria-hidden="true" />
                  <span>{label}</span><ArrowUpRight aria-hidden="true" />
                </a>
              </li>
            ))}
            <li><a href={`mailto:${emailAddress}`}>
              <Mail className="footer-network-icon" aria-hidden="true" />
              <span>Email</span>
            </a></li>
            <li><a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              <svg className="footer-network-icon" aria-hidden="true" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeLinejoin="round">
                <path d="M3.4 17.1a10 10 0 1 1 3.7 3.6L2 22z" />
                <path fill="currentColor" stroke="none" d="M8.2 6.7h1c.3 0 .5.2.6.5l1 2.4c.1.3 0 .5-.2.8l-.9 1a8 8 0 0 0 3.5 3.1l.9-1.2c.2-.3.5-.3.8-.2l2.4 1.1c.3.1.4.4.3.8-.2 1.6-1.4 2.5-3.1 2.3-3.4-.5-7.8-4.6-7.8-8.1 0-1 .6-2 1.5-2.5Z" />
              </svg>
              <span>WhatsApp</span><ArrowUpRight aria-hidden="true" />
            </a></li>
          </ul>
        </nav>
      </div>
      {isSubpage ? (
        <div className="showcase-gutter footer-subpage-credits">
          <div className="footer-credits">
            <p lang="en">© 2026 Muhammad Izzul Islam. All Rights Reserved</p>
            <nav aria-label={id ? "Kebijakan situs" : "Site policies"} lang="en">
              {policyPages.map(page => (
                <Link key={page.path} to={page.path + modeQuery}><span>{page.label}</span></Link>
              ))}
            </nav>
          </div>
        </div>
      ) : (
        <div className="footer-shore">
          <div className="footer-landscape" aria-hidden="true" />
          <div className="showcase-gutter">
            <FooterWordmark dark={isDark} reduced={reduced} />
            <div className="footer-credits">
              <p lang="en">© 2026 Muhammad Izzul Islam. All Rights Reserved</p>
              <nav aria-label={id ? "Kebijakan situs" : "Site policies"} lang="en">
                {policyPages.map(page => (
                  <Link key={page.path} to={page.path + modeQuery}><span>{page.label}</span></Link>
                ))}
              </nav>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
