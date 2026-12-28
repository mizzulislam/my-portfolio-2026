import { toast } from "sonner";
import { ProjectConflict } from "@/src/lib/api/projectColumns";

export function showProjectConflict(error: unknown, draft: unknown, reload = () => window.location.reload()) {
  if (!(error instanceof ProjectConflict)) return false;
  toast.error(error.message, {
    description: "Publikasi dibatalkan. Salin draf ini sebelum memuat versi terbaru.",
    duration: Infinity,
    action: {
      label: "Salin draf",
      onClick: async event => {
        event.preventDefault();
        try {
          await navigator.clipboard.writeText(JSON.stringify(draft, null, 2));
          toast.success("Draf disalin sebagai JSON.");
        } catch {
          toast.error("Akses clipboard ditolak. Draf tetap di editor.");
        }
      },
    },
    cancel: {
      label: "Muat ulang",
      onClick: event => {
        event.preventDefault();
        if (window.confirm("Buang draf di tab ini dan muat versi terbaru?")) reload();
      },
    },
  });
  return true;
}
