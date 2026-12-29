import { Hand } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { AssetImage } from "../../components/ui/creative-ledger/AssetImage";
import { getSafeImageUrl } from "../../lib/imageHelper";
import { parseMediaPresentation } from "../../lib/mediaFragments";
import type { LandingContent } from "../../types/siteSettings";
import { useLanyard } from "./useLanyard";
import { lanyardImageUrl, workImageUrl } from "./workDeskContent";
import "./workBadge.css";

export function useStrapPattern(value?: string) {
  const { cleanUrl, zoom, posX, posY, hasPosition } = parseMediaPresentation(getSafeImageUrl(lanyardImageUrl(value)));
  const [loaded, setLoaded] = useState("");

  useEffect(() => {
    if (!cleanUrl) return;
    const image = new Image();
    image.referrerPolicy = "no-referrer";
    image.onload = () => setLoaded(cleanUrl);
    image.src = cleanUrl;
    return () => { image.onload = null; };
  }, [cleanUrl]);

  // Keep the woven mockup visible while the custom pattern loads or if it fails.
  if (!cleanUrl || loaded !== cleanUrl) return;
  return {
    backgroundImage: `url(${JSON.stringify(cleanUrl)})`,
    backgroundSize: `${zoom * 100}% ${zoom * 100}%`,
    backgroundPosition: hasPosition ? `${posX}% ${posY}%` : "center center",
    backgroundRepeat: "no-repeat",
  };
}

export function LanyardDesignPreview({ value }: { value?: string }) {
  const pattern = useStrapPattern(value);
  const hasCustomPattern = Boolean(lanyardImageUrl(value) && pattern);

  return (
    <div
      className="lanyard-design-preview"
      aria-label={hasCustomPattern ? "Pratinjau desain lanyard Anda" : "Pratinjau mockup lanyard bawaan"}
    >
      <div className="lanyard-design-preview__caption">
        <span>Pratinjau aktif</span>
        <span className="lanyard-design-preview__status">
          {hasCustomPattern ? "Desain Anda" : "Mockup bawaan"}
        </span>
      </div>
      <div className="lanyard-design-preview__stage" aria-hidden="true">
        <span className="lanyard-design-preview__strap">
          <span className="work-badge__print" style={pattern} />
        </span>
        <span className="lanyard-design-preview__strap lanyard-design-preview__strap--right">
          <span className="work-badge__print" style={pattern} />
        </span>
        <span className="lanyard-design-preview__connector" />
      </div>
      <p className="lanyard-design-preview__note">
        Buka tab ID Card dan tarik kartu ke bawah untuk melihat lebih banyak desain.
      </p>
    </div>
  );
}

export function WorkBadge({ content, fullName, lang }: {
  content: LandingContent;
  fullName: string;
  lang: "id" | "en";
}) {
  const { stage, controls, touched } = useLanyard();
  const pattern = useStrapPattern(content.work_id_card_lanyard_url);
  const { showCardHolder } = content.work_desk;
  const design = getSafeImageUrl(workImageUrl(content.work_id_card_image_url));
  const customHolder = showCardHolder && getSafeImageUrl(workImageUrl(content.work_id_card_holder_url));
  const holder = customHolder || "/assets/creative-ledger/work/id-card-holder.webp";
  const isDefault = showCardHolder && !customHolder;
  const hint = lang === "id" ? "Tarik kartu atau talinya" : "Drag the card or strap";
  const label = lang === "id"
    ? `Kartu profil ${fullName}. ${hint}, atau gunakan tombol panah.`
    : `Profile card for ${fullName}. ${hint}, or use the arrow keys.`;

  return (
    <div ref={stage} className="work-badge">
      <motion.button
        type="button"
        className="work-badge__handle"
        data-holder={isDefault ? "default" : showCardHolder ? "custom" : "none"}
        aria-label={label}
        {...controls}
      >
        <span className="work-badge__joint" aria-hidden="true">
          <span className="work-badge__strap">
            <span className="work-badge__print" style={pattern} />
          </span>
          <span className="work-badge__strap work-badge__strap--right">
            <span className="work-badge__print" style={pattern} />
          </span>
        </span>
        <span className="work-badge__face">
          <span className="work-badge__art">
            {design && <AssetImage
              src={design}
              alt={lang === "id" ? `Desain kartu profil ${fullName}` : `Profile card design for ${fullName}`}
              draggable={false}
              className={`absolute ${!showCardHolder ? "inset-0 size-full object-contain object-top" : customHolder
                ? "left-[10%] top-[15%] h-[80%] w-[80%] object-contain"
                : "left-[18%] top-[14.5%] h-[79.5%] w-[64%] rounded-[3%] object-cover"}`}
            />}
            {showCardHolder && <AssetImage
              src={holder}
              alt=""
              draggable={false}
              className="absolute inset-0 size-full object-contain"
              fallback={<span className="work-badge__fallback" />}
            />}
          </span>
        </span>
        <span className="work-badge__clip" aria-hidden="true" />
      </motion.button>
      <span aria-hidden="true" className="work-badge__hint" data-touched={touched}>
        <Hand className="size-4" />{hint}
      </span>
    </div>
  );
}
