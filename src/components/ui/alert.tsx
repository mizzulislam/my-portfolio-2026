import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/src/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-2xl border p-4 text-xs sm:text-sm flex items-start gap-3",
  {
    variants: {
      variant: {
        default: "bg-card text-foreground border-border/80",
        info: "bg-status-info-bg text-status-info-fg border-status-info-border",
        success:
          "bg-status-success-bg text-status-success-fg border-status-success-border",
        warning:
          "bg-status-warning-bg text-status-warning-fg border-status-warning-border",
        destructive:
          "bg-status-danger-bg text-status-danger-fg border-status-danger-border",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, ...props }, ref) => (
  <div
    ref={ref}
    role="alert"
    className={cn(alertVariants({ variant }), className)}
    {...props}
  />
));
Alert.displayName = "Alert";

export { Alert };
