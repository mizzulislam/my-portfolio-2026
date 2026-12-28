import { CertificateButton } from "./CertificateControls";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type MouseEvent, type RefObject } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { useReducedMotionPreference } from "../../hooks/useReducedMotionPreference";
import type { LandingContent } from "../../types/siteSettings";
import type { Certificate, CertificateGroup } from "../../types/certification";
import type { PortfolioCertificates } from "../../hooks/usePortfolioCertifications";
import { useSectionActivity } from "../../hooks/useSectionActivity";
import { getSafeImageUrl } from "../../lib/imageHelper";
import { isVideoMediaUrl } from "../../lib/mediaTypes";
import { isMediaCarouselValue } from "../../lib/mediaCarousel";
import { AssetImage } from "../../components/ui/creative-ledger/AssetImage";
import { categoryLabel, certificateSummary, featuredItems, trailItems } from "./collection";
import { listenToCertificateTrail } from "./trail";
import { MOTION_DURATIONS, SHOWCASE_REVEAL } from "../../lib/motion-tokens";
import { CertificateStatus } from "./CertificateStatus";
import { CertificateBoundary } from "./CertificateBoundary";
import "./landing.css";

const Reader = lazy(() => import("./CertificateDialog").then(module => ({ default: module.CertificateDialog })));
const trailMedia = "(min-width: 761px) and (hover: hover) and (pointer: fine)";

type SectionProps = {
  sectionRef: RefObject<HTMLElement | null>;
  lang: "id" | "en";
  data: PortfolioCertificates;
  modeQuery: string;
  content: LandingContent["certifications_overview"];
};

function SideTrail({ side, images, active }: { side: "left" | "right"; images: Certificate[]; active: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  const stillImages = useMemo(
    () => images.filter((item) => !isVideoMediaUrl(item.image) && !isMediaCarouselValue(item.image)),
    [images],
  );
  useEffect(() => {
    const zone = layer.current;
    if (!zone || !stillImages.length || !active) return;
    return listenToCertificateTrail(zone, Array.from(zone.querySelectorAll("img")));
  }, [stillImages, active]);
  if (!stillImages.length) return null;
  return <div ref={layer} aria-hidden="true" className={"cert-trail cert-trail-" + side}>
    {stillImages.map(item => <img key={item.id} src={getSafeImageUrl(item.image)} alt="" decoding="async" referrerPolicy="no-referrer" />)}
  </div>;
}

function Trails({
  data,
  ids,
  sectionRef,
}: {
  data: PortfolioCertificates;
  ids: string[] | null;
  sectionRef: RefObject<HTMLElement | null>;
}) {
  const active = useSectionActivity(sectionRef);
  const [mounted, setMounted] = useState(false);
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (active) setMounted(true);
  }, [active]);
  useEffect(() => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const media = matchMedia(trailMedia);
    const sync = () => setEnabled(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const images = useMemo(
    () => (mounted && enabled ? trailItems(data.items, data.categories, ids) : []),
    [mounted, enabled, data.items, data.categories, ids],
  );
  if (!mounted || !images.length) return null;
  return <>
    <SideTrail side="left" images={images} active={active} />
    <SideTrail side="right" images={images} active={active} />
  </>;
}

function CertificateFan({ data, lang, content, category }: Pick<SectionProps, "data" | "lang" | "content"> & {
  category?: CertificateGroup;
}) {
  const reduced = useReducedMotionPreference();
  const opener = useRef<HTMLButtonElement>(null);
  const [readingId, setReadingId] = useState<string>();
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const sheets = useMemo(() => {
    if (content.featuredIds?.length === 0) return [];
    const available = (item: Certificate) => item.image && !unavailable.includes(item.image);
    if (category) {
      const preview = featuredItems(category.items.filter(available), [], null);
      if (preview.length) return preview;
    }
    const groups = unavailable.length
      ? data.categories.map(group => ({ ...group, items: group.items.filter(available) }))
      : data.categories;
    return featuredItems(data.items.filter(available), groups, content.featuredIds);
  }, [category, data.items, data.categories, content.featuredIds, unavailable]);
  const index = readingId ? data.items.findIndex(item => item.id === readingId) : -1;
  const reading = data.items[index];
  const label = content.openCertificate[lang].trim() || (lang === "id" ? "Buka sertifikat" : "Open certificate");
  return <>
    {sheets.length > 0 && <div className="cert-fan" data-size={sheets.length}>
      {sheets.map((item, slot) => {
        const position = ["front", "left", "right"][slot];
        return <CertificateButton key={position} className="cert-leaf" data-position={position}
          aria-label={label + " · " + item.title} aria-haspopup="dialog"
          onClick={event => { opener.current = event.currentTarget; setReadingId(item.id); }}>
          <AssetImage src={getSafeImageUrl(item.image)} alt="" decoding="async" loading="lazy"
            onLoad={event => {
              if (!reduced) event.currentTarget.animate(
                [{ opacity: .5, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }],
                { duration: MOTION_DURATIONS.normal * 1000, easing: "ease-out" },
              );
            }}
            onError={() => setUnavailable(previous => previous.includes(item.image) ? previous : [...previous, item.image])} />
        </CertificateButton>;
      })}
    </div>}
    {reading && <Suspense fallback={<span role="status" className="sr-only">{label}</span>}>
      <Reader item={reading} category={data.categories.find(group => group.id === reading.categoryId)?.name ?? ""}
        lang={lang} credentialLabel={content.openCredential[lang].trim()} index={index} count={data.items.length}
        onStep={offset => setReadingId(data.items[(index + offset + data.items.length) % data.items.length].id)}
        onClose={() => setReadingId(undefined)} restoreFocus={() => opener.current?.focus({ preventScroll: true })} />
    </Suspense>}
  </>;
}

function Invitation({ data, lang, modeQuery, content, sectionRef }: SectionProps) {
  const reduced = useReducedMotionPreference();
  const [hovered, setHovered] = useState<string>();
  const hoverTimerRef = useRef<number | null>(null);
  const [focused, setFocused] = useState<string>();
  useEffect(() => () => {
    if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
  }, []);
  const category = data.categories.find(group => group.id === (hovered ?? focused));
  const skip = reduced || window.location.hash.startsWith("#certifications");
  const count = data.items.length;
  const summary = certificateSummary(content.summary[lang], count, data.categories.length, lang);
  const heading = content.heading[lang].trim();
  const cta = content.cta[lang].trim();
  const rememberSection = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Back also returns here when the visitor reached Section 8 by scrolling.
    window.history.replaceState(window.history.state, "", "/" + modeQuery + "#certifications");
  };
  return <>
    <div className="showcase-gutter cert-heading">
      <h2 id="certificate-heading" className={heading ? "showcase-title-text" : "sr-only"}>
        {heading || (lang === "id" ? "Sertifikasi" : "Certifications")}
      </h2>
    </div>
    {!reduced && <Trails data={data} ids={content.trailIds} sectionRef={sectionRef} />}
    <motion.div className="cert-stage showcase-gutter"
      initial={skip ? false : { opacity: 0, y: SHOWCASE_REVEAL.distance }}
      whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }}
      transition={{ duration: SHOWCASE_REVEAL.headline, ease: SHOWCASE_REVEAL.ease }}>
      <CertificateFan data={data} lang={lang} content={content} category={category} />
      <div className="cert-invitation">
        {count > 0 && summary && <p className="cert-summary tabular-nums text-muted-foreground">{summary}</p>}
        <Link className="certificate-cta" to={"/certifications" + modeQuery} onClick={rememberSection}
          aria-label={cta || (lang === "id" ? "Buka arsip sertifikat" : "Open certificate archive")}>
          {cta && <span>{cta}</span>}
          <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
            strokeLinejoin="round" aria-hidden="true"><path d="M6 42 41 7M8 7H41V40" /></svg>
        </Link>
        {(data.loading || data.failed || !count) && <div className="cert-status text-sm text-muted-foreground">
          <CertificateStatus empty={content.empty[lang]} lang={lang} data={data} />
        </div>}
      </div>
    </motion.div>
    {data.categories.length > 0 && <nav className="cert-index showcase-gutter"
      aria-label={lang === "id" ? "Kategori sertifikat" : "Certificate categories"}>
      {data.categories.map(group => {
        const search = new URLSearchParams(modeQuery);
        search.set("category", group.id);
        const size = group.items.length;
        const name = categoryLabel(group.name);
        return <Link key={group.id} to={"/certifications?" + search} onClick={rememberSection}
          aria-label={name + ", " + size + (lang === "id" ? " sertifikat" : size === 1 ? " certificate" : " certificates")}
          onPointerEnter={event => {
            if (event.pointerType !== "mouse") return;
            if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
            hoverTimerRef.current = window.setTimeout(() => {
              hoverTimerRef.current = null;
              setHovered(group.id);
            }, 90);
          }}
          onPointerLeave={() => {
            if (hoverTimerRef.current !== null) {
              window.clearTimeout(hoverTimerRef.current);
              hoverTimerRef.current = null;
            }
            setHovered(undefined);
          }}
          onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setFocused(group.id); }}
          onBlur={() => setFocused(undefined)}>
          <span>{name}</span><small>{String(size).padStart(2, "0")}</small>
        </Link>;
      })}
    </nav>}
  </>;
}

export function CertificationSection(props: SectionProps) {
  return <section id="certifications" tabIndex={-1} ref={props.sectionRef} lang={props.lang}
    aria-labelledby="certificate-heading" className="cert-landing bg-card text-foreground dark:bg-background">
    <CertificateBoundary lang={props.lang}>
      <Invitation {...props} />
    </CertificateBoundary>
  </section>;
}
