import { useEffect, useMemo, useRef, useState, type MouseEvent, type RefObject } from "react";
import { ArrowUpRight, Github, Instagram, Linkedin, Mail, MessageCircle, Youtube } from "lucide-react";
import { Link } from "react-router-dom";
import { useLenis } from "lenis/react";
import { useReducedMotionPreference } from "../../hooks/useReducedMotionPreference";
import { useSectionActivity } from "../../hooks/useSectionActivity";
import { localize, resolveLink, type LinkItem } from "../../types/portfolioContent";
import type { SiteSettings } from "../../types/siteSettings";
import type { PortfolioMode } from "../../types/portfolioMode";
import { FooterWordmark } from "./FooterWordmark";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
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

const icons = new Map([
  ["@linkedin", Linkedin], ["@github", Github], ["@instagram", Instagram],
  ["@youtube", Youtube], ["@email", Mail], ["@whatsapp", MessageCircle],
]);

function LocalClock({ active, timeZone, location }: { active: boolean; timeZone: string; location: string }) {
  const formatter = useMemo(() => new Intl.DateTimeFormat("en-GB", {
    timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }), [timeZone]);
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

  const time = formatter.format(now);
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
      <time dateTime={time} aria-label={time + " " + location} className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums">
        {time.split(":").map((part, index) => (
          <span className="inline-flex items-center gap-1" key={index}>
            {index > 0 && <span className="text-muted-foreground">:</span>}
            <span className="rounded-md border border-border bg-card/85 px-1.5 py-0.5 shadow-2xs">{part}</span>
          </span>
        ))}
      </time>
      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{location}</span>
    </div>
  );
}

function FooterClock({
  footerRef,
  timeZone,
  location,
}: {
  footerRef: RefObject<HTMLElement | null>;
  timeZone: string;
  location: string;
}) {
  const active = useSectionActivity(footerRef);
  return <LocalClock active={active} timeZone={timeZone} location={location} />;
}

export function Footer({ isDark, lang, identityMode, settings: site, onNavigateSection, variant = "landing" }: FooterProps) {
  const isSubpage = variant === "subpage";
  const footerRef = useRef<HTMLElement>(null);
  const lenis = useLenis();
  const reduced = useReducedMotionPreference();
  const id = lang === "id";

  const content = site.landing_content.footer;
  const copy = localize(content.text, lang);
  const logo = isDark ? content.images.dark : content.images.light;
  const modeQuery = identityMode === "creator" ? "?mode=seni" : "";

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
    if (targetId === "hero") return scrollToTop();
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

  const bioText = identityMode === "creator" ? copy.creatorBio : copy.bio;
  const renderLinks = (items: LinkItem[]) => items.flatMap(item => {
    const href = resolveLink(item.href, site);
    const label = item.label[lang].trim();
    if (!href || !label) return [];
    const Icon = icons.get(item.href);
    const children = <>
      {Icon && <Icon className="footer-network-icon" aria-hidden="true" />}
      <span>{label}</span>
    </>;
    if (href.startsWith("#")) {
      return [<a key={item.id} href={isSubpage ? "/" + modeQuery + href : href}
        onClick={event => handleAnchorClick(event, href.slice(1))}>{children}</a>];
    }
    if (href.startsWith("/") && item.href !== "@resume" && !/\.[a-z0-9]+(?:[?#]|$)/i.test(href)) {
      return [<Link key={item.id} to={href + (/[?#]/.test(href) ? "" : modeQuery)}>{children}</Link>];
    }
    const external = !/^(mailto|tel):/i.test(href);
    return [<a key={item.id} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
      {children}{external && <ArrowUpRight aria-hidden="true" />}
    </a>];
  });
  const policies = renderLinks(content.policies);
  const credits = (copy.copyright || policies.length > 0) && <div className="footer-credits">
    {copy.copyright && <p>{copy.copyright}</p>}
    {policies.length > 0 && <nav aria-label={copy.policies || (id ? "Kebijakan situs" : "Site policies")}>{policies}</nav>}
  </div>;

  return (
    <footer ref={footerRef} id="footer" tabIndex={-1} lang={lang}
      className={`portfolio-footer flex flex-col justify-between overflow-hidden bg-card text-foreground outline-none dark:bg-background ${isSubpage ? "portfolio-footer--subpage" : "min-h-svh"}`}>
      <div className="showcase-gutter footer-directory pt-10 sm:pt-12">
        <div className="footer-identity flex flex-col gap-7">
          <div>
            {(copy.brand || logo) && <a href={isSubpage ? "/" + modeQuery : "#hero"}
              className="footer-brand inline-flex items-center gap-3 font-display text-sm font-bold tracking-tight"
              onClick={event => handleAnchorClick(event, "hero")}>
              {logo && <AssetImage src={logo} alt="" width={4480} height={2366} className="h-7 w-auto max-w-28 object-contain" />}
              <span>{copy.brand}</span>
              <span className="sr-only">{id ? "Kembali ke atas" : "Back to top"}</span>
            </a>}
            {bioText && <p className="mt-4 max-w-[38ch] whitespace-pre-line text-sm leading-relaxed text-pretty text-muted-foreground">{bioText}</p>}
          </div>
          {content.showClock && <FooterClock footerRef={footerRef} timeZone={content.timeZone} location={copy.location} />}
        </div>
        {(["navigation", "archive", "network"] as const).map(group => {
          const links = renderLinks(content[group]);
          if (!links.length) return null;
          return <nav key={group} aria-labelledby={copy[group] ? "footer-" + group : undefined}>
            {copy[group] && <h3 id={"footer-" + group}>{copy[group]}</h3>}
            <ul>{links.map(element => <li key={element.key}>{element}</li>)}</ul>
          </nav>;
        })}
      </div>
      {isSubpage ? (
        <div className="showcase-gutter footer-subpage-credits">{credits}</div>
      ) : (
        <div className="footer-shore">
          {content.images.landscape && <div className="footer-landscape" aria-hidden="true">
            <AssetImage defer src={content.images.landscape} alt="" />
          </div>}
          <div className="showcase-gutter">
            {copy.wordmark && <FooterWordmark text={copy.wordmark} dark={isDark} reduced={reduced} />}
            {credits}
          </div>
        </div>
      )}
    </footer>
  );
}
