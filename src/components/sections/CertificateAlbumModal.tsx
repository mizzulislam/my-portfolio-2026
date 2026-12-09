import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  X,
} from "lucide-react";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";
import { cn } from "../../lib/utils";

interface CertificateAlbumModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: "en" | "id";
}

interface AlbumCertificate {
  id: string;
  title: { id: string; en: string };
  issuer: string;
  date: string;
  credentialNo: string;
  image: string;
  stackClass: string;
}

const ALBUM_CERTIFICATES: AlbumCertificate[] = [
  {
    id: "bnsp-teknisi-akuntansi",
    title: {
      id: "Sertifikat Kompetensi Teknisi Akuntansi",
      en: "Certificate of Competence — Accounting Technician",
    },
    issuer: "Badan Nasional Sertifikasi Profesi (BNSP)",
    date: "Jul 2026",
    credentialNo: "0000.N69.0.3.1950.00110.2.0725",
    image: "/assets/creative-ledger/certificates/cert-bnsp.webp",
    stackClass: "left-[8%] -top-[28%] w-[84%] z-10",
  },
  {
    id: "psc-brevet-ab",
    title: {
      id: "Pelatihan Perpajakan Brevet A & B Terapan",
      en: "Applied Tax Training Brevet A & B",
    },
    issuer: "Piranha Smart Center",
    date: "Sep 2023",
    credentialNo: "001/PSC/EBVT-UINSUKA-II/IX/2023",
    image: "/assets/creative-ledger/certificates/cert-psc.webp",
    stackClass: "left-[1%] top-[6%] w-[98%] z-20",
  },
  {
    id: "google-ai-coursera",
    title: {
      id: "Google AI Professional Certificate",
      en: "Google AI Professional Certificate",
    },
    issuer: "Google & Coursera",
    date: "Sep 2026",
    credentialNo: "UV4GDQA89R3L",
    image: "/assets/creative-ledger/certificates/cert-google-ai.webp",
    stackClass: "left-[1%] top-[28%] w-[98%] z-30",
  },
];

export function CertificateAlbumModal({
  isOpen,
  onClose,
  lang = "id",
}: CertificateAlbumModalProps) {
  const [phase, setPhase] = useState<"opening" | "open">("opening");
  const [activeIndex, setActiveIndex] = useState(1);
  const [zoomedCert, setZoomedCert] = useState<AlbumCertificate | null>(null);

  const selected = ALBUM_CERTIFICATES[activeIndex] ?? ALBUM_CERTIFICATES[0];

  useEffect(() => {
    if (!isOpen) {
      setPhase("opening");
      setZoomedCert(null);
      return;
    }

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    // Fallback in case the transition video ends early or fails to trigger onEnded
    const fallbackTimer = window.setTimeout(() => {
      setPhase("open");
    }, 2800);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (zoomedCert) {
          setZoomedCert(null);
        } else {
          onClose();
        }
      } else if (phase === "open" && !zoomedCert) {
        if (e.key === "ArrowLeft") {
          setActiveIndex((prev) =>
            prev === 0 ? ALBUM_CERTIFICATES.length - 1 : prev - 1,
          );
        } else if (e.key === "ArrowRight") {
          setActiveIndex((prev) =>
            prev === ALBUM_CERTIFICATES.length - 1 ? 0 : prev + 1,
          );
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(fallbackTimer);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, phase, zoomedCert]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm overscroll-none flex flex-col items-center justify-center p-4 sm:p-8 cursor-pointer"
        >
          {/* Main Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl cursor-default select-none"
          >
            {phase === "opening" ? (
              <div className="relative w-full aspect-[1000/420] flex items-center justify-center">
                <video
                  src="/assets/creative-ledger/certificates/album-open-transition.webm"
                  autoPlay
                  muted
                  playsInline
                  onEnded={() => setPhase("open")}
                  onError={() => setPhase("open")}
                  className="w-full h-full object-contain drop-shadow-[0_28px_50px_rgba(0,0,0,0.65)]"
                />
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0.4, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="relative w-full pt-[6%]"
              >
                <div className="relative w-full aspect-[1000/349]">
                  {/* Empty Open Certificate Album */}
                  <AssetImage
                    src="/assets/creative-ledger/certificates/album-open.webp"
                    alt={
                      lang === "id"
                        ? "Buku Galeri Sertifikat Terbuka"
                        : "Open Certificate Gallery Album"
                    }
                    className="w-full h-full object-contain drop-shadow-[0_32px_56px_rgba(0,0,0,0.7)] pointer-events-none"
                  />

                  {/* Left Page: Active Certificate Preview + Controls */}
                  <div className="absolute left-[4.8%] right-[53.8%] top-[10%] bottom-[11.5%] flex flex-col justify-between p-2 sm:p-3.5">
                    <button
                      type="button"
                      onClick={() => setZoomedCert(selected)}
                      className="group relative flex-1 min-h-0 w-full flex items-center justify-center rounded-lg overflow-hidden cursor-zoom-in focus:outline-none"
                    >
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={selected.id}
                          src={selected.image}
                          alt={selected.title[lang]}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={{ duration: 0.18 }}
                          className="max-w-full max-h-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.28)] transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      </AnimatePresence>
                      <span className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/80 text-white text-[9px] sm:text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                        <ZoomIn className="size-3" />
                        {lang === "id" ? "Perbesar" : "Zoom"}
                      </span>
                    </button>

                    {/* Compact Certificate Info & Prev/Next Bar */}
                    <div className="mt-1.5 pt-1.5 border-t border-amber-900/20 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs font-extrabold text-slate-900 truncate leading-tight">
                          {selected.title[lang]}
                        </p>
                        <div className="flex items-center gap-2 text-[9px] sm:text-[10px] font-medium text-slate-700 truncate">
                          <span className="inline-flex items-center gap-1 truncate">
                            <Award className="size-2.5 text-amber-700 shrink-0" />
                            {selected.issuer}
                          </span>
                          <span className="inline-flex items-center gap-0.5 shrink-0 text-slate-600">
                            <Calendar className="size-2.5 shrink-0" />
                            {selected.date}
                          </span>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveIndex((prev) =>
                              prev === 0
                                ? ALBUM_CERTIFICATES.length - 1
                                : prev - 1,
                            )
                          }
                          aria-label={
                            lang === "id"
                              ? "Sertifikat sebelumnya"
                              : "Previous certificate"
                          }
                          className="size-6 sm:size-7 rounded-full bg-slate-900/10 hover:bg-slate-900 text-slate-800 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="size-3.5" />
                        </button>
                        <span className="text-[10px] font-bold tabular-nums text-slate-800 px-0.5">
                          {activeIndex + 1}/{ALBUM_CERTIFICATES.length}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveIndex((prev) =>
                              prev === ALBUM_CERTIFICATES.length - 1
                                ? 0
                                : prev + 1,
                            )
                          }
                          aria-label={
                            lang === "id"
                              ? "Sertifikat berikutnya"
                              : "Next certificate"
                          }
                          className="size-6 sm:size-7 rounded-full bg-slate-900/10 hover:bg-slate-900 text-slate-800 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right Pocket: 3 Stacked Interactive Certificates */}
                  <div className="absolute left-[50.5%] right-[6.2%] top-[9%] bottom-[13%]">
                    {ALBUM_CERTIFICATES.map((cert, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <Tooltip
                          key={cert.id}
                          label={cert.title[lang]}
                          side="top"
                          delay={60}
                        >
                          <motion.button
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            whileHover={{ y: -8, scale: 1.02 }}
                            transition={{
                              type: "spring",
                              stiffness: 450,
                              damping: 26,
                            }}
                            className={cn(
                              "absolute cursor-pointer focus:outline-none rounded-sm transition-[filter] duration-200",
                              cert.stackClass,
                              isActive
                                ? "ring-2 ring-blue-500/80 drop-shadow-[0_10px_18px_rgba(37,99,235,0.4)]"
                                : "hover:drop-shadow-[0_10px_16px_rgba(0,0,0,0.35)]",
                            )}
                          >
                            <AssetImage
                              src={cert.image}
                              alt={cert.title[lang]}
                              className="w-full h-auto block"
                            />
                          </motion.button>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Subtle bottom hint */}
          <p className="mt-4 text-xs text-white/60 pointer-events-none">
            {lang === "id"
              ? "Pilih sertifikat di sisi kanan untuk melihat preview, atau klik area gelap untuk menutup."
              : "Select a certificate on the right to preview, or click outside to close."}
          </p>

          {/* Full-Screen Certificate Zoom Lightbox */}
          <AnimatePresence>
            {zoomedCert && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomedCert(null);
                }}
                className="fixed inset-0 z-[10000] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-10 cursor-zoom-out"
              >
                <button
                  type="button"
                  onClick={() => setZoomedCert(null)}
                  aria-label="Close zoom"
                  className="absolute top-5 right-5 size-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="size-5" />
                </button>
                <motion.img
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.94, opacity: 0 }}
                  src={zoomedCert.image}
                  alt={zoomedCert.title[lang]}
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-full max-h-[88vh] object-contain rounded-lg shadow-2xl cursor-default"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
