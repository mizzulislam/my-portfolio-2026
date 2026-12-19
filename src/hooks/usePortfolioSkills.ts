import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { getSafeImageUrl } from "../lib/imageHelper";
import { supabase } from "../lib/supabase";
import type { SoftSkillDB, TechnicalSkillDB, Translation } from "../types";
import { useSectionPreload } from "./useSectionPreload";

type ToolRow = TechnicalSkillDB & { name_id?: string };

async function loadSkills(signal: AbortSignal) {
  const names = (table: "soft_skills" | "hard_skills") => supabase.from(table)
    .select("id, name, name_id, order").order("order").abortSignal(signal);

  // Some tool records also have a localized name. Keep compatibility with both schemas.
  const [soft, hard, tools] = await Promise.allSettled([
    names("soft_skills"),
    names("hard_skills"),
    supabase.from("skills").select("*").order("order").abortSignal(signal),
  ]);
  return {
    soft: soft.status === "fulfilled" ? soft.value.data : null,
    hard: hard.status === "fulfilled" ? hard.value.data : null,
    tools: tools.status === "fulfilled" ? tools.value.data as ToolRow[] | null : null,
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
    const controller = new AbortController();
    void loadSkills(controller.signal).then(result => {
      if (!controller.signal.aborted) startTransition(() => setRows(result));
    });
    return () => controller.abort();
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
      logo: getSafeImageUrl(row.logo_url),
    })).filter(item => item.name);
    return {
      loading: !rows,
      softSkills: soft?.length ? soft.map(item => ({ ...item, icon: "" }))
        : t.softSkills.map((item, i) => ({ ...item, id: "soft-" + i })),
      hardSkills: hard?.length ? hard : t.hardSkills.map((item, i) => ({ ...item, id: "hard-" + i })),
      techTools: tools?.length ? tools : t.technicalTools.map(item => ({ ...item, id: item.logo })),
    };
  }, [rows, lang, t]);

  return { overviewRef, data };
}

export type PortfolioSkills = ReturnType<typeof usePortfolioSkills>["data"];
