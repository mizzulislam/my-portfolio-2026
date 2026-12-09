import React, { useEffect, useState } from "react";
import { Award, Film } from "lucide-react";
import { SectionHeader, CertCategoryCarousel } from "../ui";
import { SectionProps } from "../../types";
import { supabase } from "../../lib/supabase";
import { getSafeImageUrl } from "../../lib/imageHelper";
import { Badge } from "../ui/badge";

interface CertificationsProps extends SectionProps {
  lang: "en" | "id";
}

export function Certifications({ isDark, t, lang }: CertificationsProps) {
  const [categoriesToShow, setCategoriesToShow] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [descriptionsMap, setDescriptionsMap] = useState<Record<string, string>>({})

  useEffect(() => {
    const fetchCerts = async () => {
      try {
        setLoading(true);

        // 1 & 2. Ambil Kategori & Sertifikat secara paralel (Promise.all)
        const [{ data: cats, error: catError }, { data: certs, error: certError }] =
          await Promise.all([
            supabase
              .from("cert_categories")
              .select("id, icon, name, name_id, description, description_id, order")
              .order("order", { ascending: true })
              .limit(50),
            supabase
              .from("certifications")
              .select(
                "id, category_id, title, title_id, issuer, issue_month, issue_year, credential_id, image_url, link, order",
              )
              .order("order", { ascending: true })
              .limit(200),
          ]);

        if (catError || certError)
          throw new Error("Gagal mengambil data dari Supabase");

        if (cats && cats.length > 0) {
          // 3. Gabungkan dan Kelompokkan Data
          const grouped = cats.map((cat: any) => ({
            id: cat.id,
            icon: cat.icon || "Award", // Icon dari DB
            // Logika Bahasa: Gunakan ID jika ada, jika tidak pakai EN (fallback)
            name: lang === "id" ? cat.name_id || cat.name : cat.name,
            description:
              lang === "id"
                ? cat.description_id || cat.description
                : cat.description,

            // Filter sertifikat yang masuk ke kategori ini
            items: certs
              ? certs
                  .filter((cert: any) => cert.category_id === cat.id)
                  .map((cert: any) => ({
                    id: cert.id,
                    title:
                      lang === "id" ? cert.title_id || cert.title : cert.title,
                    image: getSafeImageUrl(cert.image_url) || "", // Thumbnail tampil aman dari blokir ISP
                    link: cert.link || "#",
                    issuer: cert.issuer,
                    credentialId: cert.credential_id,
                    date: `${cert.issue_month} ${cert.issue_year}`,
                  }))
              : [],
          }));

          const descMap: Record<string, string> = {};
          cats.forEach((cat: any) => {
            descMap[cat.id] =
              lang === "id"
                ? cat.description_id || cat.description
                : cat.description;
          });
          setDescriptionsMap(descMap);
          setCategoriesToShow(grouped);
        } else {
          // Fallback jika database kosong, gunakan data statis dari file translation
          setCategoriesToShow(t.certsCategories || []);
        }
      } catch (error) {
        console.error("Error fetching certifications:", error);
        // Jika error, tampilkan data statis agar UI tidak rusak
        setCategoriesToShow(t.certsCategories || []);
      } finally {
        setLoading(false);
      }
    };

    fetchCerts();
  }, [lang, t.certsCategories]); // Refresh jika bahasa atau data translasi berubah

  const totalCerts = categoriesToShow.reduce(
    (sum, cat) => sum + (Array.isArray(cat.items) ? cat.items.length : 0),
    0,
  );

  return (
    <section
      id="certifications"
      className="py-20 transition-colors duration-500 overflow-hidden bg-background"
    >
      <div className="max-w-7xl mx-auto px-6 text-center pb-14">
        {/* Header Seksi */}
        <SectionHeader
          title={t.certHeader}
          subTitle={t.certSub}
          icon={Award}
          isDark={isDark}
        />

        {/* State Loading */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <p className="text-muted-foreground font-medium animate-pulse">
              Loading certificates...
            </p>
          </div>
        ) : (
          /* 35mm Film-Strip / Ticket Stub Frame */
          <div className="mt-10 rounded-3xl border border-border/80 bg-card/90 shadow-sm overflow-hidden">
            {/* Film-strip top sprocket bar */}
            <div className="px-5 py-2.5 border-b border-border/70 bg-muted/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <Film className="size-3.5 text-primary" />
                <span>35MM CREDENTIAL ARCHIVE</span>
              </div>
              <div className="hidden sm:flex items-center gap-2 opacity-40">
                {Array.from({ length: 8 }).map((_, i) => (
                  <span
                    key={i}
                    className="w-3 h-2 rounded-[2px] border border-foreground/40"
                  />
                ))}
              </div>
              <Badge variant="info" className="tabular-nums">
                {String(categoriesToShow.length).padStart(2, "0")} ROLLS /{" "}
                {String(totalCerts).padStart(2, "0")} FRAMES
              </Badge>
            </div>

            <div className="px-3 sm:px-6 py-6">
              <CertCategoryCarousel
                categories={categoriesToShow}
                descriptions={
                  (Object.keys(descriptionsMap).length > 0
                    ? descriptionsMap
                    : t.certDescriptions) as any
                }
                isDark={isDark}
                viewCertBtnText={t.viewCertBtn}
                seeMoreBtnText={t.seeMoreBtn}
                t={t}
              />
            </div>

            {/* Film-strip bottom sprocket bar */}
            <div className="px-5 py-2 border-t border-border/70 bg-muted/40 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span>KODAK LEDGER // VERIFIED</span>
              <span className="tabular-nums">ISO 400 - ARCHIVE</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
