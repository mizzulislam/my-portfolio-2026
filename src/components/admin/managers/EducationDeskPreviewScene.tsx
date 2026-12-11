import type { ReactNode } from "react";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { educationBookPosition, educationDeskAssets, getEducationBookSizeClass } from "@/src/features/education/educationScene";
import { cn } from "@/src/lib/utils";

export function EducationDeskPreviewScene({ image, institution, language, bookStyle, shelf }: {
  image?: string;
  institution?: string;
  language: "id" | "en";
  bookStyle?: "book" | "diploma";
  shelf?: ReactNode;
}) {
  return (
    <div className="relative isolate grid flex-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-background lg:min-h-48 lg:contain-size">
      <AssetImage src={educationDeskAssets.lightRoom} alt="" className="absolute inset-0 size-full object-cover object-top dark:hidden" />
      <AssetImage src={educationDeskAssets.darkRoom} alt="" className="absolute inset-0 hidden size-full object-cover object-top dark:block" />
      <div className="relative z-10 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 pt-4 sm:px-5">
        <h5 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-900/85 dark:text-white/85">
          {language === "id" ? "Pendidikan Saya" : "My Education"}
        </h5>
        {institution && (
          <span title={institution} className="max-w-full truncate rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white dark:bg-blue-600">
            {institution}
          </span>
        )}
      </div>
      <div className="relative grid min-w-0 place-items-center px-4 py-4 lg:[container-type:size]">
        <div className="relative w-[82%] max-w-xl lg:w-[min(82%,calc(100cqh*1024/683))]">
          <div className="relative brightness-[1.02] saturate-[1.04] dark:brightness-[0.82] dark:contrast-[1.06] dark:saturate-[0.85]">
            <AssetImage src={educationDeskAssets.desk} alt={language === "id" ? "Meja belajar" : "Study desk"} className="block h-auto w-full drop-shadow-xl" />
            <AssetImage src={educationDeskAssets.drawer} alt="" className="absolute left-[2.2%] top-[77.5%] z-10 w-[95.6%] origin-top -translate-y-[56.5%] scale-[0.918]" />
            <AssetImage src={educationDeskAssets.tabletop} alt="" className="absolute inset-x-0 top-0 z-20 w-full" />
            {shelf ?? <AssetImage src={educationDeskAssets.closedAlbum} alt="" className="absolute left-[13.96%] top-[6.51%] z-[26] w-[16.95%] origin-right scale-x-[1.08] drop-shadow-md" />}
            {image && (
              <div className={cn(educationBookPosition, getEducationBookSizeClass(bookStyle))}>
                <AssetImage src={image} alt={institution || (language === "id" ? "Buku rapor atau ijazah" : "Report book or diploma")} className="block h-auto w-full drop-shadow-lg" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
