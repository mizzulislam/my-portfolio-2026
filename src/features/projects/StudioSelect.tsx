import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { cn } from "@/src/lib/utils";

const AUTO_SENTINEL = "__auto__";

export interface StudioSelectOption {
  value: string;
  label: string;
}

export function StudioSelect({
  value,
  onChange,
  options,
  ariaLabel,
  placeholder,
  className,
  contentClassName,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  options: StudioSelectOption[];
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
  contentClassName?: string;
  disabled?: boolean;
}) {
  const safeValue = value === "" ? AUTO_SENTINEL : value;

  return (
    <Select
      value={safeValue}
      onValueChange={(next) => onChange(next === AUTO_SENTINEL ? "" : next)}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className={cn(
          "h-7 min-w-0 w-full rounded-md border border-border/70 bg-muted/50 px-2 py-0 text-[11px] sm:text-[11px] font-medium text-foreground shadow-none hover:border-border focus:ring-1 focus:ring-primary/50 [&_svg]:size-3 [&_svg]:opacity-70",
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={cn("z-[160] min-w-[120px] rounded-lg border border-border bg-popover/95 backdrop-blur-md", contentClassName)}>
        {options.map((opt) => {
          const itemValue = opt.value === "" ? AUTO_SENTINEL : opt.value;
          return (
            <SelectItem
              key={`${opt.label}-${itemValue}`}
              value={itemValue}
              className="rounded-md py-1.5 pr-2 pl-7 text-[11px] sm:text-[11px]"
            >
              {opt.label}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
