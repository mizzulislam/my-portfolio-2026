import { CertificateButton } from "./CertificateControls";
import type { PortfolioCertificates } from "../../hooks/usePortfolioCertifications";

export function CertificateStatus({ data, lang }: { data: PortfolioCertificates; lang: "id" | "en" }) {
  const id = lang === "id";
  if (data.loading) return <p role="status">{id ? "Memuat sertifikat…" : "Loading certificates…"}</p>;
  if (data.failed) return (
    <div className="flex flex-wrap items-center justify-center gap-x-3">
      <span role="status">{data.fallback
        ? (id ? "Menampilkan arsip cadangan" : "Showing the backup archive")
        : (id ? "Menampilkan data terakhir" : "Showing the last available records")}</span>
      <CertificateButton disabled={data.pending} onClick={data.retry}
        className="min-h-11 rounded-full px-3 cursor-pointer text-accent-foreground underline underline-offset-4">
        {data.pending ? "…" : id ? "Coba lagi" : "Retry"}
      </CertificateButton>
    </div>
  );
  if (!data.items.length) return <p role="status">{id ? "Belum ada sertifikat yang dipublikasikan." : "No certificates published yet."}</p>;
  return null;
}
