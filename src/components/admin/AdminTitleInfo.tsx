import { useId, useState, type ReactNode } from "react";
import { Info, Triangle } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";

type TitleInfoProps = {
  label: string;
  info: string;
  children: ReactNode;
  actions?: ReactNode;
};

// The trigger sits next to the heading. The explanation uses the full row
// below it so long text never competes with the toolbar or clips at the card edge.
export function AdminTitleInfo({ label, info, children, actions }: TitleInfoProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const hasInfo = Boolean(info.trim());
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="flex min-w-0 max-w-full items-center gap-1">
        {children}
        {hasInfo && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 rounded-full text-muted-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-expanded:bg-primary/10 aria-expanded:text-primary max-sm:size-11 pointer-coarse:size-11"
            aria-label={`Informasi ${label}`}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(value => !value)}
            onKeyDown={event => {
              if (open && event.key === "Escape") {
                event.stopPropagation();
                setOpen(false);
              }
            }}
          >
            <Info aria-hidden="true" />
          </Button>
        )}
      </div>
      {hasInfo && (
        <p id={id} hidden={!open} className="mb-1 w-full wrap-anywhere border-s-2 border-primary/40 ps-3 text-sm leading-relaxed text-muted-foreground sm:order-last">
          <span className="block max-w-prose">{info}</span>
        </p>
      )}
      {actions}
    </div>
  );
}

// Separate buttons keep the form and its explanation independently operable.
// Keep the fields mounted while the panel is closed to preserve drafts.
export function AdminInfoPanel({ label, info, children, status, className }: Omit<TitleInfoProps, "actions"> & {
  status?: string;
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("min-w-0 rounded-xl border border-border px-4 py-1 sm:py-1.5 pointer-coarse:py-1", className)}>
      <AdminTitleInfo label={label} info={info}>
        <button
          type="button"
          className="flex min-h-9 min-w-0 items-center gap-2 rounded-md text-start font-semibold wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-sm:min-h-11 pointer-coarse:min-h-11"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(value => !value)}
        >
          <Triangle aria-hidden="true" className={cn("size-2.5 shrink-0 fill-current", open ? "rotate-180" : "rotate-90")} />
          <span>{label}{status}</span>
        </button>
      </AdminTitleInfo>
      <div id={id} hidden={!open} className="pb-2">{children}</div>
    </div>
  );
}
