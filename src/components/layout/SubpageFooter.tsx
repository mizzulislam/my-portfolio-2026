import { useNavigate } from "react-router-dom";
import { clearSubpageReturnState } from "../../lib/homeReturnState";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import type { PortfolioMode } from "../../types/portfolioMode";
import { Footer } from "./Footer";

interface SubpageFooterProps {
  isDark: boolean;
  lang: "id" | "en";
  identityMode?: PortfolioMode;
}

export function SubpageFooter({
  isDark,
  lang,
  identityMode = "analyst",
}: SubpageFooterProps) {
  const navigate = useNavigate();
  const settings = useSiteSettings();
  const modeQuery = identityMode === "creator" ? "?mode=seni" : "";

  return (
    <div className="relative z-20 border-t border-border/80">
      <Footer
        isDark={isDark}
        lang={lang}
        identityMode={identityMode}
        settings={settings}
        variant="subpage"
        onNavigateSection={(id) => {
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
