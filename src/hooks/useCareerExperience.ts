import { useEffect, useMemo, useState } from "react";
import { getSafeImageUrl } from "../lib/imageHelper";
import { supabase } from "../lib/supabase";
import type { Experience, Translation, WorkItem } from "../types";

type CareerRow = Experience & { id: string };

function formatItem(item: CareerRow, lang: string): WorkItem {
  const translateDate = (date: string) =>
    lang === "id"
      ? date
          .replace(/\bMay\b/g, "Mei")
          .replace(/\bAug\b/g, "Agu")
          .replace(/\bOct\b/g, "Okt")
          .replace(/\b(Now|Present|Current)\b/gi, "Sekarang")
      : date;

  const location = item.location || "";
  const details = lang === "id" && item.details_id?.length
    ? item.details_id
    : item.details;

  return {
    id: item.id,
    title: (lang === "id" && item.role_id) || item.role,
    company: (lang === "id" && item.company_id) || item.company,
    period: `${translateDate(item.start_date || "")} - ${translateDate(item.end_date || "")}`,
    location: lang === "id"
      ? location
          .replace(/(\w+)\s+City/gi, "Kota $1")
          .replace(/(\w+)\s+Regency/gi, "Kabupaten $1")
          .replace(/City\s+(\w+)/gi, "Kota $1")
      : location,
    logo: getSafeImageUrl(item.logo_url) || "",
    details: Array.isArray(details) ? details.filter((point) => point.trim()) : [],
  };
}

export function useCareerExperience(t: Translation, lang: string, enabled: boolean) {
  const [rows, setRows] = useState<CareerRow[] | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    const load = async () => {
      try {
        const { data } = await supabase
          .from("experience")
          .select("*")
          .order("order", { ascending: true });
        if (active) setRows(data ?? []);
      } catch {
        if (active) setRows([]);
      }
    };
    void load();
    return () => { active = false; };
  }, [enabled]);

  return useMemo(() => {
    const work = rows?.filter((row) => row.type === "work") ?? [];
    const org = rows?.filter((row) => row.type === "org") ?? [];

    return {
      work: work.length ? work.map((item) => formatItem(item, lang)) : t.workData,
      org: org.length ? org.map((item) => formatItem(item, lang)) : t.orgData,
      loading: rows === null,
    };
  }, [rows, t, lang]);
}
