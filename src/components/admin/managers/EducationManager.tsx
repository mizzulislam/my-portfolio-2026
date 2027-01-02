import { adminLabels } from "../adminLabels";
import { lazy } from "react";
import { GraduationCap } from "lucide-react";
import { AdminPageHeader } from "../AdminSharedUI";

const EducationDeskManager = lazy(() => import("./EducationDeskManager"));
const NonFormalCertManager = lazy(() => import("./NonFormalCertManager"));

export default function EducationManager({ kind }: { kind: "formal" | "nonformal" }) {
  const formal = kind === "formal";
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={formal ? adminLabels["education-formal"] : adminLabels["education-nonformal"]}
        info={formal
          ? "Kelola jenjang, buku rapor, dan dokumen yang tampil di meja Pendidikan."
          : "Kelola sertifikat dan dokumen yang tampil di galeri rak Pendidikan."}
        icon={GraduationCap}
      />
      {formal ? <EducationDeskManager /> : <NonFormalCertManager />}
    </div>
  );
}
