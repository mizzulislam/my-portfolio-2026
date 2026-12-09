import { motion, AnimatePresence } from "motion/react";
import { Briefcase, Calendar, CheckCircle2, Users, FileSpreadsheet, MapPin } from "lucide-react";
import { SectionHeader, ExperienceRoadmap } from "../ui";
import type { Translation, WorkItem } from "../../types";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { Badge } from "../ui/badge";
import { GuitarStringDivider } from "../ui/creative-ledger/GuitarStringDivider";
import { cn } from "../../lib/utils";

interface ExperienceProps {
  isDark: boolean;
  t: Translation; // ← diganti dari any ke Translation
  activeTab: "work" | "org";
  setActiveTab: (tab: "work" | "org") => void;
  lang: string;
  data: { work: WorkItem[]; org: WorkItem[]; loading: boolean };
}

export function Experience({
  isDark,
  t,
  activeTab,
  setActiveTab,
  lang,
  data,
}: ExperienceProps) {
  const activeData = data[activeTab];

  return (
    <section id="experience" className="pt-20 pb-8 px-6 overflow-hidden bg-background transition-colors">
      <div className="max-w-5xl mx-auto text-center">
        <SectionHeader
          title={t.expHeader}
          subTitle={t.expSub}
          icon={Briefcase}
          isDark={isDark}
        />

        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as "work" | "org")}
          className="mb-8 flex justify-center"
        >
          <TabsList className="max-w-full overflow-x-auto no-scrollbar">
            {(["work", "org"] as const).map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                className="uppercase tracking-wider text-xs px-5 py-2.5"
              >
                {(t.expTabs as any)[tab]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {data.loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab + lang + isDark}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="w-full space-y-5 text-left"
            >
              {activeData.map((item, idx) => (
                <motion.div
                  key={item.id || idx}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: idx * 0.05, duration: 0.35 }}
                  className="group rounded-3xl border border-border/80 bg-card/95 backdrop-blur-sm overflow-hidden shadow-sm hover:shadow-lg hover:border-primary/40 transition-all"
                >
                  {/* Ledger Header Bar */}
                  <div className="px-6 sm:px-8 py-2.5 border-b border-border/70 bg-muted/35 flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 text-primary tabular-nums">
                      <FileSpreadsheet className="size-3.5" />
                      <span>
                        {activeTab === "work" ? "EXP" : "ORG"}-
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <span className="tabular-nums">
                      {activeTab === "work" ? "PROFESSIONAL" : "LEADERSHIP"}
                    </span>
                  </div>

                  <div className="p-5 sm:p-6 md:p-8">
                    <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
                      <div className="flex items-start gap-4 w-full md:w-auto flex-1">
                        <div className="size-12 md:size-14 rounded-2xl flex items-center justify-center shrink-0 border border-border bg-white overflow-hidden shadow-2xs">
                          {item.logo ? (
                            <img
                              src={item.logo}
                              alt={item.company}
                              className="w-full h-full object-contain p-1.5 md:p-2"
                              loading="lazy"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-primary">
                              {activeTab === "work" ? (
                                <Briefcase size={20} />
                              ) : (
                                <Users size={20} />
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col flex-1">
                          <h3 className="font-display text-lg md:text-xl font-bold text-foreground group-hover:text-primary transition-colors mb-1">
                            {item.title}
                          </h3>
                          <p className="text-xs md:text-sm font-semibold text-muted-foreground capitalize">
                            {item.company}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start w-full md:w-auto gap-2 md:gap-1.5 shrink-0">
                        <Badge variant="info" className="tabular-nums">
                          {item.period}
                        </Badge>
                        {item.location && (
                          <p className="text-[11px] font-medium text-muted-foreground inline-flex items-center gap-1">
                            <MapPin className="size-3 text-primary/70" />
                            <span>{item.location}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <ul className="space-y-2.5 divide-y divide-border/40">
                      {item.details.map((point: string, i: number) => (
                        <li
                          key={i}
                          className={cn(
                            "flex items-start gap-3 text-xs sm:text-sm leading-relaxed text-muted-foreground",
                            i > 0 && "pt-2.5",
                          )}
                        >
                          <CheckCircle2
                            size={15}
                            className="text-primary shrink-0 mt-0.5"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        )}

        <GuitarStringDivider className="my-10" />

        <div className="w-full pt-2">
          <h4 className="font-display font-bold text-center mb-4 flex items-center justify-center gap-2 text-foreground">
            <Calendar size={18} className="text-primary" /> {t.timelineHeader}
          </h4>
          <ExperienceRoadmap labels={t} isDark={isDark} />
        </div>
      </div>
    </section>
  );
}
