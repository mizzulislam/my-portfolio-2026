import React from "react";
import {
  motion,
  useTime,
  useTransform,
  useReducedMotion,
} from "motion/react";
import { InteractiveGrid } from "../ui";
import { AIRobot } from "../Visuals";
import { SectionProps } from "../../types";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { cn } from "../../lib/utils";

interface IdentityShowcaseProps extends SectionProps {
  lang?: "en" | "id";
  mode?: "analyst" | "creator";
}

interface OrbitPropItem {
  id: string;
  src: string;
  alt: string;
  angleDeg: number;
  group: "analyst" | "creator";
  fallback: string;
}

function OrbitingProp({
  prop,
  mode,
}: {
  prop: OrbitPropItem;
  mode: "analyst" | "creator";
}) {
  const time = useTime();
  const shouldReduceMotion = useReducedMotion();
  const durationMs = 18000;

  const getRad = (ms: number) => {
    const t = shouldReduceMotion ? 0 : ms;
    const deg = prop.angleDeg + (t / durationMs) * 360;
    return (deg * Math.PI) / 180;
  };

  const left = useTransform(time, (ms) => {
    const rad = getRad(ms);
    return `${(50 + Math.cos(rad) * 38).toFixed(2)}%`;
  });

  const top = useTransform(time, (ms) => {
    const rad = getRad(ms);
    return `${(48 + Math.sin(rad) * 16).toFixed(2)}%`;
  });

  const scale = useTransform(time, (ms) => {
    const rad = getRad(ms);
    return Number((0.92 + Math.sin(rad) * 0.16).toFixed(3));
  });

  const opacity = useTransform(time, (ms) => {
    const rad = getRad(ms);
    return Number((0.86 + Math.sin(rad) * 0.14).toFixed(3));
  });

  const zIndex = useTransform(time, (ms) => {
    const rad = getRad(ms);
    return Math.sin(rad) >= 0 ? 30 : 10;
  });

  const isHighlighted = prop.group === mode;

  return (
    <motion.div
      style={{ left, top, scale, opacity, zIndex }}
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
    >
      <div
        className={cn(
          "size-11 sm:size-12 rounded-2xl bg-white border p-1.5 sm:p-2 shadow-md flex items-center justify-center transition-all duration-300",
          isHighlighted
            ? "border-primary/70 ring-2 ring-primary/30 shadow-lg"
            : "border-slate-200/90",
        )}
      >
        <AssetImage
          src={prop.src}
          alt={prop.alt}
          className="w-full h-full object-contain"
          fallback={
            <span className="text-[10px] font-bold text-primary">
              {prop.fallback}
            </span>
          }
        />
      </div>
    </motion.div>
  );
}

export function IdentityShowcase({
  isDark,
  mode = "analyst",
}: IdentityShowcaseProps) {
  return (
    <section
      id="identity"
      className="pt-16 sm:pt-20 pb-16 sm:pb-20 px-4 sm:px-8 md:px-14 min-h-[88vh] flex flex-col justify-center overflow-hidden relative z-20 bg-background"
    >
      <InteractiveGrid isDark={isDark} />

      <div className="max-w-5xl mx-auto w-full my-auto py-8 relative z-10 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="relative w-full max-w-md lg:max-w-lg aspect-[4/5] max-h-[540px] flex items-end justify-center"
        >
          {/* 3D Front-and-Back Orbiting White-Box Props around the avatar */}
          {(
            [
              {
                id: "camera",
                src: "/assets/creative-ledger/hero/props/camera.webp",
                alt: "Camera",
                angleDeg: 0,
                group: "creator",
                fallback: "CAM",
              },
              {
                id: "fountain-pen",
                src: "/assets/creative-ledger/hero/props/fountain-pen.webp",
                alt: "Fountain Pen",
                angleDeg: 60,
                group: "analyst",
                fallback: "PEN",
              },
              {
                id: "ledger-calc",
                src: "/assets/creative-ledger/hero/props/ledger-calc.webp",
                alt: "Ledger Calculator",
                angleDeg: 120,
                group: "analyst",
                fallback: "FAT",
              },
              {
                id: "compass",
                src: "/assets/creative-ledger/hero/props/compass.webp",
                alt: "Compass",
                angleDeg: 180,
                group: "creator",
                fallback: "TRV",
              },
              {
                id: "film-clap",
                src: "/assets/creative-ledger/hero/props/film-clap.webp",
                alt: "Film Clapperboard",
                angleDeg: 240,
                group: "creator",
                fallback: "FILM",
              },
              {
                id: "guitar-pick",
                src: "/assets/creative-ledger/hero/props/guitar-pick.webp",
                alt: "Guitar Pick",
                angleDeg: 300,
                group: "creator",
                fallback: "MUS",
              },
            ] as OrbitPropItem[]
          ).map((prop) => (
            <OrbitingProp key={prop.id} prop={prop} mode={mode} />
          ))}

          {/* Anchored Character Cutout */}
          <div className="relative z-20 w-[88%] h-[92%] flex items-end justify-center origin-bottom">
            <AssetImage
              src="/assets/creative-ledger/hero/avatar-cutout.webp"
              alt="Muhammad Izzul Islam"
              className="w-full h-full object-contain object-bottom drop-shadow-sm"
              fallback={
                <div className="w-full h-full flex items-center justify-center">
                  <AIRobot isDark={isDark} />
                </div>
              }
            />
          </div>
        </motion.div>
      </div>

    </section>
  );
}
