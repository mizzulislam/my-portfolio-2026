import { CertificateButton, GlowStroke } from "./CertificateControls";
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { useReducedMotionPreference } from "../../hooks/useReducedMotionPreference";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Certificate, CertificateGroup } from "../../types";
import { categoryIcon } from "./categoryIcons";
import { CredentialLink, DocumentImage } from "./CertificateDialog";
import { MOTION_DURATIONS, MOTION_EASINGS, SHOWCASE_REVEAL } from "../../lib/motion-tokens";

type GalleryProps = {
  items: Certificate[];
  categories: CertificateGroup[];
  openLabel: string;
  credentialLabel: string;
  position: number;
  stacked: boolean;
  slots: number;
  lang: "id" | "en";
  select: (id: string) => void;
  search: string;
  onOpen: (target: HTMLElement) => void;
};

function cards(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLAnchorElement>("[data-document]"));
}

function alignRow(root: HTMLElement, card: HTMLElement, smooth: boolean) {
  const from = root.getBoundingClientRect();
  const to = card.getBoundingClientRect();
  root.scrollBy({ left: to.left - from.left - (from.width - to.width) / 2, behavior: smooth ? "smooth" : "instant" });
}

export function CertificateGallery({ items, categories, position, stacked, slots, lang, select, search, openLabel, credentialLabel, onOpen }: GalleryProps) {
  const id = lang === "id";
  const reduced = useReducedMotionPreference();
  const active = items[position];
  const shelf = useRef<HTMLUListElement>(null);
  const entrance = useRef<Animation[]>([]);
  const previous = useRef<{ stacked: boolean; frames: Map<string, DOMRect> }>(null);
  const [start, setStart] = useState(0);
  const [preview, setPreview] = useState<"hover" | "selection" | null>(null);
  const [announcement, announce] = useState("");
  const size = Math.min(slots, items.length);
  const first = Math.min(position, Math.max(0, position - size + 1, Math.min(start, items.length - size)));
  const visible = stacked ? items.slice(first, first + size) : items;
  const category = categories.find(c => c.id === active.categoryId);
  const Icon = categoryIcon(category?.icon);
  const route = (item: Certificate) => "/certifications/" + encodeURIComponent(item.id) + search;
  const label = openLabel || (id ? "Lihat sertifikat" : "View certificate");

  useLayoutEffect(() => {
    if (first !== start) setStart(first);
  }, [first, start]);

  // Preserve the selected sheet when switching between the two layouts.
  useLayoutEffect(() => {
    const root = shelf.current!;
    const links = cards(root);
    finishEntrance();
    const selected = links.find(el => el.hasAttribute("aria-current"));
    const prior = previous.current;
    const switched = prior && prior.stacked !== stacked;
    if (stacked) root.scrollLeft = 0;
    else if (selected && (!prior || switched)) alignRow(root, selected, false);
    if (switched && !reduced) root.dataset.switching = "";
    const frames = new Map<string, DOMRect>();
    const measure = () => {
      for (const link of links) {
        frames.set(link.dataset.document!, link.querySelector(".cert-sheet")!.getBoundingClientRect());
      }
    };
    measure();
    if (!prior && stacked && !reduced) {
      entrance.current = links.map((link, n) => link.animate([
        { opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" },
      ], { duration: SHOWCASE_REVEAL.group * 1000, delay: Math.min(n, 3) * SHOWCASE_REVEAL.stagger * 1000,
        easing: MOTION_EASINGS.inOutCubic, fill: "backwards" }));
    }
    if (switched && !reduced) {
      const duration = MOTION_DURATIONS.slow * 1000;
      for (const link of links) {
        const from = prior.frames.get(link.dataset.document!);
        const to = frames.get(link.dataset.document!)!;
        if (to.right < 0 || to.left > innerWidth) continue;
        const sheet = link.querySelector<HTMLElement>(".cert-sheet")!;
        sheet.getAnimations().forEach(animation => animation.cancel());
        if (!from || from.right < 0 || from.left > innerWidth) {
          sheet.animate([{ opacity: 0 }, { opacity: 1 }], { delay: duration * .4, duration: duration * .6, fill: "backwards" });
          continue;
        }
        const dx = from.left + from.width / 2 - to.left - to.width / 2;
        const dy = from.top + from.height / 2 - to.top - to.height / 2;
        sheet.animate([
          { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})` },
          { transform: "none" },
        ], { duration, easing: MOTION_EASINGS.inOutCubic });
      }
    }
    previous.current = { stacked, frames };
    root.addEventListener("scrollend", measure);
    const timer = switched && !reduced ? window.setTimeout(() => {
      delete root.dataset.switching;
      measure();
    }, MOTION_DURATIONS.slow * 1000) : undefined;
    return () => {
      clearTimeout(timer);
      delete root.dataset.switching;
      root.removeEventListener("scrollend", measure);
    };
  }, [stacked, first, size, reduced, items]);

  function finishEntrance() {
    for (const animation of entrance.current) animation.cancel();
    entrance.current = [];
  }

  function resetShelf() {
    setPreview(null);
    select(items[first].id);
    announce("");
  }

  function choose(index: number, focus: boolean) {
    finishEntrance();
    const next = items[index];
    if (!next) return;
    setPreview("selection");
    select(next.id);
    announce(`${index + 1} ${id ? "dari" : "of"} ${items.length} · ${next.title}`);
    requestAnimationFrame(() => {
      const root = shelf.current;
      if (!root) return;
      const link = cards(root).find(el => el.dataset.document === next.id);
      if (!link) return;
      if (!stacked) alignRow(root, link, !reduced);
      if (focus) link.focus({ preventScroll: true });
    });
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const index = { ArrowLeft: position - 1, ArrowRight: position + 1, Home: 0, End: items.length - 1 }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    choose(index, true);
  };

  return <div className="cert-gallery" data-layout={stacked ? "rack" : "row"}>
    <div className="cert-stage-wrap">
      <ul ref={shelf} className="cert-documents" tabIndex={stacked ? -1 : undefined}
        style={stacked ? { "--intervals": Math.max(1, size - 1) } as CSSProperties : undefined}
        aria-label={id ? "Daftar sertifikat" : "Certificates"}
        onPointerLeave={() => {
          if (stacked && preview === "hover") resetShelf();
        }}
        onFocus={event => {
          if (stacked && event.target === event.currentTarget) resetShelf();
        }}
        onKeyDown={onKey} onScrollEnd={event => {
          if (stacked) return;
          const root = event.currentTarget;
          const bounds = root.getBoundingClientRect();
          const links = cards(root);
          const current = links.find(link => link.dataset.document === active.id)?.getBoundingClientRect();
          if (current && current.left >= bounds.left - 1 && current.right <= bounds.right + 1) return;
          const center = bounds.left + bounds.width / 2;
          const distances = links.map(link => Math.abs(link.getBoundingClientRect().left + link.offsetWidth / 2 - center));
          const closest = items[distances.indexOf(Math.min(...distances))];
          if (closest) select(closest.id);
        }}>
        {visible.map((item, n) => {
          const slot = n - (size - 1) / 2;
          const drawn = item === active && (preview !== null || position !== first);
          const style = stacked ? {
            "--offset": slot,
            "--advance": drawn ? 1 : 0,
            "--layer": size - n,
          } as CSSProperties : { zIndex: items.length - n };
          return <li key={item.id} style={style}>
            <Link data-document={item.id} aria-current={item.id === active.id ? "true" : undefined}
              aria-label={label + " · " + item.title} aria-haspopup="dialog"
              to={route(item)} state={{ fromCertificateGallery: true, openerId: item.id }}
              onPointerMove={event => {
                if (!stacked || event.pointerType !== "mouse" || (preview === "hover" && item === active)) return;
                finishEntrance();
                setPreview("hover");
                select(item.id);
              }}
              onFocus={event => {
                finishEntrance();
                if (stacked && !event.currentTarget.matches(":focus-visible")) return;
                setPreview("selection");
                select(item.id);
                if (!stacked && event.currentTarget.matches(":focus-visible")) alignRow(shelf.current!, event.currentTarget, false);
              }}
              onClick={event => {
                select(item.id);
                // Restore the rack after mouse previews. Keyboard users return to their exact link.
                const fromHover = stacked && preview === "hover" && event.detail > 0;
                onOpen(fromHover ? shelf.current! : event.currentTarget);
              }}>
              <span className="cert-sheet"><span className="cert-paper glow-border-control">
                <DocumentImage item={item} lang={lang} decorative />
                <GlowStroke />
              </span></span>
              {!stacked && <span className="cert-caption">
                <strong title={item.title}>{item.title}</strong>
                <span>{[item.issuer, item.issued].filter(Boolean).join(" · ")}</span>
              </span>}
            </Link>
          </li>;
        })}
      </ul>
      {items.length > 1 && <div className="cert-controls">
        <CertificateButton className="cert-action" disabled={!position} onClick={() => choose(position - 1, false)}
          aria-label={id ? "Sertifikat sebelumnya" : "Previous certificate"}><ChevronLeft /></CertificateButton>
        <span className="cert-progress" aria-hidden="true"><span style={{ transform: `scaleX(${(position + 1) / items.length})` }} /></span>
        <CertificateButton className="cert-action" disabled={position === items.length - 1} onClick={() => choose(position + 1, false)}
          aria-label={id ? "Sertifikat berikutnya" : "Next certificate"}><ChevronRight /></CertificateButton>
        <span className="sr-only" role="status">{announcement}</span>
      </div>}
    </div>
    <div className="cert-information">
      <div className="cert-information-body">
        <p className="flex items-center gap-2">
          {category?.icon && <Icon size={16} className="shrink-0" aria-hidden="true" />}{category?.name}
        </p>
        <h2>{active.title}</h2>
        <p>{[active.issuer, active.issued].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        {openLabel && <Link className="cert-action glow-border-control" data-primary="true" to={route(active)} state={{ fromCertificateGallery: true, openerId: active.id }}
          aria-haspopup="dialog" onClick={event => onOpen(event.currentTarget)}>{openLabel}<ArrowUpRight aria-hidden="true" /><GlowStroke /></Link>}
        <CredentialLink label={credentialLabel} item={active} lang={lang} />
      </div>
    </div>
  </div>;
}
