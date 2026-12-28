import { useNavigate } from "react-router-dom";
import { clearSubpageReturnState } from "../../lib/homeReturnState";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import type { PortfolioMode } from "../../types/portfolioMode";
import { cn } from "../../lib/utils";
import { Footer } from "./Footer";

interface SubpageFooterProps {
  isDark: boolean;
  lang: "id" | "en";
  identityMode?: PortfolioMode;
  className?: string;
  onNavigateSection?: (id: string) => boolean;
}

export function SubpageFooter({
  isDark,
  lang,
  identityMode = "analyst",
  className,
  onNavigateSection,
}: SubpageFooterProps) {
  const navigate = useNavigate();
  const settings = useSiteSettings();
  const modeQuery = identityMode === "creator" ? "?mode=seni" : "";

  return (
    <div className={cn("relative z-20", className)}>
      <Footer
        isDark={isDark}
        lang={lang}
        identityMode={identityMode}
        settings={settings}
        variant="subpage"
        onNavigateSection={(id) => {
          if (onNavigateSection) return onNavigateSection(id);
          clearSubpageReturnState();
          navigate(id === "hero" ? `/${modeQuery}` : `/${modeQuery}#${id}`, {
            state: { explicitSectionTarget: true },
          });
          return true;
        }}
      />
    </div>
  );
}
