import * as React from "react";
import { Card } from "@/src/components/ui/card";
import { cn } from "@/src/lib/utils";

export type KpiTone = "blue" | "emerald" | "purple" | "amber" | "rose";

const TONE_ICON_STYLES: Record<KpiTone, string> = {
  blue: "bg-status-info-bg text-status-info-fg border-status-info-border",
  emerald:
    "bg-status-success-bg text-status-success-fg border-status-success-border",
  purple:
    "bg-primary/10 text-primary border-primary/25",
  amber:
    "bg-status-warning-bg text-status-warning-fg border-status-warning-border",
  rose: "bg-status-danger-bg text-status-danger-fg border-status-danger-border",
};

export interface DashboardKpiCardProps {
  label: string;
  value: React.ReactNode;
  sublabel?: string;
  icon: React.ElementType;
  tone?: KpiTone;
  onClick?: () => void;
  className?: string;
}

export function DashboardKpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = "blue",
  onClick,
  className,
}: DashboardKpiCardProps) {
  return (
    <Card
      className={cn(
        "relative p-5 flex items-center justify-between gap-4 transition-all",
        onClick &&
          "cursor-pointer hover:border-primary/40 hover:shadow-sm active:scale-[0.99]",
        className,
      )}
    >
      {onClick && (
        <button type="button" onClick={onClick}
          className="absolute inset-0 cursor-pointer rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-label={`Buka ${label}`} />
      )}
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground wrap-anywhere">
          {label}
        </p>
        <p className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-foreground mt-1">
          {value}
        </p>
        {sublabel ? (
          <p className="text-[11px] text-muted-foreground mt-1 truncate">
            {sublabel}
          </p>
        ) : null}
      </div>
      <div
        className={cn(
          "size-10 rounded-xl border flex items-center justify-center shrink-0",
          TONE_ICON_STYLES[tone],
        )}
      >
        <Icon className="size-5" />
      </div>
    </Card>
  );
}
