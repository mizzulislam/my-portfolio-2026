import React, { useState } from "react";
import { GraduationCap } from "lucide-react";
import { AdminPageHeader } from "../AdminSharedUI";
import EducationDeskManager from "./EducationDeskManager";
import NonFormalCertManager from "./NonFormalCertManager";

export default function EducationManager() {
  const [cmsTab, setCmsTab] = useState<"desk" | "nonformal">("desk");

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Pendidikan Saya"
        subtitle="Kelola konten Pendidikan Formal (Meja Interaktif) dan Pendidikan Non-Formal (Galeri Sertifikat Rak Atas)."
        icon={GraduationCap}
      />

      {/* ── Section Switcher ── */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCmsTab("desk")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            cmsTab === "desk"
              ? "bg-blue-600 text-white border-blue-500 shadow-sm"
              : "bg-[#0d1425] text-slate-300 border-white/10 hover:border-blue-500/40"
          }`}
        >
          Pendidikan Formal (Meja Interaktif)
        </button>
        <button
          type="button"
          onClick={() => setCmsTab("nonformal")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            cmsTab === "nonformal"
              ? "bg-blue-600 text-white border-blue-500 shadow-sm"
              : "bg-[#0d1425] text-slate-300 border-white/10 hover:border-blue-500/40"
          }`}
        >
          Pendidikan Non-Formal (Galeri Sertifikat)
        </button>
      </div>

      {cmsTab === "desk" ? <EducationDeskManager /> : <NonFormalCertManager />}
    </div>
  );
}
