import { useEffect, useEffectEvent, useState } from "react";
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import type { SiteSettings } from "@/src/types/siteSettings";
import { Button } from "@/src/components/ui/button";
import { Spinner } from "@/src/components/ui/empty";

// Never enable an editor against the public page's cached or fallback values.
export function useSettingsForEditing(initialize: (value: SiteSettings) => void) {
  const onLoaded = useEffectEvent(initialize);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "failed" | "ready">("loading");
  useEffect(() => {
    let active = true;
    siteSettingsApi.getForEditing().then(value => {
      if (!active) return;
      onLoaded(value);
      setStatus("ready");
    }).catch(() => {
      if (active) setStatus("failed");
    });
    return () => { active = false; };
  }, [attempt]);

  if (status === "ready") return null;
  return status === "loading" ? (
    <div role="status" className="flex items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
      <Spinner className="size-5" /> Memuat konten…
    </div>
  ) : (
    <div role="alert" className="flex flex-wrap items-center justify-center gap-3 py-10 text-sm">
      Gagal memuat konten terbaru.
      <Button onClick={() => { setStatus("loading"); setAttempt(n => n + 1); }}>Coba lagi</Button>
    </div>
  );
}
