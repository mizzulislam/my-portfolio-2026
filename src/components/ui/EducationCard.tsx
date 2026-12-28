import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CheckCircle2,
  GraduationCap,
  School,
  BookOpen,
  ChevronDown,
  FileSpreadsheet,
} from "lucide-react";
import { EducationCardProps } from "@/src/types";
import { Badge } from "@/src/components/ui/badge";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { cn } from "@/src/lib/utils";

export function EducationCard({
  edu,
  idx,
  labels,
}: EducationCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ledgerRef = `EDU-${String(idx + 1).padStart(2, "0")}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ delay: idx * 0.08, duration: 0.4 }}
      className="rounded-3xl border border-border/80 bg-card/95 backdrop-blur-sm overflow-hidden group hover:border-primary/40 transition-all duration-300 shadow-sm hover:shadow-lg"
    >
      {/* Audit Working Paper Header Strip */}
      <div className="px-6 sm:px-8 py-3 border-b border-border/70 bg-muted/35 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 text-primary tabular-nums">
          <FileSpreadsheet className="size-3.5" />
          <span>WORKING PAPER // {ledgerRef}</span>
        </span>
        <span className="tabular-nums">VERIFIED RECORD</span>
      </div>

      <div className="p-6 sm:p-8 md:p-9">
        <div className="flex flex-col md:flex-row justify-between gap-5 md:gap-4 mb-6 items-start">
          <div className="flex items-start gap-4 w-full md:w-auto flex-1">
            <div className="size-12 md:size-14 rounded-2xl flex items-center justify-center shrink-0 border border-border bg-white overflow-hidden shadow-2xs">
              {edu.logo ? (
                <AssetImage
                  src={edu.logo}
                  alt={edu.institution}
                  className="w-full h-full object-contain p-1.5 md:p-2"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-primary">
                  {edu.id === "sma" ? (
                    <School size={20} className="md:w-6 md:h-6" />
                  ) : (
                    <GraduationCap size={20} className="md:w-6 md:h-6" />
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-col flex-1">
              <h3 className="font-display text-lg md:text-xl font-bold text-foreground group-hover:text-primary transition-colors mb-1">
                {edu.institution}
              </h3>
              <p className="text-muted-foreground font-medium text-xs md:text-sm">
                {edu.degree}
              </p>
            </div>
          </div>

          {/* Period & GPA Spec Column */}
          <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start w-full md:w-auto gap-2 md:gap-1.5 shrink-0">
            <Badge variant="info" className="tabular-nums">
              {edu.period}
            </Badge>
            {edu.gpa && (
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground tabular-nums">
                GPA:{" "}
                <span className="text-foreground font-extrabold">
                  {edu.gpa}
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Ledger Line-Items */}
        <ul className="space-y-2.5 mb-6 divide-y divide-border/40">
          {edu.details.map((detail: string, i: number) => (
            <li
              key={i}
              className={cn(
                "flex items-start gap-3 text-xs sm:text-sm leading-relaxed",
                i > 0 && "pt-2.5",
              )}
            >
              <CheckCircle2 size={16} className="text-primary shrink-0 mt-0.5" />
              <span className="text-muted-foreground">{detail}</span>
            </li>
          ))}
        </ul>

        {edu.courses && (
          <div className="border-t border-border/70 pt-5">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="flex items-center gap-2 font-bold text-xs sm:text-sm text-foreground hover:text-primary transition-colors group/btn cursor-pointer"
            >
              <BookOpen size={16} className="text-primary" />
              <span>{labels.coursesBtn}</span>
              <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                className="text-muted-foreground group-hover/btn:text-primary"
              >
                <ChevronDown size={16} />
              </motion.span>
            </button>
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-4">
                    {edu.courses.map((course: string, i: number) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border/80 bg-muted/30 hover:bg-primary/5 hover:border-primary/30 text-xs font-semibold text-foreground transition-all uppercase tracking-wide"
                      >
                        <span className="size-1.5 bg-primary rounded-full shrink-0" />
                        <span className="truncate">{course}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}
