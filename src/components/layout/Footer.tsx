import React from "react";
import { ArrowUp } from "lucide-react";
import { AssetImage } from "../ui/creative-ledger/AssetImage";

interface FooterProps {
  isDark: boolean;
}

export function Footer({ isDark }: FooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative pt-16 pb-10 px-4 sm:px-6 overflow-hidden border-t border-border/60 bg-background">
      {/* Editorial Coastal / Hillside Backdrop */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 sm:h-52 opacity-40 dark:opacity-20 overflow-hidden">
        <AssetImage
          defer
          src="/assets/creative-ledger/contact/footer-landscape.webp"
          alt=""
          loading="lazy"
          className="w-full h-full object-cover object-bottom"
          fallback={
            <svg
              viewBox="0 0 1440 220"
              preserveAspectRatio="none"
              className="w-full h-full"
              aria-hidden="true"
            >
              <path
                d="M0,120 C360,40 720,180 1080,100 C1260,60 1380,110 1440,130 L1440,220 L0,220 Z"
                className="fill-sage-soft"
              />
              <path
                d="M0,160 C320,110 680,210 1040,150 C1240,120 1360,160 1440,175 L1440,220 L0,220 Z"
                className="fill-primary/15"
              />
            </svg>
          }
        />
      </div>

      {/* Floating Pill Footer Bar */}
      <div className="relative z-10 max-w-4xl mx-auto">
        <div
          className={`rounded-full border px-5 sm:px-8 py-3.5 shadow-lg backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3 ${
            isDark
              ? "bg-card/90 border-border text-foreground"
              : "bg-card/95 border-border text-foreground"
          }`}
        >
          <p className="text-xs sm:text-sm font-medium text-muted-foreground tabular-nums text-center sm:text-left">
            © 2026 Muhammad Izzul Islam - Creative Ledger Portfolio
          </p>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <a
              href="#about"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              About
            </a>
            <a
              href="#my-projects"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              Projects
            </a>
            <a
              href="#contact"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              Contact
            </a>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Kembali ke atas"
              className="size-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs hover:bg-primary/90 active:scale-[0.96] transition-all cursor-pointer"
            >
              <ArrowUp className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
