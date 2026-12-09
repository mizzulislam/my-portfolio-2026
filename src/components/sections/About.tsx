import React from "react";
import { motion } from "motion/react";
import { User } from "lucide-react";
import { SectionHeader, AnimatedCounter } from "../ui";
import { SectionProps } from "@/src/types";
import { HobbyMap } from "../ui/creative-ledger/HobbyMap";
import { GuitarStringDivider } from "../ui/creative-ledger/GuitarStringDivider";

interface AboutProps extends SectionProps {
  mode?: "analyst" | "creator";
}

export function About({ isDark, t, mode = "analyst" }: AboutProps) {
  return (
    <section
      id="about"
      className="py-20 transition-colors overflow-hidden bg-card/40 border-b border-border/60"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
        <SectionHeader
          title={t.aboutHeader}
          subTitle={t.aboutSub}
          icon={User}
          isDark={isDark}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="max-w-4xl mx-auto flex flex-col items-center gap-8 text-center"
        >
          <p className="text-sm sm:text-base md:text-lg leading-relaxed text-pretty text-muted-foreground">
            {t.aboutText}
          </p>

          <div className="grid grid-cols-2 gap-4 w-full max-w-xl text-left">
            <div className="p-5 border border-border/80 rounded-2xl bg-card shadow-2xs transition-all hover:border-primary/40">
              <h4 className="text-primary font-bold text-2xl lg:text-3xl tabular-nums">
                <AnimatedCounter to={200} />+
              </h4>
              <p className="text-xs font-medium text-muted-foreground mt-1">
                {t.stat1}
              </p>
            </div>
            <div className="p-5 border border-border/80 rounded-2xl bg-card shadow-2xs transition-all hover:border-primary/40">
              <h4 className="text-primary font-bold text-2xl lg:text-3xl tabular-nums">
                <AnimatedCounter to={40} />+
              </h4>
              <p className="text-xs font-medium text-muted-foreground mt-1">
                {t.stat2}
              </p>
            </div>
          </div>
        </motion.div>

        {mode === "creator" && (
          <>
            <GuitarStringDivider className="mt-10" />
            <HobbyMap />
          </>
        )}
      </div>
    </section>
  );
}
