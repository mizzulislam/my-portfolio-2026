import * as React from "react";
import { cn } from "@/src/lib/utils";
import { Label } from "@/src/components/ui/label";

function FieldGroup({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-4", className)} {...props} />;
}

function Field({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  "data-invalid"?: boolean;
  "data-disabled"?: boolean;
}) {
  return (
    <div
      className={cn("group flex flex-col gap-1.5 min-w-0", className)}
      {...props}
    />
  );
}

interface FieldLabelProps
  extends React.ComponentPropsWithoutRef<typeof Label> {
  required?: boolean;
}

function FieldLabel({
  className,
  required,
  children,
  ...props
}: FieldLabelProps) {
  return (
    <Label
      className={cn(
        "text-xs font-medium text-foreground group-data-[invalid=true]:text-destructive",
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <span className="text-destructive ml-1" aria-hidden="true">
          *
        </span>
      )}
    </Label>
  );
}

function FieldDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "text-[11px] text-muted-foreground leading-normal group-data-[invalid=true]:text-destructive",
        className,
      )}
      {...props}
    />
  );
}

export { FieldGroup, Field, FieldLabel, FieldDescription };
