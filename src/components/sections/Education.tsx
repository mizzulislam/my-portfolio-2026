import React, { useState, useEffect } from "react";
import { GraduationCap } from "lucide-react";
import { SectionHeader, EducationCard } from "../ui";
import { SectionProps } from "../../types";
import { educationApi } from "../../lib/api/education";
import { EducationItem } from "../../types/education";
import { getSafeImageUrl } from "../../lib/imageHelper";

interface EducationProps extends SectionProps {
  lang?: "en" | "id";
}

export function Education({ isDark, t, lang = "en" }: EducationProps) {
  const [eduList, setEduList] = useState<any[]>(t.eduData || []);

  useEffect(() => {
    educationApi.getAll().then((data) => {
      if (data && data.length > 0) {
        const formatted = data.map((item: EducationItem) => ({
          ...item,
          institution: lang === "id" ? item.institution_id || item.institution : item.institution,
          degree: lang === "id" ? item.degree_id || item.degree : item.degree,
          period: lang === "id" ? item.period_id || item.period : item.period,
          details: lang === "id" && item.details_id && item.details_id.length > 0 ? item.details_id : item.details,
          logo: getSafeImageUrl(item.logo),
        }));
        setEduList(formatted);
      }
    });
  }, [lang, t.eduData]);

  return (
    <section
      id="education"
      className={`py-24 relative overflow-hidden ${isDark ? "bg-slate-950/30" : "bg-slate-50"}`}
    >
      <div className="max-w-5xl mx-auto px-6 text-center">
        <SectionHeader
          title={t.eduHeader}
          subTitle={t.eduSub}
          icon={GraduationCap}
          isDark={isDark}
        />
        <div className="space-y-8 text-left">
          {eduList.map((edu: any, idx: number) => (
            <EducationCard
              key={edu.id || idx}
              edu={edu}
              idx={idx}
              labels={t}
              isDark={isDark}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
