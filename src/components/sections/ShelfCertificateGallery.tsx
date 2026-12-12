import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  LayoutGrid,
  MapPin,
  X,
} from "lucide-react";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";
import { cn } from "../../lib/utils";
import { educationDeskAssets, openEducationAlbumPosition } from "../../features/education/educationScene";
import { lockPageScroll } from "../../lib/pageScrollLock";
import {
  siteSettingsApi,
  SITE_SETTINGS_UPDATED_EVENT,
} from "../../lib/api/siteSettings";
import {
  DEFAULT_NON_FORMAL_CERTS,
  NonFormalCertEntry,
} from "../../types/siteSettings";

type GalleryState =
  | "closed"
  | "opening"
  | "opened_stacked"
  | "spread_on_shelf"
  | "closing";

interface ShelfCertificate {
  id: string;
  category: { id: string; en: string };
  title: { id: string; en: string };
  issuer: string;
  field: { id: string; en: string };
  date: string;
  location: string;
  credentialNo: string;
  details: { id: string[]; en: string[] };
  competencies: { id: string[]; en: string[] };
  shelfImage: string;
  fullImage: string;
  /** Position inside the desk coordinate space when stacked on the open album's right pocket */
  stackedPos: { left: string; top: string; width: string; zIndex: number };
  /** Position inside the desk coordinate space when lined up side-by-side on the upper shelf */
  spreadPos: { left: string; top: string; width: string; zIndex: number };
}

const SHELF_CERTIFICATES: ShelfCertificate[] = [
  {
    id: "bnsp-teknisi-akuntansi",
    category: {
      id: "Sertifikasi Kompetensi Nasional",
      en: "National Competency Certification",
    },
    title: {
      id: "Sertifikat Kompetensi Teknisi Akuntansi",
      en: "Certificate of Competence — Accounting Technician",
    },
    issuer: "Badan Nasional Sertifikasi Profesi (BNSP)",
    field: {
      id: "Menyusun Laporan Keuangan Entitas Tunggal",
      en: "Preparing Single Entity Financial Statements",
    },
    date: "Jul 2026",
    location: "Surakarta, Jawa Tengah",
    credentialNo: "0000.N69.0.3.1950.00110.2.0725",
    details: {
      id: [
        "Lulus uji kompetensi resmi LSP BPVP Surakarta atas nama BNSP pada skema Teknisi Akuntansi Pratama.",
        "Memvalidasi penguasaan siklus akuntansi penuh mulai dari pencatatan jurnal, buku besar, hingga penyusunan laporan keuangan entitas tunggal.",
        "Menguasai penerapan standar akuntansi keuangan serta pengendalian dokumen transaksi secara akurat dan terstruktur.",
      ],
      en: [
        "Passed the official BNSP competency assessment via LSP BPVP Surakarta under the Junior Accounting Technician scheme.",
        "Validated mastery of the full accounting cycle from journal entries and general ledger to single-entity financial statements.",
        "Demonstrated accurate financial reporting and structured transaction documentation in compliance with accounting standards.",
      ],
    },
    competencies: {
      id: [
        "Siklus Akuntansi",
        "Jurnal & Buku Besar",
        "Laporan Keuangan Entitas Tunggal",
        "Rekonsiliasi Bank",
        "Kas Kecil & Kas Bank",
        "Standar Akuntansi",
      ],
      en: [
        "Accounting Cycle",
        "Journal & General Ledger",
        "Single Entity Financial Statements",
        "Bank Reconciliation",
        "Petty Cash & Cash Flow",
        "Accounting Standards",
      ],
    },
    shelfImage: "/assets/creative-ledger/certificates/cert-bnsp.webp",
    fullImage: "/assets/creative-ledger/certificates/cert-bnsp-full.webp",
    stackedPos: { left: "22.39%", top: "5.25%", width: "11.3%", zIndex: 27 },
    spreadPos: { left: "41.5%", top: "8.42%", width: "10%", zIndex: 27 },
  },
  {
    id: "psc-brevet-ab",
    category: {
      id: "Pelatihan Perpajakan Terapan",
      en: "Applied Taxation Training",
    },
    title: {
      id: "Pelatihan Perpajakan Brevet A & B Terapan",
      en: "Applied Tax Training Brevet A & B",
    },
    issuer: "Piranha Smart Center",
    field: {
      id: "Perpajakan Orang Pribadi & Badan",
      en: "Individual & Corporate Taxation",
    },
    date: "Sep 2023",
    location: "Yogyakarta, Indonesia",
    credentialNo: "001/PSC/EBVT-UINSUKA-II/IX/2023",
    details: {
      id: [
        "Menyelesaikan pelatihan intensif perpajakan terapan Brevet A & B berbasis aplikasi dan web.",
        "Menguasai perhitungan, pemotongan, penyetoran, dan pelaporan PPh Pasal 21, PPh Badan, PPh Pemotongan/Pemungutan, serta PPN.",
        "Terampil mengoperasikan sistem administrasi perpajakan elektronik (e-Faktur, e-Bupot, dan pelaporan SPT Masa/Tahunan).",
      ],
      en: [
        "Completed intensive application- and web-based Brevet A & B applied taxation training.",
        "Mastered calculation, withholding, payment, and filing for Income Tax (Art. 21, Corporate, Withholding) and VAT.",
        "Proficient in electronic tax administration systems including e-Faktur, e-Bupot, and periodic/annual tax return filing.",
      ],
    },
    competencies: {
      id: [
        "KUP",
        "PPh Pasal 21",
        "PPh Badan",
        "PPN & PPnBM",
        "PPh Pot-Put",
        "e-Faktur & e-Bupot",
        "Pelaporan SPT",
      ],
      en: [
        "Tax General Provisions",
        "Income Tax Art. 21",
        "Corporate Income Tax",
        "VAT & Luxury Tax",
        "Withholding Tax",
        "e-Faktur & e-Bupot",
        "Tax Return Filing",
      ],
    },
    shelfImage: "/assets/creative-ledger/certificates/cert-psc.webp",
    fullImage: "/assets/creative-ledger/certificates/cert-psc-full.webp",
    stackedPos: { left: "21.45%", top: "10.17%", width: "13.73%", zIndex: 28 },
    spreadPos: { left: "55.2%", top: "10.17%", width: "13.72%", zIndex: 28 },
  },
  {
    id: "google-ai-coursera",
    category: {
      id: "Sertifikat Profesional",
      en: "Professional Certificate",
    },
    title: {
      id: "Google AI Professional Certificate",
      en: "Google AI Professional Certificate",
    },
    issuer: "Google & Coursera",
    field: {
      id: "Applied AI & Workflow Automation",
      en: "Applied AI & Workflow Automation",
    },
    date: "Sep 2026",
    location: "Coursera • Online",
    credentialNo: "UV4GDQA89R3L",
    details: {
      id: [
        "Menyelesaikan 8 modul sertifikasi profesional dari Google untuk penerapan AI generatif di lingkungan kerja.",
        "Menguasai prompt engineering, riset & sintesis informasi, analisis data, serta otomasi pembuatan konten dan dokumen.",
        "Membangun 20+ artefak solusi berbasis AI termasuk perancangan dan deployment aplikasi kustom.",
      ],
      en: [
        "Completed 8 professional modules from Google on applying generative AI across workplace workflows.",
        "Mastered prompt engineering, research synthesis, data analysis, and automated content/document creation.",
        "Built 20+ AI-powered artifacts including custom AI application design and deployment.",
      ],
    },
    competencies: {
      id: [
        "AI Fundamentals",
        "Prompt Engineering",
        "AI for Research",
        "AI Data Analysis",
        "App Building",
        "App Deployment",
      ],
      en: [
        "AI Fundamentals",
        "Prompt Engineering",
        "AI for Research",
        "AI Data Analysis",
        "App Building",
        "App Deployment",
      ],
    },
    shelfImage: "/assets/creative-ledger/certificates/cert-google-ai.webp",
    fullImage: "/assets/creative-ledger/certificates/cert-google-ai-full.webp",
    stackedPos: { left: "21.98%", top: "12.69%", width: "12.78%", zIndex: 29 },
    spreadPos: { left: "71.2%", top: "10.70%", width: "13.99%", zIndex: 29 },
  },
];

interface ShelfCertificateGalleryProps {
  lang?: "en" | "id";
  isDark?: boolean;
}

export function ShelfCertificateGallery({
  lang = "id",
  isDark = false,
}: ShelfCertificateGalleryProps) {
  const [certificates, setCertificates] = useState<NonFormalCertEntry[]>(() => {
    const cached = siteSettingsApi.getCached().landing_content.non_formal_certs;
    return cached ?? DEFAULT_NON_FORMAL_CERTS;
  });
  const [galleryState, setGalleryState] = useState<GalleryState>("closed");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isOpenAlbumHovered, setIsOpenAlbumHovered] = useState(false);
  const [touchRevealTarget, setTouchRevealTarget] = useState<string | null>(null);
  const touchPointerTypeRef = useRef<string | null>(null);
  const [modalScrollVisible, setModalScrollVisible] = useState(false);
  const [modalThumbStyle, setModalThumbStyle] = useState({
    topPct: 0,
    heightPct: 20,
  });

  const openVideoRef = useRef<HTMLVideoElement | null>(null);
  const reverseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const capturedFramesRef = useRef<HTMLCanvasElement[]>([]);
  const modalScrollRef = useRef<HTMLDivElement | null>(null);
  const modalHideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const syncCerts = (list?: NonFormalCertEntry[]) => {
      if (!list) return;
      setCertificates(list);
      if (list.length === 0) {
        setSelectedIndex(null);
        setGalleryState("closed");
      }
    };
    siteSettingsApi
      .get()
      .then((s) => syncCerts(s.landing_content.non_formal_certs))
      .catch(() => {});
    const onUpdated = () => {
      syncCerts(siteSettingsApi.getCached().landing_content.non_formal_certs);
    };
    window.addEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
    return () =>
      window.removeEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
  }, []);

  const handleModalScroll = () => {
    const el = modalScrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight <= clientHeight) {
      setModalScrollVisible(false);
      return;
    }
    const maxScroll = Math.max(1, scrollHeight - clientHeight);
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
    const heightPct = Math.max(8, Math.min(45, (clientHeight / scrollHeight) * 100));
    const topPct = ratio * (100 - heightPct);
    setModalThumbStyle({ topPct, heightPct });
    setModalScrollVisible(true);
    if (modalHideTimerRef.current) window.clearTimeout(modalHideTimerRef.current);
    modalHideTimerRef.current = window.setTimeout(() => {
      setModalScrollVisible(false);
    }, 900);
  };

  const selectedCert =
    selectedIndex !== null ? certificates[selectedIndex] ?? null : null;

  // Preload & decode open album and shelf certificate images so state swap has zero flicker
  useEffect(() => {
    const urls = [
      educationDeskAssets.openAlbum,
      ...certificates.map((c) => c.shelfImage),
    ];
    urls.forEach((src) => {
      const img = new Image();
      img.src = src;
      void img.decode?.().catch(() => {});
    });
  }, [certificates]);

  // Opening transition: play WebM & capture frames for smooth reverse closing
  useEffect(() => {
    if (galleryState !== "opening") return;

    capturedFramesRef.current = [];
    const video = openVideoRef.current;
    let rafId = 0;
    let lastCapture = 0;

    const captureLoop = (now: number) => {
      if (
        video &&
        !video.paused &&
        !video.ended &&
        video.videoWidth > 0 &&
        now - lastCapture >= 40 &&
        capturedFramesRef.current.length < 75
      ) {
        lastCapture = now;
        const frame = document.createElement("canvas");
        frame.width = video.videoWidth;
        frame.height = video.videoHeight;
        const ctx = frame.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, frame.width, frame.height);
          capturedFramesRef.current.push(frame);
        }
      }
      if (video && !video.ended) {
        rafId = window.requestAnimationFrame(captureLoop);
      }
    };

    if (video) {
      video.currentTime = 0;
      void video.play().catch(() => {
        setGalleryState("opened_stacked");
      });
      rafId = window.requestAnimationFrame(captureLoop);
    }

    const fallbackTimer = window.setTimeout(() => {
      setGalleryState((prev) => (prev === "opening" ? "opened_stacked" : prev));
    }, 3000);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fallbackTimer);
    };
  }, [galleryState]);

  // Closing transition: play captured frames in reverse onto canvas
  useEffect(() => {
    if (galleryState !== "closing") return;

    const frames = capturedFramesRef.current;
    const canvas = reverseCanvasRef.current;

    if (!frames.length || !canvas) {
      const timer = window.setTimeout(() => setGalleryState("closed"), 420);
      return () => window.clearTimeout(timer);
    }

    let idx = frames.length - 1;
    let rafId = 0;
    let lastTick = 0;

    const first = frames[idx];
    canvas.width = first.width;
    canvas.height = first.height;
    const ctx = canvas.getContext("2d");

    const drawNext = (now: number) => {
      if (now - lastTick >= 40) {
        lastTick = now;
        if (idx >= 0 && ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(frames[idx], 0, 0);
          idx -= 1;
        }
        if (idx < 0) {
          setGalleryState("closed");
          return;
        }
      }
      rafId = window.requestAnimationFrame(drawNext);
    };

    rafId = window.requestAnimationFrame(drawNext);

    const safetyTimer = window.setTimeout(() => {
      setGalleryState((prev) => (prev === "closing" ? "closed" : prev));
    }, 2600);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
    };
  }, [galleryState]);

  // Modal keyboard & body scroll lock
  useEffect(() => {
    if (selectedIndex === null) return;

    const releaseScroll = lockPageScroll();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedIndex(null);
      } else if (e.key === "ArrowLeft") {
        setSelectedIndex((prev) =>
          prev === null
            ? 0
            : (prev - 1 + certificates.length) % certificates.length
        );
      } else if (e.key === "ArrowRight") {
        setSelectedIndex((prev) =>
          prev === null ? 0 : (prev + 1) % certificates.length
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      releaseScroll();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedIndex]);

  if (certificates.length === 0) return null;

  const showOpenAlbum =
    galleryState === "opened_stacked" || galleryState === "spread_on_shelf";
  const showCertificates =
    galleryState === "opened_stacked" || galleryState === "spread_on_shelf";

  const revealOrRun = (target: string, action: () => void) => {
    const isTouchInput =
      touchPointerTypeRef.current === "touch" ||
      touchPointerTypeRef.current === "pen";

    if (isTouchInput && touchRevealTarget !== target) {
      setTouchRevealTarget(target);
      setIsOpenAlbumHovered(true);
      return;
    }

    setTouchRevealTarget(null);
    setIsOpenAlbumHovered(false);
    action();
  };

  return (
    <>
      {/* Desk-space container aligned with the upper wooden shelf */}
      <div className="pointer-events-none absolute inset-0 z-[26]">
        {/* STATE 1: CLOSED ALBUM */}
        <AnimatePresence>
          {galleryState === "closed" && (
            <motion.button
              key="album-closed"
              type="button"
              onPointerDown={(e) => {
                touchPointerTypeRef.current = e.pointerType;
              }}
              onClick={() =>
                revealOrRun("album-closed", () => setGalleryState("opening"))
              }
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              whileHover={{ y: -3, scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              aria-label={
                lang === "id"
                  ? "Buka buku galeri sertifikat"
                  : "Open certificate gallery album"
              }
              className={cn(
                "pointer-events-auto group/album absolute left-[13.96%] top-[6.51%] w-[16.95%] z-[26] cursor-pointer focus:outline-none transition-[filter] duration-200",
                touchRevealTarget === "album-closed"
                  ? "drop-shadow-[0_14px_22px_rgba(96,165,250,0.45)]"
                  : "drop-shadow-[0_10px_16px_rgba(0,0,0,0.38)] hover:drop-shadow-[0_14px_22px_rgba(96,165,250,0.45)]",
              )}
            >
              <Tooltip
                label={
                  lang === "id"
                    ? "Lihat pendidikan non-formal saya"
                    : "View my non-formal education"
                }
                side="bottom"
                offset={8}
                delay={60}
                className="block w-full"
              >
                <div className="relative w-full">
                  <AssetImage
                    src="/assets/creative-ledger/certificates/album-closed.webp"
                    alt="Certificate Gallery Album"
                    className="w-full h-auto block select-none origin-right scale-x-[1.08]"
                    draggable={false}
                  />
                  {touchRevealTarget === "album-closed" && (
                    <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[9px] font-semibold text-slate-900 shadow-lg">
                      {lang === "id" ? "Klik lagi untuk membuka" : "Tap again to open"}
                    </span>
                  )}
                </div>
              </Tooltip>
            </motion.button>
          )}
        </AnimatePresence>

        {/* STATE 2: OPENING VIDEO */}
        <AnimatePresence>
          {galleryState === "opening" && (
            <motion.div
              key="album-opening-video"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="pointer-events-none absolute left-[2.5%] top-[-1%] w-[38.5%] z-[30] drop-shadow-[0_12px_20px_rgba(0,0,0,0.42)]"
            >
              <video
                ref={openVideoRef}
                src="/assets/creative-ledger/certificates/album-open-transition.webm"
                muted
                playsInline
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  if (v.duration > 0 && v.currentTime >= v.duration - 0.14) {
                    setGalleryState((prev) =>
                      prev === "opening" ? "opened_stacked" : prev
                    );
                  }
                }}
                onEnded={() => setGalleryState("opened_stacked")}
                onError={() => setGalleryState("opened_stacked")}
                className="w-full h-auto block"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* STATE 5: CLOSING REVERSE ANIMATION */}
        <AnimatePresence>
          {galleryState === "closing" && (
            <motion.div
              key="album-closing-video"
              initial={{ opacity: 1, scale: 1 }}
              animate={
                capturedFramesRef.current.length > 0
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0, scale: 0.85 }
              }
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="pointer-events-none absolute left-[2.5%] top-[-1%] w-[38.5%] z-[30] drop-shadow-[0_12px_20px_rgba(0,0,0,0.42)]"
            >
              {capturedFramesRef.current.length > 0 ? (
                <canvas
                  ref={reverseCanvasRef}
                  className="w-full h-auto block"
                />
              ) : (
                <AssetImage
                  src={educationDeskAssets.openAlbum}
                  alt="Closing Certificate Album"
                  className="w-full h-auto block select-none"
                  draggable={false}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* STATE 3 & 4: OPEN EMPTY ALBUM */}
        <AnimatePresence>
          {showOpenAlbum && (
            <motion.div
              key="album-open"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0 }}
              className={cn(
                openEducationAlbumPosition,
                "pointer-events-none transition-[filter] duration-200",
                isOpenAlbumHovered
                  ? "drop-shadow-[0_14px_24px_rgba(96,165,250,0.5)] brightness-[1.04]"
                  : "drop-shadow-[0_12px_20px_rgba(0,0,0,0.42)]"
              )}
            >
              <div className="relative w-full">
                <AssetImage
                  src={educationDeskAssets.openAlbum}
                  alt="Open Certificate Gallery Album"
                  className="w-full h-auto block select-none"
                  draggable={false}
                />

                {/* Clickable area on open album:
                    - In opened_stacked: left page closes the album (reverse animation)
                    - In spread_on_shelf: whole empty album returns certificates back inside */}
                {galleryState === "opened_stacked" ? (
                  <Tooltip
                    label={
                      lang === "id"
                        ? "Klik sisi kiri buku untuk menutup"
                        : "Click left page to close album"
                    }
                    side="bottom"
                    offset={6}
                    delay={60}
                    triggerClassName="pointer-events-auto absolute left-[8%] top-[28%] w-[41%] h-[56%]"
                  >
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        touchPointerTypeRef.current = e.pointerType;
                      }}
                      onClick={() =>
                        revealOrRun("album-open-close", () =>
                          setGalleryState("closing"),
                        )
                      }
                      onMouseEnter={() => setIsOpenAlbumHovered(true)}
                      onMouseLeave={() => setIsOpenAlbumHovered(false)}
                      aria-label={
                        lang === "id"
                          ? "Tutup buku galeri sertifikat"
                          : "Close certificate gallery album"
                      }
                      className="relative w-full h-full cursor-pointer focus:outline-none"
                    >
                      {touchRevealTarget === "album-open-close" && (
                        <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[9px] font-semibold text-slate-900 shadow-lg">
                          {lang === "id" ? "Klik lagi untuk menutup" : "Tap again to close"}
                        </span>
                      )}
                    </button>
                  </Tooltip>
                ) : (
                  <Tooltip
                    label={
                      lang === "id"
                        ? "Klik buku untuk kembalikan sertifikat ke dalam"
                        : "Click album to return certificates inside"
                    }
                    side="bottom"
                    offset={6}
                    delay={60}
                    triggerClassName="pointer-events-auto absolute left-[8%] top-[28%] w-[85%] h-[56%]"
                  >
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        touchPointerTypeRef.current = e.pointerType;
                      }}
                      onClick={() =>
                        revealOrRun("album-open-return", () =>
                          setGalleryState("opened_stacked"),
                        )
                      }
                      onMouseEnter={() => setIsOpenAlbumHovered(true)}
                      onMouseLeave={() => setIsOpenAlbumHovered(false)}
                      aria-label={
                        lang === "id"
                          ? "Kembalikan sertifikat ke dalam buku"
                          : "Return certificates into album"
                      }
                      className="relative w-full h-full cursor-pointer focus:outline-none"
                    >
                      {touchRevealTarget === "album-open-return" && (
                        <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[9px] font-semibold text-slate-900 shadow-lg">
                          {lang === "id" ? "Klik lagi untuk mengembalikan" : "Tap again to return"}
                        </span>
                      )}
                    </button>
                  </Tooltip>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* STATE 3 & 4: 3 CERTIFICATES (gliding smoothly between stacked-in-album & spread-on-shelf) */}
        <AnimatePresence>
          {showCertificates &&
            certificates.map((cert, idx) => {
              const isSpread = galleryState === "spread_on_shelf";
              const target = isSpread ? cert.spreadPos : cert.stackedPos;

              return (
                <motion.button
                  key={cert.id}
                  type="button"
                  onClick={() => {
                    revealOrRun(`certificate-${cert.id}`, () => {
                      if (!isSpread) {
                        setGalleryState("spread_on_shelf");
                      } else {
                        setSelectedIndex(idx);
                      }
                    });
                  }}
                  onPointerDown={(e) => {
                    touchPointerTypeRef.current = e.pointerType;
                  }}
                  initial={{
                    left: cert.stackedPos.left,
                    top: cert.stackedPos.top,
                    width: cert.stackedPos.width,
                    opacity: 1,
                    scale: 1,
                  }}
                  animate={{
                    left: target.left,
                    top: target.top,
                    width: target.width,
                    opacity: 1,
                    scale: 1,
                    rotate: isSpread && cert.id === "bnsp-teknisi-akuntansi" ? 0 : 0,
                  }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  whileHover={
                    isSpread
                      ? { y: -8, scale: 1.07 }
                      : { y: -4, scale: 1.04 }
                  }
                  whileTap={{ scale: 0.97 }}
                  transition={{
                    type: "spring",
                    stiffness: 250,
                    damping: 26,
                    delay: isSpread ? idx * 0.05 : 0,
                  }}
                  style={{ zIndex: target.zIndex }}
                  aria-label={cert.title[lang]}
                  className={cn(
                    "pointer-events-auto absolute cursor-pointer focus:outline-none transition-[filter] duration-200",
                    touchRevealTarget === `certificate-${cert.id}`
                      ? "drop-shadow-[0_16px_26px_rgba(96,165,250,0.48)]"
                      : isSpread
                        ? "drop-shadow-[0_10px_18px_rgba(0,0,0,0.4)] hover:drop-shadow-[0_16px_26px_rgba(96,165,250,0.48)]"
                        : "drop-shadow-[0_6px_12px_rgba(0,0,0,0.35)] hover:drop-shadow-[0_10px_18px_rgba(250,204,21,0.45)]",
                  )}
                >
                  <Tooltip
                    label={
                      isSpread
                        ? lang === "id"
                          ? "Klik untuk lihat detail"
                          : "Click to view details"
                        : lang === "id"
                        ? "Klik untuk jejerkan sertifikat di rak"
                        : "Click to spread certificates on shelf"
                    }
                    side="bottom"
                    offset={8}
                    delay={60}
                    className="block w-full"
                  >
                    <div className="relative w-full">
                      <AssetImage
                        src={cert.shelfImage}
                        alt={cert.title[lang]}
                        className="w-full h-auto block select-none"
                        draggable={false}
                      />
                      {touchRevealTarget === `certificate-${cert.id}` && (
                        <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[9px] font-semibold text-slate-900 shadow-lg">
                          {isSpread
                            ? lang === "id" ? "Klik lagi untuk detail" : "Tap again for details"
                            : lang === "id" ? "Klik lagi untuk menjejerkan" : "Tap again to spread"}
                        </span>
                      )}
                    </div>
                  </Tooltip>
                </motion.button>
              );
            })}
        </AnimatePresence>
      </div>

      {/* CERTIFICATE DETAIL MODAL (half-screen right panel + pointing avatar on left) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {selectedCert && selectedIndex !== null && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                data-lenis-prevent
                className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm overscroll-none flex items-stretch justify-end p-0 cursor-pointer"
                onClick={() => setSelectedIndex(null)}
              >
                {/* Avatar pointing toward the right-half modal at bottom-left */}
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 18 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="pointer-events-none select-none hidden md:block fixed bottom-0 -left-8 sm:-left-10 md:-left-12 w-56 md:w-[360px] lg:w-[420px] xl:w-[470px] z-20"
                >
                  <AssetImage
                    src="/assets/creative-ledger/certificates/avatar-pointing.webp"
                    alt={
                      lang === "id"
                        ? "Avatar Menunjuk Sertifikat"
                        : "Avatar Pointing at Certificate"
                    }
                    className="w-full h-auto block drop-shadow-[0_18px_36px_rgba(0,0,0,0.55)]"
                    draggable={false}
                  />
                </motion.div>

                {/* Half-Screen Right-Aligned Modal */}
                <motion.div
                  ref={modalScrollRef}
                  onScroll={handleModalScroll}
                  onWheel={handleModalScroll}
                  initial={{ opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ type: "spring", stiffness: 340, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  className={cn(
                    "relative w-full md:w-[54vw] lg:w-[50vw] max-w-[740px] h-screen max-h-screen overflow-y-auto overscroll-contain p-5 sm:p-7 md:p-8 border-l shadow-2xl select-text cursor-default z-30 no-scrollbar",
                    isDark
                      ? "bg-[#081020]/96 border-white/15 text-white"
                      : "bg-[#f8fafc] border-slate-900/10 text-slate-900"
                  )}
                >
                  {/* Landing-page OverlayScrollbar UI/UX */}
                  <div
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none fixed right-1.5 top-2 bottom-2 w-1.5 z-[9999] transition-opacity duration-300",
                      modalScrollVisible ? "opacity-100" : "opacity-0"
                    )}
                  >
                    <div
                      style={{
                        top: `${modalThumbStyle.topPct.toFixed(2)}%`,
                        height: `${modalThumbStyle.heightPct.toFixed(2)}%`,
                      }}
                      className={cn(
                        "absolute left-0 right-0 rounded-full transition-colors duration-300",
                        isDark ? "bg-white/65" : "bg-slate-900/50"
                      )}
                    />
                  </div>

                  {/* Mobile-only floating navigation controls. */}
                  <div className="pointer-events-none fixed inset-x-3 top-1/2 z-[10000] flex -translate-y-1/2 items-center justify-between lg:hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIndex(
                          (selectedIndex - 1 + certificates.length) % certificates.length,
                        )
                      }
                      aria-label={lang === "id" ? "Sertifikat sebelumnya" : "Previous certificate"}
                      className={cn(
                        "pointer-events-auto inline-flex size-9 items-center justify-center rounded-full border bg-slate-950/75 text-white shadow-xl backdrop-blur-md",
                        isDark ? "border-white/30" : "border-slate-300/80",
                      )}
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIndex((selectedIndex + 1) % certificates.length)
                      }
                      aria-label={lang === "id" ? "Sertifikat berikutnya" : "Next certificate"}
                      className={cn(
                        "pointer-events-auto inline-flex size-9 items-center justify-center rounded-full border bg-slate-950/75 text-white shadow-xl backdrop-blur-md",
                        isDark ? "border-white/30" : "border-slate-300/80",
                      )}
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>

                  <div className="space-y-5">
                    {/* Top Row: Category Eyebrow + Prev / Counter / Next (in place of close button) */}
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-400">
                        <Award className="size-3.5 shrink-0" />
                        {selectedCert.category[lang]}
                      </span>

                      <div className="hidden lg:inline-flex items-center gap-1.5 shrink-0">
                        <Tooltip
                          label={lang === "id" ? "Sebelumnya" : "Previous"}
                          side="bottom"
                          delay={60}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedIndex(
                                (selectedIndex - 1 + certificates.length) %
                                  certificates.length
                              )
                            }
                            aria-label={
                              lang === "id"
                                ? "Sertifikat sebelumnya"
                                : "Previous certificate"
                            }
                            className={cn(
                              "group relative inline-flex items-center justify-center size-8 rounded-full border bg-transparent transition-all duration-300 cursor-pointer",
                              isDark
                                ? "border-white/75 text-white hover:border-transparent hover:shadow-[0_0_20px_rgba(96,165,250,0.55)]"
                                : "border-slate-900/75 text-slate-900 hover:border-transparent hover:shadow-[0_0_20px_rgba(37,99,235,0.45)]"
                            )}
                          >
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -inset-[1px] rounded-full p-[1.5px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 overflow-hidden"
                              style={{
                                WebkitMask:
                                  "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                                WebkitMaskComposite: "xor",
                                maskComposite: "exclude",
                              }}
                            >
                              <span
                                className="absolute inset-[-150%] animate-[spin_2.2s_linear_infinite]"
                                style={{
                                  background: isDark
                                    ? "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #60a5fa 265deg, #ffffff 330deg, transparent 360deg)"
                                    : "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #38bdf8 265deg, #2563eb 330deg, transparent 360deg)",
                                }}
                              />
                            </span>
                            <ChevronLeft className="relative z-10 size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
                          </button>
                        </Tooltip>

                        <span
                          className={cn(
                            "text-[11px] font-semibold tabular-nums px-1.5",
                            isDark ? "text-slate-400" : "text-slate-500"
                          )}
                        >
                          {selectedIndex + 1} / {certificates.length}
                        </span>

                        <Tooltip
                          label={lang === "id" ? "Berikutnya" : "Next"}
                          side="bottom"
                          delay={60}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedIndex(
                                (selectedIndex + 1) % certificates.length
                              )
                            }
                            aria-label={
                              lang === "id"
                                ? "Sertifikat berikutnya"
                                : "Next certificate"
                            }
                            className={cn(
                              "group relative inline-flex items-center justify-center size-8 rounded-full border bg-transparent transition-all duration-300 cursor-pointer",
                              isDark
                                ? "border-white/75 text-white hover:border-transparent hover:shadow-[0_0_20px_rgba(96,165,250,0.55)]"
                                : "border-slate-900/75 text-slate-900 hover:border-transparent hover:shadow-[0_0_20px_rgba(37,99,235,0.45)]"
                            )}
                          >
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -inset-[1px] rounded-full p-[1.5px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 overflow-hidden"
                              style={{
                                WebkitMask:
                                  "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                                WebkitMaskComposite: "xor",
                                maskComposite: "exclude",
                              }}
                            >
                              <span
                                className="absolute inset-[-150%] animate-[spin_2.2s_linear_infinite]"
                                style={{
                                  background: isDark
                                    ? "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #60a5fa 265deg, #ffffff 330deg, transparent 360deg)"
                                    : "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #38bdf8 265deg, #2563eb 330deg, transparent 360deg)",
                                }}
                              />
                            </span>
                            <ChevronRight className="relative z-10 size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                          </button>
                        </Tooltip>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedIndex(null)}
                        aria-label={lang === "id" ? "Tutup detail sertifikat" : "Close certificate details"}
                        className={cn(
                          "inline-flex size-8 items-center justify-center rounded-full border transition-colors lg:hidden",
                          isDark
                            ? "border-white/30 bg-white/10 text-white hover:bg-white/20"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
                        )}
                      >
                        <X className="size-4" />
                      </button>
                    </div>

                    {/* Title & Metadata Grid (matching Formal Education header structure) */}
                    <div
                      className={cn(
                        "pb-5 border-b space-y-3",
                        isDark ? "border-white/10" : "border-slate-200"
                      )}
                    >
                      <div>
                        <p className="text-xs font-semibold text-blue-400 mb-1">
                          {selectedCert.issuer}
                        </p>
                        <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
                          {selectedCert.title[lang]}
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 text-xs">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-medium min-w-0",
                            isDark ? "text-slate-300" : "text-slate-600"
                          )}
                        >
                          <LayoutGrid className="size-3.5 text-rose-400 shrink-0" />
                          <span className="truncate">
                            {selectedCert.field[lang]}
                          </span>
                        </span>

                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-medium min-w-0",
                            isDark ? "text-emerald-400" : "text-emerald-700"
                          )}
                        >
                          <FileCheck2 className="size-3.5 shrink-0" />
                          <span className="font-mono truncate">
                            {selectedCert.credentialNo}
                          </span>
                        </span>

                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-medium",
                            isDark ? "text-slate-300" : "text-slate-600"
                          )}
                        >
                          <Calendar className="size-3.5 text-amber-400 shrink-0" />
                          <span>{selectedCert.date}</span>
                        </span>

                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-medium",
                            isDark ? "text-slate-300" : "text-slate-600"
                          )}
                        >
                          <MapPin className="size-3.5 text-blue-400 shrink-0" />
                          <span>{selectedCert.location}</span>
                        </span>
                      </div>
                    </div>

                    {/* Certificate Image Preview */}
                    <div
                      className={cn(
                        "rounded-xl overflow-hidden border p-2.5 sm:p-3 flex items-center justify-center",
                        isDark
                          ? "bg-black/35 border-white/10"
                          : "bg-white border-slate-200"
                      )}
                    >
                      <AssetImage
                        src={selectedCert.fullImage}
                        alt={selectedCert.title[lang]}
                        className="w-full max-h-[34vh] object-contain rounded-md select-none"
                        draggable={false}
                      />
                    </div>

                    {/* Ringkasan & Pencapaian (matching Formal Education bullet list) */}
                    <div className="space-y-2.5">
                      <h4
                        className={cn(
                          "text-xs font-bold uppercase tracking-wider",
                          isDark ? "text-slate-400" : "text-slate-500"
                        )}
                      >
                        {lang === "id"
                          ? "Ringkasan & Pencapaian"
                          : "Highlights & Achievements"}
                      </h4>
                      <ul className="space-y-2.5">
                        {selectedCert.details[lang].map((point, i) => (
                          <li
                            key={i}
                            className={cn(
                              "flex items-start gap-2.5 text-xs sm:text-[13px] leading-relaxed",
                              isDark ? "text-slate-200" : "text-slate-700"
                            )}
                          >
                            <CheckCircle2 className="size-4 text-blue-400 shrink-0 mt-0.5" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Materi & Kompetensi Utama (matching Formal Education tag chips) */}
                    <div
                      className={cn(
                        "space-y-2.5 pt-4 border-t",
                        isDark ? "border-white/10" : "border-slate-200"
                      )}
                    >
                      <h4
                        className={cn(
                          "text-xs font-bold uppercase tracking-wider",
                          isDark ? "text-slate-400" : "text-slate-500"
                        )}
                      >
                        {lang === "id"
                          ? "Materi & Kompetensi Utama"
                          : "Key Topics & Competencies"}
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedCert.competencies[lang].map((item) => (
                          <span
                            key={item}
                            className={cn(
                              "px-2.5 py-1 rounded-md border text-[11px] font-medium",
                              isDark
                                ? "bg-white/[0.04] border-white/10 text-slate-200"
                                : "bg-slate-900/5 border-slate-300/90 text-slate-800"
                            )}
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
