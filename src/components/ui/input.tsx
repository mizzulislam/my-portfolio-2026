import * as React from "react";
import { cn } from "@/src/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, readOnly, disabled, onMouseDown, onFocus, ...props }, ref) => {
    const isNonEditable = Boolean(readOnly || disabled);
    return (
      <input
        type={type}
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
          "flex h-9 w-full rounded-xl border border-field-border bg-field-bg px-3 py-1.5 text-xs sm:text-sm text-foreground shadow-2xs transition-colors file:border-0 file:bg-transparent file:text-xs file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-100 aria-invalid:border-destructive aria-invalid:ring-destructive/20",
          isNonEditable &&
            "bg-muted/40 border-border/60 text-muted-foreground caret-transparent select-none cursor-not-allowed focus-visible:ring-0",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
