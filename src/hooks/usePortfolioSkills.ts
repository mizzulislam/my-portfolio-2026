import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { skillsApi } from "../lib/api/skills";
import { subscribeToChanges } from "../lib/api/contentEvents";
import type { SoftSkillDB, Translation } from "../types";
import { useSectionPreload } from "./useSectionPreload";

async function loadSkills(signal: AbortSignal) {
  const [soft, hard, tools] = await Promise.allSettled([
    skillsApi.getSoftSkills(signal),
    skillsApi.getHardSkills(signal),
    skillsApi.getTechnicalSkills(signal),
  ]);
  return {
    soft: soft.status === "fulfilled" ? soft.value : null,
    hard: hard.status === "fulfilled" ? hard.value : null,
    tools: tools.status === "fulfilled" ? tools.value : null,
  };
}

// Both presentations share one request per table, including when entering from below.
export function usePortfolioSkills(t: Translation, lang: "id" | "en") {
  const overviewRef = useRef<HTMLElement>(null);
  const overviewNear = useSectionPreload(overviewRef, 1.5);
  const near = overviewNear;
  const [rows, setRows] = useState<Awaited<ReturnType<typeof loadSkills>>>();

  useEffect(() => {
    if (!near) return;
    let active: AbortController | undefined;
    const refresh = () => {
      active?.abort();
      const controller = active = new AbortController();
      void loadSkills(controller.signal).then(result => {
        if (controller.signal.aborted) return;
        startTransition(() => setRows(previous => ({
          soft: result.soft ?? previous?.soft ?? null,
          hard: result.hard ?? previous?.hard ?? null,
          tools: result.tools ?? previous?.tools ?? null,
        })));
      });
    };
    refresh();
    const unsubscribe = subscribeToChanges("skills", refresh);
    return () => { active?.abort(); unsubscribe(); };
  }, [near]);

  const data = useMemo(() => {
    const localize = (row: SoftSkillDB) => ({
      id: row.id ?? row.name,
      name: (lang === "id" && row.name_id?.trim()) || row.name?.trim() || "",
    });
    const soft = rows?.soft?.map(localize).filter(item => item.name);
    const hard = rows?.hard?.map(localize).filter(item => item.name);
    const tools = rows?.tools?.map(row => ({
      ...localize(row),
      logo: row.logo_url,
    })).filter(item => item.name);
    return {
      loading: !rows,
      softSkills: soft ? soft.map(item => ({ ...item, icon: "" }))
        : t.softSkills.map((item, i) => ({ ...item, id: "soft-" + i })),
      hardSkills: hard ?? t.hardSkills.map((item, i) => ({ ...item, id: "hard-" + i })),
      techTools: tools ?? t.technicalTools.map(item => ({ ...item, id: item.logo })),
    };
  }, [rows, lang, t]);

  return { overviewRef, data };
}

export type PortfolioSkills = ReturnType<typeof usePortfolioSkills>["data"];
