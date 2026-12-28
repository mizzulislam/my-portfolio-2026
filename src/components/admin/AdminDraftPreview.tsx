import { useState, type ReactNode } from "react";
import { Button } from "@/src/components/ui/button";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { PortfolioVideo } from "@/src/components/ui/creative-ledger/PortfolioVideo";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { isVideoMediaUrl } from "@/src/lib/mediaTypes";
import { cn } from "@/src/lib/utils";
import { useAdminEditorLanguage } from "./AdminEditorLanguage";

export function AdminDraftPreview({ children, bilingual = false, fill = false, controls }: {
  children: ReactNode | ((lang: "id" | "en") => ReactNode);
  bilingual?: boolean;
  fill?: boolean;
  controls?: ReactNode;
}) {
  const [lang, setLang] = useState<"id" | "en">("id");
  const editor = useAdminEditorLanguage();
  return (
    <section aria-label="Pratinjau langsung" className={cn("min-w-0", fill ? "flex flex-col gap-3 lg:h-full" : "self-start space-y-3")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-medium">Pratinjau Langsung</h4>
        {bilingual && !editor && <div className="flex gap-1">
          {(["id", "en"] as const).map((option) => (
            <Button key={option} type="button" variant={lang === option ? "default" : "outline"} size="sm" aria-pressed={lang === option} onClick={() => setLang(option)}>{option.toUpperCase()}</Button>
          ))}
        </div>}
      </div>
      <div className={cn("overflow-hidden rounded-2xl border border-border bg-muted/35", fill && "flex flex-1 flex-col")}>
        {typeof children === "function" ? children(editor?.language ?? lang) : children}
        {controls && <div className="border-t border-border p-3">{controls}</div>}
      </div>
    </section>
  );
}

export function DraftContentCard({ title, subtitle, detail, image, imageStyle = "cover", iconFill = false, imagePlaceholder, children }: {
  title?: string;
  subtitle?: string;
  detail?: string;
  image?: string;
  imageStyle?: "cover" | "contain" | "icon";
  iconFill?: boolean;
  imagePlaceholder?: string;
  children?: ReactNode;
}) {
  const hasIcon = imageStyle === "icon" && Boolean(image);
  const hasText = Boolean(title?.trim() || subtitle?.trim() || detail?.trim() || children);

  return (
    <div className="flex min-w-0 flex-1 flex-col break-words">
      {imageStyle !== "icon" && (image || imagePlaceholder) && (
        <div className="relative grid aspect-video min-h-36 flex-1 place-items-center overflow-hidden border-b border-border bg-background lg:aspect-auto">
          {image ? (
            isVideoMediaUrl(image) ? (
              <PortfolioVideo
                key={image}
                src={image}
                muted
                loop
                autoPlay
                playsInline
                preload="metadata"
                className={cn("absolute inset-0 size-full", imageStyle === "contain" ? "object-contain p-4" : "object-cover")}
              />
            ) : (
              <AssetImage src={getSafeImageUrl(image)} alt="" className={cn("absolute inset-0 size-full", imageStyle === "contain" ? "object-contain p-4" : "object-cover")} />
            )
          ) : (
            <p className="p-4 text-center text-xs text-muted-foreground">{imagePlaceholder}</p>
          )}
        </div>
      )}
      {(hasIcon || hasText) && (
        <div className="flex min-w-0 items-start gap-3 p-4 sm:p-5">
          {hasIcon && (
            <AssetImage
              src={getSafeImageUrl(image)}
              alt=""
              className={cn("size-12 shrink-0 rounded-lg", iconFill ? "object-cover" : "border border-border bg-background object-contain p-1")}
            />
          )}
          {hasText && (
            <div className="min-w-0 space-y-1.5">
              {subtitle?.trim() && <p className="text-xs font-medium text-primary">{subtitle}</p>}
              {title?.trim() && <h5 className="text-base font-semibold leading-snug">{title}</h5>}
              {detail?.trim() && <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{detail}</p>}
              {children}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
