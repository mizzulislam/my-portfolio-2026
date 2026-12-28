import { CertificateButton } from "./CertificateControls";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { SubpageBreadcrumb, SubpageHeader } from "@/src/components/layout/SubpageBreadcrumb";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { GalleryHorizontal, Layers } from "lucide-react";
import { useReducedMotionPreference } from "../../hooks/useReducedMotionPreference";
import { getSubpageReturnTarget, markReturningToHome } from "../../lib/homeReturnState";
import { useDocumentSeo, buildBreadcrumbSchema, SITE_NAME, SITE_ORIGIN } from "../../lib/seo";
import { SmartEdgePanel } from "../../components/layout/SmartEdgePanel";
import { SubpageFooter } from "../../components/layout/SubpageFooter";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import { useCertificateCollection } from "../../hooks/usePortfolioCertifications";
import type { PortfolioMode } from "../../types/portfolioMode";
import { CertificateGallery } from "./CertificateGallery";
import { CertificateDialog } from "./CertificateDialog";
import { CertificateStatus } from "./CertificateStatus";
import "./archive.css";

type ArchiveProps = ComponentProps<typeof SmartEdgePanel> & { mode: PortfolioMode };

function useViewport() {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  return width;
}

export default function CertificateArchivePage({ mode, ...controls }: ArchiveProps) {
  const { lang } = controls;
  const id = lang === "id";
  const data = useCertificateCollection();
  const content = useSiteSettings().landing_content.certifications_overview;
  const title = content.archiveHeading[lang].trim();
  const credentialLabel = content.openCredential[lang].trim();
  const { id: documentId } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [selected, select] = useState<string>();
  const width = useViewport();
  const reduced = useReducedMotionPreference();
  const supportsStack = width >= 360 && !reduced && CSS.supports("transform", "perspective(800px) rotateY(20deg)");
  const reading = documentId ? data.items.find(item => item.id === documentId) : undefined;
  const filter = data.categories.find(c => c.id === params.get("category"));
  const category = reading && filter && filter.id !== reading.categoryId
    ? data.categories.find(c => c.id === reading.categoryId) : filter;
  const items = category ? category.items : data.items;
  const canStack = supportsStack && items.length > 1;
  const stacked = canStack && (params.get("view") === "rack" || (!params.has("view") && width >= 640));
  // Paging in the dialog must not move the original card out of the shelf.
  const fromGallery = Boolean(location.state?.fromCertificateGallery);
  const matchId = fromGallery ? location.state?.openerId ?? selected : reading?.id ?? selected;
  const readingPosition = reading ? items.indexOf(reading) : -1;
  const position = matchId ? Math.max(0, items.findIndex(item => item.id === matchId)) : 0;
  const active = items[position];
  const home = mode === "creator" ? "/?mode=seni" : "/";
  const search = new URLSearchParams(params);
  if (mode === "creator") search.set("mode", "seni");
  else search.delete("mode");
  if (!data.loading) {
    if (category) search.set("category", category.id);
    else search.delete("category");
  }
  const suffix = search.size ? "?" + search.toString() : "";
  const closeDetail = () => {
    if (fromGallery) navigate(-1);
    else navigate("/certifications" + suffix, { replace: true });
  };

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (reading && matchId) select(matchId);
  }, [reading, matchId]);

  useEffect(() => {
    if (!data.loading && location.search !== suffix) {
      navigate(location.pathname + suffix, { replace: true, state: location.state });
    }
  }, [data.loading, location.pathname, location.search, suffix, navigate, location.state]);

  function change(key: "category" | "view", value: string) {
    if (value) search.set(key, value);
    else search.delete(key);
    navigate({ pathname: "/certifications", search: search.toString() }, { replace: true });
  }

  useEffect(() => {
    const selected = document.querySelector<HTMLElement>(".cert-filters [aria-pressed=true]");
    const parent = selected?.parentElement;
    if (!selected || !parent) return;
    const start = selected.offsetLeft;
    if (start < parent.scrollLeft || start + selected.offsetWidth > parent.scrollLeft + parent.clientWidth) {
      parent.scrollTo({ left: start, behavior: "instant" });
    }
  }, [category?.id, lang]);

  const missing = Boolean(documentId && !reading && !data.loading);
  const seoPath = documentId ? `/certifications/${documentId}` : "/certifications";
  const pageTitle = reading
    ? `${reading.title} — ${SITE_NAME}`
    : id
      ? `Arsip Sertifikat & Lisensi — ${SITE_NAME}`
      : `Certificate Archive — ${SITE_NAME}`;
  const pageDesc = reading
    ? `${reading.title}${reading.issuer ? ` (${reading.issuer})` : ""} — Sertifikat & lisensi resmi ${SITE_NAME}.`
    : id
      ? `Kumpulan lisensi dan sertifikat resmi ${SITE_NAME}, termasuk Certified Tax Technician (CTT), Google AI, dan BNSP.`
      : `Official licenses and certifications archive of ${SITE_NAME}, including Certified Tax Technician (CTT), Google AI, and BNSP.`;

  useDocumentSeo({
    title: pageTitle,
    description: pageDesc,
    path: seoPath,
    image: reading?.image,
    noindex: missing,
    lang,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: pageTitle,
          description: pageDesc,
          url: `${SITE_ORIGIN}${seoPath}`,
        },
        buildBreadcrumbSchema([
          { name: SITE_NAME, path: "/" },
          { name: id ? "Sertifikasi" : "Certifications", path: "/certifications" },
          ...(reading ? [{ name: reading.title, path: seoPath }] : []),
        ]),
      ],
    },
  });

  const backReturn = getSubpageReturnTarget(home + "#certifications", {
    focusCertificateLink: true,
  });

  return <div className="cert-archive flex min-h-dvh flex-col bg-card text-foreground dark:bg-background" lang={lang}>
    <a href="#certificate-archive-heading" className="sr-only focus:not-sr-only">{id ? "Ke arsip" : "Skip to archive"}</a>
    <SmartEdgePanel {...controls} contactHref={home + "#contact"} />
    <SubpageHeader className="sticky top-0 z-40">
      <div className="cert-top showcase-gutter flex min-h-16 items-center justify-between gap-4 pb-px">
        <SubpageBreadcrumb
          lang={lang}
          parents={[{
            label: id ? "Sertifikasi" : "Certifications",
            ...backReturn,
            onClick: markReturningToHome,
          }]}
          current={id ? "Arsip" : "Archive"}
        />
        {active && <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
          {position + 1} {id ? "dari" : "of"} {items.length}
        </span>}
      </div>
    </SubpageHeader>
    <main className="cert-main showcase-gutter flex-1 pt-5 pb-14 sm:pt-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className={title ? "cert-title" : "sr-only"} id="certificate-archive-heading" tabIndex={-1} ref={heading}>
          {title || (id ? "Arsip sertifikat" : "Certificate archive")}
        </h1>
        {canStack && <div role="group" aria-label={id ? "Tampilan arsip" : "Archive view"} className="flex gap-2">
          <CertificateButton className="cert-action" aria-pressed={stacked} onClick={() => change("view", "rack")}>
            <Layers aria-hidden="true" /> {id ? "Rak" : "Shelf"}
          </CertificateButton>
          <CertificateButton className="cert-action" aria-pressed={!stacked} onClick={() => change("view", "row")}>
            <GalleryHorizontal aria-hidden="true" /> {id ? "Baris" : "Row"}
          </CertificateButton>
        </div>}
      </div>
      <div className="cert-notice mt-4 text-sm text-muted-foreground sm:mt-5"><CertificateStatus empty={content.empty[lang]} data={data} lang={lang} /></div>
      {missing && <div role="alert" className="my-6">
        <p>{id ? "Sertifikat ini tidak ditemukan." : "Certificate not found."}</p>
        <CertificateButton className="cert-action mt-3" onClick={closeDetail}>{id ? "Kembali ke arsip" : "Back to archive"}</CertificateButton>
      </div>}
      {!!data.categories.length && <div role="group" className="cert-filters" aria-label={id ? "Kategori" : "Categories"}>
        <button type="button" aria-pressed={!category} onClick={() => change("category", "")}>{id ? "Semua" : "All"}</button>
        {data.categories.map(c => <button type="button" key={c.id} aria-pressed={category?.id === c.id}
          onClick={() => change("category", c.id)}>{c.name}</button>)}
      </div>}
      <span className="sr-only" role="status">{items.length} {id ? "sertifikat" : "certificates"}</span>
      {category?.description && <details key={"description-" + category.id} className="cert-description">
        <summary>{id ? "Tentang kategori" : "About this category"}</summary>
        <p>{category.description}</p>
      </details>}
      {active ? <CertificateGallery key={"gallery-" + (category?.id ?? "all")} items={items} position={position}
        openLabel={content.openCertificate[lang].trim()} credentialLabel={credentialLabel}
        categories={data.categories} stacked={stacked} slots={width >= 1024 ? 15 : width >= 640 ? 11 : 5}
        select={select} lang={lang} search={suffix} onOpen={target => { opener.current = target; }} />
        : category && <div className="py-16">
          <p>{id ? "Kategori ini masih kosong." : "No certificates in this category."}</p>
          <CertificateButton className="cert-action mt-4" onClick={() => change("category", "")}>
            {id ? "Lihat semua" : "Show all"}
          </CertificateButton>
        </div>}
      {reading && <CertificateDialog credentialLabel={credentialLabel} item={reading} lang={lang} index={readingPosition} count={items.length}
        category={data.categories.find(c => c.id === reading.categoryId)?.name ?? ""}
        onStep={offset => {
          const next = items[(readingPosition + offset + items.length) % items.length];
          navigate("/certifications/" + encodeURIComponent(next.id) + suffix, { replace: true, state: location.state });
        }} onClose={closeDetail}
        restoreFocus={() => {
          const card = fromGallery ? document.querySelector<HTMLElement>(".cert-documents [aria-current=true]") : null;
          const target = opener.current?.isConnected ? opener.current : card ?? heading.current;
          target?.focus({ preventScroll: true });
          opener.current = null;
        }} />}
    </main>
    <SubpageFooter isDark={controls.isDark} lang={lang} identityMode={mode} />
  </div>;
}
