import * as React from "react";
import { SearchIcon, XIcon } from "lucide-react";
import { Input } from "@/src/components/ui/input";
import { cn } from "@/src/lib/utils";

export interface SearchInputProps
  extends Omit<React.ComponentProps<typeof Input>, "type"> {
  onClear?: () => void;
}

export function SearchInput({
  value,
  onClear,
  className,
  placeholder = "Cari data...",
  ...props
}: SearchInputProps) {
  const hasValue = typeof value === "string" ? value.length > 0 : Boolean(value);

  return (
    <div className={cn("relative w-full", className)}>
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
      <Input
        type="search"
        value={value}
        placeholder={placeholder}
        className={cn("pl-9", hasValue && onClear ? "pr-8" : "")}
        {...props}
      />
      {hasValue && onClear ? (
        <button
          type="button"
          onClick={onClear}
          aria-label="Bersihkan pencarian"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex size-5 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 cursor-pointer"
        >
          <XIcon className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
