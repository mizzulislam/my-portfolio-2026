import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { cn } from "@/src/lib/utils";

export function Spinner({
  className,
  ...props
}: React.SVGProps<SVGSVGElement>) {
  return (
    <Loader2Icon
      className={cn("size-4 animate-spin shrink-0", className)}
      {...props}
    />
  );
}

export function Empty({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ElementType;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-12 px-6 gap-2",
        className,
      )}
    >
      {Icon && (
        <div className="size-11 rounded-2xl border border-border/80 bg-muted/40 flex items-center justify-center text-muted-foreground mb-1">
          <Icon className="size-5" />
        </div>
      )}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description && (
        <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
