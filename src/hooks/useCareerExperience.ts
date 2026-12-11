import { useEffect, useMemo, useState } from "react";
import { getSafeImageUrl } from "../lib/imageHelper";
import { experienceApi, EXPERIENCE_UPDATED_EVENT } from "../lib/api/experience";
import type { Experience, WorkItem } from "../types";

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
    period: [item.start_date, item.end_date].filter(Boolean).map(translateDate).join(" - "),
    location: lang === "id"
      ? item.location_id || location
          .replace(/(\w+)\s+City/gi, "Kota $1")
          .replace(/(\w+)\s+Regency/gi, "Kabupaten $1")
          .replace(/City\s+(\w+)/gi, "Kota $1")
      : location,
    logo: getSafeImageUrl(item.logo_url) || "",
    details: Array.isArray(details) ? details.filter((point) => point.trim()) : [],
  };
}

export function useCareerExperience(lang: string) {
  const [rows, setRows] = useState<CareerRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let request = 0;
    const load = async () => {
      const current = ++request;
      try {
        const data = await experienceApi.getPublic();
        if (active && current === request) {
          setRows(data);
          setFailed(false);
        }
      } catch {
        if (active && current === request) setFailed(true);
      }
    };
    const syncAcrossTabs = (event: StorageEvent) => {
      if (event.key === EXPERIENCE_UPDATED_EVENT) void load();
    };
    void load();
    window.addEventListener(EXPERIENCE_UPDATED_EVENT, load);
    window.addEventListener("storage", syncAcrossTabs);
    return () => {
      active = false;
      window.removeEventListener(EXPERIENCE_UPDATED_EVENT, load);
      window.removeEventListener("storage", syncAcrossTabs);
    };
  }, []);

  return useMemo(() => {
    const work = rows?.filter((row) => row.type === "work") ?? [];
    const org = rows?.filter((row) => row.type === "org") ?? [];

    return {
      work: work.map((item) => formatItem(item, lang)),
      org: org.map((item) => formatItem(item, lang)),
      loading: rows === null && !failed,
      failed,
    };
  }, [rows, failed, lang]);
}
