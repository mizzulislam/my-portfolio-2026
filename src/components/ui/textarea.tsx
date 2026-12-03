import * as React from "react";
import { cn } from "@/src/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, readOnly, disabled, onMouseDown, onFocus, ...props }, ref) => {
  const isNonEditable = Boolean(readOnly || disabled);
  return (
    <textarea
      readOnly={readOnly}
      disabled={disabled}
      onMouseDown={(e) => {
        if (isNonEditable) e.preventDefault();
        onMouseDown?.(e);
      }}
      onFocus={(e) => {
        if (isNonEditable) e.currentTarget.blur();
        onFocus?.(e);
      }}
      className={cn(
        "flex min-h-[84px] w-full rounded-xl border border-field-border bg-field-bg px-3 py-2 text-xs sm:text-sm text-foreground shadow-2xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-100 aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        isNonEditable &&
          "bg-muted/40 border-border/60 text-muted-foreground caret-transparent select-none cursor-not-allowed focus-visible:ring-0",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
