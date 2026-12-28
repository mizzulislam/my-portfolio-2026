import { listenToSectionPointer } from "../../lib/sectionPointer";
import { useState, useEffect, type RefObject } from "react";
import { motion, AnimatePresence, useMotionValue } from "motion/react";
import { Cpu, User, Layers, Terminal, Rocket, Scale, Sparkles } from "lucide-react";
import { SectionHeader, UFOScanner, SkillLogoBox, TechnicalCarousel } from "../ui";
import type { Translation } from "../../types";
import type { PortfolioSkills } from "../../hooks/usePortfolioSkills";
import { Badge } from "../ui/badge";
import { GuitarStringDivider } from "../ui/creative-ledger/GuitarStringDivider";
import { cn } from "../../lib/utils";
import { Tooltip } from "../ui/Tooltip";

interface SkillsProps {
  isDark: boolean;
  t: Translation;
  data: PortfolioSkills;
  sectionRef: RefObject<HTMLElement | null>;
  near: boolean;
}

export function Skills({ isDark, t, data, sectionRef: skillsSectionRef, near }: SkillsProps) {
  const { softSkills, hardSkills, techTools, loading } = data;
  const [isTechnicalScannerActive, setIsTechnicalScannerActive] = useState(false);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  useEffect(() => {
    const area = skillsSectionRef.current;
    if (!area || !isTechnicalScannerActive) return;
    return listenToSectionPointer(area, (clientX, clientY) => {
      const bounds = area.getBoundingClientRect();
      mouseX.set(clientX - bounds.left);
      mouseY.set(clientY - bounds.top);
    });
  }, [isTechnicalScannerActive, mouseX, mouseY, skillsSectionRef]);

  return (
    <section
      id="skills-backup"
      tabIndex={-1}
      ref={skillsSectionRef}
      aria-busy={loading}
      className={cn(
        "py-16 sm:py-24 transition-colors relative overflow-hidden bg-background",
        // Reserve the stacked, two-column or three-column card area until the CMS responds.
        loading && "min-h-[132rem] min-[420px]:min-h-[123rem] sm:min-h-[121rem] md:min-h-[99rem] lg:min-h-[71.7rem]",
      )}
    >
      <AnimatePresence>
        {isTechnicalScannerActive && (
          <UFOScanner
            key="ufo-scanner"
            isDark={isDark}
            mouseX={mouseX}
            mouseY={mouseY}
          />
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto px-6 text-center">
        <SectionHeader
          title={t.skillsHeader}
          subTitle={t.skillsSub}
          icon={Cpu}
          isDark={isDark}
        />

        {/* Balance Sheet Summary Dock: Debit (Analytical & FAT) vs Credit (Creative & Visual) */}
        <div className="mb-10 rounded-3xl border border-border/80 bg-card/90 backdrop-blur-sm p-4 sm:p-5 shadow-sm text-left">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-border/60">
            <div className="flex items-center gap-2.5">
              <span className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Scale className="size-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Balance Sheet Dock
                </p>
                <p className="text-xs sm:text-sm font-bold text-foreground">
                  Analytical Precision & Creative Craft
                </p>
              </div>
            </div>
            <Badge variant="success" className="self-start md:self-auto tabular-nums">
              LEDGER BALANCED
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3">
            <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  DEBIT // Analytical & FAT
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Accounting, Tax Compliance, Audit & Financial Tools
                </p>
              </div>
              <span className="text-lg font-extrabold text-foreground tabular-nums shrink-0">
                {String(hardSkills.length + techTools.length).padStart(2, "0")}
              </span>
            </div>

            <div className="rounded-2xl border border-border/70 bg-sage-soft/50 px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-sage flex items-center gap-1">
                  <Sparkles className="size-3" />
                  <span>CREDIT // Creative & Polymath</span>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Visual Storytelling, Leadership & Interdisciplinary Soft Skills
                </p>
              </div>
              <span className="text-lg font-extrabold text-foreground tabular-nums shrink-0">
                {String(softSkills.length).padStart(2, "0")}
              </span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            {near && <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 text-left items-stretch">
            {/* ── Soft Skills Card ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="p-7 rounded-3xl border border-border/80 bg-card/95 flex flex-col shadow-sm hover:shadow-lg hover:border-primary/40 transition-all backdrop-blur-sm h-full"
            >
              <div className="h-10 flex items-center justify-between gap-3 mb-5 shrink-0">
                <div className="flex items-center gap-2.5 text-primary">
                  <User size={20} />
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Soft Skills
                  </h3>
                </div>
                <Badge variant="secondary" className="tabular-nums">
                  {String(softSkills.length).padStart(2, "0")}
                </Badge>
              </div>
              <div className="flex-grow -mt-1">
                <div className="grid grid-cols-2 gap-y-8 gap-x-5">
                  {softSkills.map((skill, idx) => (
                    <div key={skill.id} className={idx % 2 === 0 ? "-ml-2" : ""}>
                      <SkillLogoBox skill={skill} isDark={isDark} type="soft" />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* ── Hard Skills Card ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: 0.06 }}
              className="p-7 rounded-3xl border border-border/80 bg-card/95 flex flex-col items-start shadow-sm hover:shadow-lg hover:border-primary/40 transition-all backdrop-blur-sm h-full"
            >
              <div className="h-10 w-full flex items-center justify-between gap-3 mb-5 shrink-0">
                <div className="flex items-center gap-2.5 text-primary">
                  <Layers size={20} />
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Hard Skills
                  </h3>
                </div>
                <Badge variant="info" className="tabular-nums">
                  {String(hardSkills.length).padStart(2, "0")}
                </Badge>
              </div>
              <div className="w-full flex-grow">
                <div className="flex flex-wrap justify-start items-start gap-2.5">
                  {hardSkills.map((skill) => (
                    <motion.span
                      key={skill.id}
                      whileHover={{ scale: 1.04 }}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-border/80 bg-muted/35 text-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-colors cursor-default"
                    >
                      {skill.name}
                    </motion.span>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* ── Technical Skills Card ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: 0.12 }}
              className="p-7 rounded-3xl border border-border/80 bg-card/95 flex flex-col shadow-sm hover:shadow-lg hover:border-primary/40 transition-all backdrop-blur-sm h-full md:col-span-2 lg:col-span-1"
            >
              <div className="h-10 flex items-center justify-between gap-3 mb-5 shrink-0">
                <div className="flex items-center gap-2.5 text-sage">
                  <Terminal size={20} />
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Technical Tools
                  </h3>
                </div>
                <Tooltip
                  label={
                    isTechnicalScannerActive
                      ? "Deactivate Scanner"
                      : "Activate Scanner"
                  }
                  side="top"
                >
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={(event) => {
                      const bounds = skillsSectionRef.current?.getBoundingClientRect();
                      if (bounds && !isTechnicalScannerActive) {
                        const button = event.currentTarget.getBoundingClientRect();
                        mouseX.set(button.left + button.width / 2 - bounds.left);
                        mouseY.set(button.top + button.height / 2 - bounds.top);
                      }
                      setIsTechnicalScannerActive(!isTechnicalScannerActive);
                    }}
                    className={cn(
                      "size-9 rounded-xl flex items-center justify-center border transition-all shrink-0 cursor-pointer",
                      isTechnicalScannerActive
                        ? "bg-primary border-primary text-primary-foreground shadow-sm"
                        : "bg-muted/40 border-border text-muted-foreground hover:text-foreground",
                    )}
                    aria-label={
                      isTechnicalScannerActive
                        ? "Deactivate Scanner"
                        : "Activate Scanner"
                    }
                  >
                    <Rocket
                      size={16}
                      className={isTechnicalScannerActive ? "animate-pulse" : ""}
                    />
                  </motion.button>
                </Tooltip>
              </div>
              <div className="flex-grow overflow-hidden">
                <div className="max-h-[340px] overflow-y-auto pr-2 custom-scrollbar">
                  <TechnicalCarousel
                    tools={techTools}
                    isDark={isDark}
                    isScannerActive={isTechnicalScannerActive}
                    mouseX={mouseX}
                  />
                </div>
              </div>
            </motion.div>
          </div>
        )}

        <GuitarStringDivider className="mt-14" />
      </div>
    </section>
  );
}
