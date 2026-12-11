import { ArrowDownAZ, ArrowUpAZ } from "lucide-react";
import { Separator } from "@/src/components/ui/separator";
import { AdminListDropdown, AdminListOptions, type ListOption } from "./AdminListControls";

export type SortOption = ListOption;

export interface AdminSortDropdownProps {
  options: SortOption[];
  sortBy: string;
  onSortByChange: (value: string) => void;
  sortOrder: "asc" | "desc";
  onSortOrderChange: (order: "asc" | "desc") => void;
  className?: string;
}

const directions = [
  { label: "Menaik (A–Z / Terlama)", value: "asc" },
  { label: "Menurun (Z–A / Terbaru)", value: "desc" },
] as const;

export function AdminSortDropdown({ options, sortBy, onSortByChange, sortOrder, onSortOrderChange, className }: AdminSortDropdownProps) {
  const summary = options.find((option) => option.value === sortBy)?.label ?? "Urutkan";

  return (
    <AdminListDropdown label="Urutkan daftar" summary={summary} icon={sortOrder === "asc" ? ArrowDownAZ : ArrowUpAZ} className={className}>
      {(close) => (
        <>
          <AdminListOptions label="Urutkan berdasarkan" options={options} value={sortBy} onChange={(value) => { onSortByChange(value); close(); }} />
          <Separator className="my-1" />
          <AdminListOptions label="Arah urutan" options={directions} value={sortOrder} onChange={(value) => { onSortOrderChange(value === "desc" ? "desc" : "asc"); close(); }} />
        </>
      )}
    </AdminListDropdown>
  );
}

export default AdminSortDropdown;
