import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import { MOTION_CLASSES } from "@/src/lib/motion-tokens";
import { cn } from "@/src/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-[100] bg-black/60 dark:bg-black/75 backdrop-blur-xs",
      MOTION_CLASSES.dialogOverlay,
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { overlayClassName?: string }
>(({ className, children, overlayClassName, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay className={overlayClassName} />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed left-1/2 top-1/2 z-[101] grid w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border border-border/80 bg-background p-4 sm:p-6 shadow-2xl max-h-[90dvh] sm:max-h-[90vh] overflow-y-auto overflow-x-hidden scroll-smooth [&>*]:min-w-0 no-scrollbar",
        MOTION_CLASSES.dialogContent,
        className,
      )}
      onPointerDownOutside={(e) => {
        const target = e.target as HTMLElement | null;
        if (
          target?.closest?.(
            "[data-portal-menu], [data-radix-portal], [data-radix-popper-content-wrapper]",
          )
        ) {
          e.preventDefault();
        }
        props.onPointerDownOutside?.(e);
      }}
      onInteractOutside={(e) => {
        const target = e.target as HTMLElement | null;
        if (
          target?.closest?.(
            "[data-portal-menu], [data-radix-portal], [data-radix-popper-content-wrapper]",
          )
        ) {
          e.preventDefault();
        }
        props.onInteractOutside?.(e);
      }}
      {...props}
    >
      {children}
    </DialogPrimitive.Content>
  </DialogPortal>
));
DialogContent.displayName = DialogPrimitive.Content.displayName;

interface DialogHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  hideCloseButton?: boolean;
}

function DialogHeader({
  className,
  children,
  hideCloseButton = false,
  ...props
}: DialogHeaderProps) {
  return (
    <div
      className={cn(
        "sticky -top-4 sm:-top-6 z-30 -mt-4 -mx-4 sm:-mt-6 sm:-mx-6 px-4 py-3 sm:px-6 sm:py-4 bg-background border-b border-border/70 flex items-center justify-between gap-4 shadow-2xs",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col gap-1 min-w-0 flex-1 text-left">
        {children}
      </div>
      {!hideCloseButton && (
        <DialogPrimitive.Close className="shrink-0 self-center inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-all duration-150 hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/30 border border-input focus:outline-none focus-visible:ring-1 focus-visible:ring-ring/45 cursor-pointer bg-card">
          <XIcon className="size-4" />
          <span className="sr-only">Tutup</span>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-3 border-t border-border/70",
        className,
      )}
      {...props}
    />
  );
}

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-base sm:text-lg font-bold leading-tight tracking-tight text-foreground",
      className,
    )}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-xs sm:text-sm text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
