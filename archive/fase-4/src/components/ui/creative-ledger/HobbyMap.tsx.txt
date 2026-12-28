import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Camera,
  Music,
  PenTool,
  Film,
  Compass,
  Disc3,
  MapPin,
} from "lucide-react";
import { AssetImage } from "./AssetImage";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../card";
import { Badge } from "../badge";
import { MOTION_SPRINGS } from "@/src/lib/motion-tokens";
import { cn } from "@/src/lib/utils";

interface HobbySpot {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  icon: React.ElementType;
  pinAsset: string;
  coords: { x: string; y: string };
  tone: "info" | "warning" | "success" | "secondary";
}

const HOBBY_SPOTS: HobbySpot[] = [
  {
    id: "camera",
    label: "Fotografi & Video",
    title: "Visual Storytelling & Frame",
    subtitle: "Street, Travel & Cinematic Reels",
    description:
      "Menangkap cahaya, ekspresi, dan ritme cerita melalui lensa kamera serta penyuntingan video berstruktur naratif.",
    tags: ["Photography", "Videography", "Color Grading"],
    icon: Camera,
    pinAsset: "/assets/creative-ledger/map/pins/pin-camera.webp",
    coords: { x: "25%", y: "40%" },
    tone: "info",
  },
  {
    id: "guitar",
    label: "Gitar, Lirik & Puisi",
    title: "Acoustic Notes & Verse",
    subtitle: "Songwriting - Guitar - Poetry",
    description:
      "Menulis lirik lagu dan puisi di sela waktu luang, lalu merangkainya dengan progresi akor gitar akustik yang intim.",
    tags: ["Acoustic Guitar", "Songwriting", "Poetry"],
    icon: Music,
    pinAsset: "/assets/creative-ledger/map/pins/pin-guitar.webp",
    coords: { x: "48.2%", y: "79%" },
    tone: "warning",
  },
  {
    id: "sketch",
    label: "Menggambar & Desain",
    title: "Sketchbook & Graphic Design",
    subtitle: "Editorial Layout - Illustration",
    description:
      "Menuangkan ide visual lewat sketsa tangan dan desain grafis modern yang memadukan keteraturan grid dengan sentuhan personal.",
    tags: ["Graphic Design", "Sketching", "UI Craft"],
    icon: PenTool,
    pinAsset: "/assets/creative-ledger/map/pins/pin-sketch.webp",
    coords: { x: "55.3%", y: "34%" },
    tone: "success",
  },
  {
    id: "cinema",
    label: "Sinema & Film",
    title: "Cinema & Narrative Craft",
    subtitle: "Film Appreciation - Visual Pacing",
    description:
      "Menikmati film lintas genre sebagai referensi sinematografi, komposisi visual, penulisan dialog, dan tata suara.",
    tags: ["Cinema", "Storytelling", "Soundtrack"],
    icon: Film,
    pinAsset: "/assets/creative-ledger/map/pins/pin-cinema.webp",
    coords: { x: "74.8%", y: "76%" },
    tone: "secondary",
  },
  {
    id: "travel",
    label: "Traveling",
    title: "Field Notes & Exploration",
    subtitle: "Yogyakarta - Nusantara",
    description:
      "Menjelajahi tempat baru untuk menyegarkan perspektif, mengumpulkan dokumentasi foto, dan menulis catatan perjalanan.",
    tags: ["Traveling", "Landscape", "Journal"],
    icon: Compass,
    pinAsset: "/assets/creative-ledger/map/pins/pin-travel.webp",
    coords: { x: "81%", y: "33.5%" },
    tone: "info",
  },
];

export function HobbyMap() {
  const [activeId, setActiveId] = useState<string>("camera");
  const activeSpot =
    HOBBY_SPOTS.find((s) => s.id === activeId) ?? HOBBY_SPOTS[0];

  return (
    <Card className="overflow-hidden border-border/80 bg-card shadow-sm mt-12 text-left">
      <CardHeader className="border-b border-border/70 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <MapPin className="size-4 text-primary shrink-0" />
            <CardTitle className="text-base sm:text-lg">
              Peta Eksplorasi & Sisi Kreatif
            </CardTitle>
          </div>
          <CardDescription>
            Klik pin di peta untuk menjelajahi 9 hobi kreatif di luar dunia Finance, Accounting & Tax.
          </CardDescription>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {HOBBY_SPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => setActiveId(spot.id)}
              className={cn(
                "px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all cursor-pointer border",
                activeId === spot.id
                  ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                  : "bg-muted/40 text-muted-foreground border-border/70 hover:text-foreground",
              )}
            >
              {spot.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Interactive Illustrated Map Canvas */}
        <div className="lg:col-span-7 relative min-h-[260px] sm:min-h-[320px] bg-sage-soft/50 overflow-hidden border-b lg:border-b-0 lg:border-r border-border/70">
          <AssetImage
            defer
            src="/assets/creative-ledger/map/base-map.webp"
            alt="Peta Eksplorasi Kreatif"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
            fallback={
              <svg
                viewBox="0 0 800 450"
                className="w-full h-full object-cover opacity-80"
                aria-hidden="true"
              >
                <rect width="800" height="450" className="fill-sage-soft" />
                <path
                  d="M0,180 Q220,120 400,220 T800,190"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="26"
                  className="text-sky-500/25"
                />
                <path
                  d="M120,380 C240,260 360,300 490,170 C590,70 700,180 740,290"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray="8 8"
                  className="text-primary/40"
                />
              </svg>
            }
          />

          {/* Interactive Hobby Pins */}
          {HOBBY_SPOTS.map((spot) => {
            const isActive = spot.id === activeId;
            return (
              <motion.button
                key={spot.id}
                type="button"
                onClick={() => setActiveId(spot.id)}
                style={{ left: spot.coords.x, top: spot.coords.y }}
                whileHover={{ scale: 1.12, y: -3 }}
                whileTap={{ scale: 0.94 }}
                animate={{ scale: isActive ? 1.15 : 1 }}
                transition={MOTION_SPRINGS.snappy}
                aria-label={spot.label}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 size-11 rounded-2xl border-2 flex items-center justify-center shadow-lg cursor-pointer transition-colors",
                  isActive
                    ? "bg-primary border-white text-primary-foreground z-20 ring-4 ring-primary/25"
                    : "bg-card border-border text-foreground hover:border-primary/60 z-10",
                )}
              >
                <AssetImage
                  defer
                  src={spot.pinAsset}
                  alt={spot.label}
                  className="size-7 object-contain"
                  fallback={<spot.icon className="size-4" />}
                />
              </motion.button>
            );
          })}
        </div>

        {/* Active Hobby Spotlight Detail */}
        <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-4 bg-card">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSpot.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant={activeSpot.tone}>{activeSpot.label}</Badge>
                <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                  {String(HOBBY_SPOTS.findIndex((s) => s.id === activeSpot.id) + 1).padStart(2, "0")}{" "}
                  / {String(HOBBY_SPOTS.length).padStart(2, "0")}
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold tracking-tight text-foreground">
                  {activeSpot.title}
                </h3>
                <p className="text-xs font-medium text-primary mt-0.5">
                  {activeSpot.subtitle}
                </p>
              </div>

              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {activeSpot.description}
              </p>

              {activeSpot.id === "guitar" && (
                <div className="mt-1 rounded-2xl border border-border/80 bg-muted/30 p-3 flex items-center gap-3">
                  <div className="size-12 rounded-xl overflow-hidden border border-border shrink-0 bg-card flex items-center justify-center">
                    <AssetImage
                      defer
                      src="/assets/creative-ledger/map/vinyl-cover.webp"
                      alt="Cover Lirik & Puisi"
                      loading="lazy"
                      className="w-full h-full object-cover"
                      fallback={<Disc3 className="size-6 text-primary animate-spin" />}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      Catatan Lirik & Akor Akustik
                    </p>
                    <p className="text-[11px] text-muted-foreground italic truncate">
                      "Menulis bait di sela angka dan senja..."
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeSpot.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-lg bg-muted/50 border border-border/70 text-[11px] font-medium text-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </CardContent>
    </Card>
  );
}
