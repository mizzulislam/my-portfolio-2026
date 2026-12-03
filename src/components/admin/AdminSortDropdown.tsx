import React, { useState, useRef } from "react";
import { ArrowUpDown, Check, ChevronDown } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Separator } from "@/src/components/ui/separator";
import { PortalMenu } from "@/src/components/shared/portal-menu";
import { cn } from "@/src/lib/utils";

export interface SortOption {
  label: string;
  value: string;
}

export interface AdminSortDropdownProps {
  options: SortOption[];
  sortBy: string;
  onSortByChange: (value: string) => void;
  sortOrder: "asc" | "desc";
  onSortOrderChange: (order: "asc" | "desc") => void;
  className?: string;
}

export function AdminSortDropdown({
  options,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  className = "",
}: AdminSortDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const activeOption = options.find((opt) => opt.value === sortBy);
  const activeLabel = activeOption ? activeOption.label : "Default";

  return (
    <div className={cn("inline-flex", className)}>
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        onClick={() => setIsOpen((prev) => !prev)}
        className="gap-2 text-xs font-semibold"
      >
        <ArrowUpDown className="size-3.5 text-primary shrink-0" />
        <span>
          Urutkan: <strong className="text-foreground">{activeLabel}</strong> (
          {sortOrder === "asc" ? "A-Z / Lama" : "Z-A / Baru"})
        </span>
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </Button>

      <PortalMenu
        open={isOpen}
        onOpenChange={setIsOpen}
        anchorRef={triggerRef}
        align="end"
        minWidth={220}
      >
        <div className="flex flex-col gap-1 p-0.5">
          <span className="text-[11px] font-semibold text-muted-foreground px-2.5 py-1">
            Kriteria Pengurutan
          </span>

          <div className="flex flex-col gap-0.5">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onSortByChange(option.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full text-left px-3 py-2 text-xs font-medium rounded-xl transition-colors flex items-center justify-between cursor-pointer",
                  sortBy === option.value
                    ? "text-primary bg-primary/10 font-semibold"
                    : "text-foreground hover:bg-muted/60",
                )}
              >
                <span>{option.label}</span>
                {sortBy === option.value && (
                  <Check className="size-3.5 text-primary shrink-0 ml-2" />
                )}
              </button>
            ))}
          </div>

          <Separator className="my-1" />

          <span className="text-[11px] font-semibold text-muted-foreground px-2.5 py-1">
            Arah Urutan
          </span>

          <div className="flex flex-col gap-0.5">
            {[
              { label: "Menaik (A-Z / Terlama)", value: "asc" },
              { label: "Menurun (Z-A / Terbaru)", value: "desc" },
            ].map((dir) => (
              <button
                key={dir.value}
                type="button"
                onClick={() => {
                  onSortOrderChange(dir.value as "asc" | "desc");
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full text-left px-3 py-2 text-xs font-medium rounded-xl transition-colors flex items-center justify-between cursor-pointer",
                  sortOrder === dir.value
                    ? "text-primary bg-primary/10 font-semibold"
                    : "text-foreground hover:bg-muted/60",
                )}
              >
                <span>{dir.label}</span>
                {sortOrder === dir.value && (
                  <Check className="size-3.5 text-primary shrink-0 ml-2" />
                )}
              </button>
            ))}
          </div>
        </div>
      </PortalMenu>
    </div>
  );
}

export default AdminSortDropdown;
