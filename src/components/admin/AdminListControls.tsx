import { useId, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, Search, SlidersHorizontal, X, type LucideIcon } from "lucide-react";
import { PortalMenu } from "@/src/components/shared/portal-menu";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { cn } from "@/src/lib/utils";

export type OrderPosition = {
  index: number;
  total: number;
  move: (from: number, to: number) => void;
};

export function AdminOrderButtons({ label, index, total, move }: OrderPosition & { label: string }) {
  return <div className="flex shrink-0 items-center gap-1" role="group" aria-label={`${label}, posisi ${index + 1} dari ${total}`}>
    <span className="min-w-8 text-center text-xs tabular-nums text-muted-foreground">{index + 1}/{total}</span>
    {([-1, 1] as const).map(step => {
      const target = index + step;
      const Icon = step < 0 ? ArrowUp : ArrowDown;
      const direction = step < 0 ? "Naik" : "Turun";
      return <Button type="button" key={step} variant="outline" size="icon" className="size-10 pointer-coarse:size-11"
        disabled={target < 0 || target >= total} aria-label={`${direction} · ${label}`} title={direction}
        onClick={() => move(index, target)}>
        <Icon aria-hidden="true" />
      </Button>;
    })}
  </div>;
}

export type ListOption = { label: string; value: string };

export function matchesListSearch(query: string, ...values: Array<string | null | undefined>) {
  const needle = query.trim().normalize("NFKC").toLocaleLowerCase("id-ID");
  return !needle || values.some(value => value?.normalize("NFKC").toLocaleLowerCase("id-ID").includes(needle));
}

export function AdminListStatus({ loading, failed, name, hasData, retry }: {
  loading: boolean;
  failed: boolean;
  name: string;
  hasData: boolean;
  retry: () => void;
}) {
  if (loading) return <p role="status" className="text-sm text-muted-foreground">Memuat {name}…</p>;
  if (!failed) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3 text-sm">
      <span>Gagal memuat {name}.{hasData && " Data terakhir ditampilkan dalam mode baca saja."}</span>
      <Button type="button" variant="outline" onClick={retry}>Coba lagi</Button>
    </div>
  );
}

export function AdminListSearch({ label, value, onChange, placeholder, className }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className={cn("relative min-w-0 basis-full sm:basis-auto sm:flex-1", className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input ref={input} aria-label={label} placeholder={placeholder ?? label} value={value} onChange={(event) => onChange(event.target.value)} className="h-9 bg-muted/35 pl-9 pr-9" />
      {value && (
        <Button type="button" variant="ghost" size="table-action" aria-label={`Kosongkan pencarian · ${label}`} className="absolute right-0.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          onClick={() => { onChange(""); input.current?.focus(); }}>
          <X aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

export function AdminListDropdown({ label, summary, icon: Icon, active, className, children }: {
  label: string;
  summary: string;
  icon: LucideIcon;
  active?: boolean;
  className?: string;
  children: (select: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  const select = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div className={cn("inline-flex min-w-0 max-w-full", className)}>
      <Button ref={trigger} type="button" variant="outline"
        aria-label={`${label} · ${summary}`} aria-expanded={open} aria-controls={open ? id : undefined} aria-haspopup="dialog"
        title={summary}
        onClick={() => {
          setOpen(!open);
          if (!open) requestAnimationFrame(() => panel.current?.focus());
        }}
        className={cn("w-full min-w-0 px-3 font-medium", active && "border-primary/40 bg-primary/10 text-primary")}
      >
        <Icon aria-hidden="true" className="text-primary" />
        <span className="min-w-0 truncate">{summary}</span>
        <ChevronDown aria-hidden="true" className={cn("text-muted-foreground", open && "rotate-180")} />
      </Button>
      <PortalMenu open={open} onOpenChange={(next) => {
        if (!next && panel.current?.contains(document.activeElement)) trigger.current?.focus();
        setOpen(next);
      }} anchorRef={trigger} align="end" minWidth={224} matchAnchorWidth={false} className="admin-scrollbar w-[min(14rem,calc(100vw-1rem))]">
        <div ref={panel} id={id} role="dialog" aria-label={label} tabIndex={-1} className="outline-none">
          {children(select)}
        </div>
      </PortalMenu>
    </div>
  );
}

export function AdminListOptions({ label, options, value, onChange }: {
  label: string;
  options: readonly ListOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="space-y-0.5 p-1">
      <p className="px-2.5 py-1 text-xs font-semibold text-muted-foreground">{label}</p>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}
          className={cn("flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary",
            value === option.value ? "bg-primary/10 font-semibold text-primary" : "hover:bg-muted/60")}>
          <span className="min-w-0 [overflow-wrap:anywhere]">{option.label}</span>
          {value === option.value && <Check aria-hidden="true" className="size-4 shrink-0" />}
        </button>
      ))}
    </div>
  );
}

export function AdminListFilter({ label, heading, options, value, onChange, defaultValue = "all" }: {
  label: string;
  heading: string;
  options: readonly ListOption[];
  value: string;
  onChange: (value: string) => void;
  defaultValue?: string;
}) {
  const active = value !== defaultValue;
  const summary = active ? options.find((option) => option.value === value)?.label ?? "Filter" : "Filter";

  return (
    <AdminListDropdown label={label} summary={summary} icon={SlidersHorizontal} active={active} className="max-w-48">
      {(close) => <AdminListOptions label={heading} options={options} value={value} onChange={(next) => { onChange(next); close(); }} />}
    </AdminListDropdown>
  );
}
