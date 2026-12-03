import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      richColors
      closeButton
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast:
            "rounded-2xl border border-border/80 bg-card text-card-foreground shadow-xl font-sans text-xs sm:text-sm",
          description: "text-xs text-muted-foreground",
          actionButton:
            "bg-primary text-primary-foreground rounded-xl text-xs font-semibold",
          cancelButton:
            "bg-muted text-muted-foreground rounded-xl text-xs font-semibold",
        },
      }}
      {...props}
    />
  );
}
