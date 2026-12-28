import { CertificateButton, GlowStroke } from "./CertificateControls";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Maximize, X, ZoomIn, ZoomOut } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "../../components/ui/dialog";
import { OverlayScrollbar } from "../../components/layout/OverlayScrollbar";
import { AssetImage } from "../../components/ui/creative-ledger/AssetImage";
import { PortfolioVideo } from "../../components/ui/creative-ledger/PortfolioVideo";
import type { Certificate } from "../../types";
import { getSafeImageUrl } from "../../lib/imageHelper";
import { isVideoMediaUrl } from "../../lib/mediaTypes";
import { isMediaCarouselValue } from "../../lib/mediaCarousel";
import "./reader.css";

type Language = "id" | "en";

export function DocumentImage({ item, lang, decorative = false, onAspectRatio }: {
  item: Certificate; lang: Language; decorative?: boolean; onAspectRatio?: (ratio: number) => void;
}) {
  const [retry, setRetry] = useState(0);
  const src = getSafeImageUrl(item.image);
  if (isVideoMediaUrl(src)) {
    return (
      <PortfolioVideo
        key={item.id + "-" + retry}
        src={src}
        controls={!decorative}
        autoPlay={decorative}
        loop={decorative}
        muted={decorative}
        playsInline
        preload="metadata"
        aria-label={decorative ? undefined : item.title}
        aria-hidden={decorative ? true : undefined}
        onLoadedMetadata={onAspectRatio && ((event) => {
          const { videoWidth, videoHeight } = event.currentTarget;
          if (videoHeight) onAspectRatio(videoWidth / videoHeight);
        })}
        className="block h-full w-full object-contain"
      />
    );
  }
  return <AssetImage key={item.id + "-" + retry} src={src} alt={decorative ? "" : item.title}
    onLoad={onAspectRatio && (event => {
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (naturalHeight) onAspectRatio(naturalWidth / naturalHeight);
    })}
    className="block h-full w-full object-contain" loading={decorative ? "lazy" : "eager"}
    fallback={<span className="grid size-full place-content-center gap-3 p-4 text-center text-sm text-muted-foreground">
      {lang === "id" ? "Gambar tidak tersedia" : "Image unavailable"}
      {item.image && !decorative && <CertificateButton onClick={() => setRetry(v => v + 1)}
        className="min-h-11 cursor-pointer rounded-full px-3 underline">{lang === "id" ? "Coba lagi" : "Retry"}</CertificateButton>}
    </span>} />;
}

export function CredentialLink({ item, lang, label }: { item: Certificate; lang: Language; label: string }) {
  if (!item.link || !label) return null;
  return <a target="_blank" rel="noopener noreferrer" href={item.link} className="cert-action glow-border-control">
    {label}
    <span className="sr-only">{lang === "id" ? " (tab baru)" : " (new tab)"}</span>
    <ArrowUpRight aria-hidden="true" /><GlowStroke />
  </a>;
}

const zoomLevels = [100, 110, 130, 150, 175, 200, 250, 300];

function CertificatePreview({ item, lang }: { item: Certificate; lang: Language }) {
  const id = lang === "id";
  const viewport = useRef<HTMLDivElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const center = useRef({ x: .5, y: .5 });
  const drag = useRef({ x: 0, y: 0 });
  const [ratio, setRatio] = useState(1.414);
  const [level, setLevel] = useState(0);
  const zoom = zoomLevels[level];
  const zoomIn = id ? "Perbesar" : "Zoom in";
  const fit = id ? "Pas di layar" : "Fit to screen";

  // Keep the same part of the document in the center when changing scale.
  function changeLevel(next: number) {
    const area = viewport.current!;
    center.current = {
      x: (area.scrollLeft + area.clientWidth / 2) / area.scrollWidth,
      y: (area.scrollTop + area.clientHeight / 2) / area.scrollHeight,
    };
    if (!next) plus.current?.focus({ preventScroll: true });
    setLevel(next);
  }
  useLayoutEffect(() => {
    const area = viewport.current!;
    area.scrollLeft = area.scrollWidth * center.current.x - area.clientWidth / 2;
    area.scrollTop = area.scrollHeight * center.current.y - area.clientHeight / 2;
  }, [zoom, ratio]);

  return <div className="min-w-0">
    <div className="cert-image-frame">
      <div ref={viewport} className="cert-viewport no-scrollbar" data-zoom={level > 0}
        tabIndex={level ? 0 : undefined} role="region" aria-label={item.title}
        onPointerDown={event => {
          if (!level || event.pointerType !== "mouse" || event.button !== 0) return;
          const area = event.currentTarget;
          drag.current = { x: event.clientX + area.scrollLeft, y: event.clientY + area.scrollTop };
          area.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const area = event.currentTarget;
          if (event.pointerType !== "mouse" || !area.hasPointerCapture(event.pointerId)) return;
          area.scrollLeft = drag.current.x - event.clientX;
          area.scrollTop = drag.current.y - event.clientY;
        }}>
        <div className="cert-page" style={{ width: `min(${zoom}cqw, ${zoom * ratio}cqh)`, aspectRatio: ratio }}>
          <DocumentImage item={item} lang={lang} onAspectRatio={setRatio} />
        </div>
      </div>
      <OverlayScrollbar embedded containerRef={viewport} isDark={false} />
      <OverlayScrollbar embedded containerRef={viewport} axis="x" isDark={false} />
    </div>
    {item.image && !isVideoMediaUrl(item.image) && !isMediaCarouselValue(item.image) && <div className="cert-zoom-controls">
      {level > 0 && <>
        <CertificateButton className="cert-action" onClick={() => changeLevel(0)} aria-label={fit} title={fit}>
          <Maximize aria-hidden="true" />
        </CertificateButton>
        <CertificateButton className="cert-action" onClick={() => changeLevel(level - 1)}
          aria-label={id ? "Perkecil" : "Zoom out"}><ZoomOut aria-hidden="true" /></CertificateButton>
      </>}
      <output className="text-sm tabular-nums" aria-label={id ? "Skala" : "Scale"}>{zoom}%</output>
      <CertificateButton ref={plus} className="cert-action" onClick={() => changeLevel(level + 1)}
        aria-label={level ? zoomIn : undefined} disabled={level === zoomLevels.length - 1}>
        <ZoomIn aria-hidden="true" />{!level && zoomIn}
      </CertificateButton>
    </div>}
  </div>;
}

export function CertificateDialog({ item, category, credentialLabel, lang, index, count, onStep, onClose, restoreFocus }: {
  item: Certificate; category: string; credentialLabel: string; lang: Language; index: number; count: number;
  onStep: (offset: number) => void; onClose: () => void; restoreFocus: () => void;
}) {
  const [open, setOpen] = useState(true);
  const closingAt = useRef<string | null>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const id = lang === "id";
  const fields = [
    [id ? "Penerbit" : "Issuer", item.issuer],
    [id ? "Kategori" : "Category", category],
    [id ? "Terbit" : "Issued", item.issued],
    [item.expired ? (id ? "Masa berlaku berakhir" : "Expired") : (id ? "Berlaku hingga" : "Valid through"), item.expires],
    [id ? "ID kredensial" : "Credential ID", item.credentialId],
  ];
  return <Dialog open={open} onOpenChange={next => {
    if (!next) closingAt.current = window.location.href;
    setOpen(next);
  }}>
    <DialogContent aria-describedby={undefined} lang={lang} data-lenis-prevent
      className="cert-reader" overlayClassName="cert-scrim"
      onOpenAutoFocus={event => { event.preventDefault(); close.current?.focus(); }}
      onCloseAutoFocus={event => {
        event.preventDefault();
        // Radix finishes the exit animation before restoring focus. Back may already have closed the route.
        if (closingAt.current === window.location.href) onClose();
        restoreFocus();
      }}>
      <div className="cert-toolbar">
        <div className="flex items-center gap-2 sm:gap-4">
          <CertificateButton className="cert-action" hidden={count < 2} onClick={() => onStep(-1)}
            aria-label={id ? "Sertifikat sebelumnya" : "Previous certificate"}><ChevronLeft /></CertificateButton>
          <span role="status" className="text-sm tabular-nums">{index + 1} {id ? "dari" : "of"} {count}<span className="sr-only"> · {item.title}</span></span>
          <CertificateButton className="cert-action" hidden={count < 2} onClick={() => onStep(1)}
            aria-label={id ? "Sertifikat berikutnya" : "Next certificate"}><ChevronRight /></CertificateButton>
        </div>
        <DialogClose className="cert-action glow-border-control" ref={close} aria-label={id ? "Tutup" : "Close"}><X /><GlowStroke /></DialogClose>
      </div>
      <div className="cert-reader-content" key={item.id}>
        <div className="cert-reader-scroll no-scrollbar" ref={scrollArea}>
          <div className="cert-reader-body">
            <CertificatePreview item={item} lang={lang} />
            <div className="min-w-0 wrap-anywhere">
              <DialogTitle className="font-display text-2xl font-semibold tracking-tight">{item.title}</DialogTitle>
              <dl className="my-6 text-sm">
                {fields.map(([label, value]) => value && <div key={label} className="border-t py-3">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-medium">{value}</dd>
                </div>)}
              </dl>
              <div className="flex justify-end">
                <CredentialLink label={credentialLabel} item={item} lang={lang} />
              </div>
            </div>
          </div>
        </div>
        <OverlayScrollbar embedded containerRef={scrollArea} />
      </div>
    </DialogContent>
  </Dialog>;
}
