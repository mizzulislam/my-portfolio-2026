import { motion, AnimatePresence } from "motion/react";
import {
  Trash2,
  MailOpen,
  Mail,
  RefreshCw,
} from "lucide-react";
import { AdminListFilter, AdminListSearch } from "../../AdminListControls";
import { AdminCheckbox } from "../../AdminSharedUI";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { Button } from "@/src/components/ui/button";

interface MessageToolbarProps {
  allCurrentSelected: boolean;
  handleSelectAll: (checked: boolean) => void;
  selectedIds: string[];
  handleDeleteSelected: () => void;
  selectedHasUnread: boolean;
  handleToggleMarkSelected: () => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filterStatus: "all" | "unread" | "read";
  setFilterStatus: (val: "all" | "unread" | "read") => void;
  onRefresh: () => void;
  isLoading: boolean;
}

export default function MessageToolbar({
  allCurrentSelected,
  handleSelectAll,
  selectedIds,
  handleDeleteSelected,
  selectedHasUnread,
  handleToggleMarkSelected,
  searchQuery,
  setSearchQuery,
  filterStatus,
  setFilterStatus,
  onRefresh,
  isLoading,
}: MessageToolbarProps) {
  return (
    <div role="group" aria-label="Toolbar pesan" className="relative z-30 flex flex-col gap-3 rounded-t-2xl border-b border-border/70 bg-muted/20 px-3 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
      {/* Left: Checkbox + bulk actions */}
      <div className="flex shrink-0 items-center gap-3">
        <AdminCheckbox
          checked={allCurrentSelected}
          onChange={handleSelectAll}
          label={
            <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold group-hover:text-foreground transition-colors">
              {selectedIds.length > 0 ? `${selectedIds.length} selected` : "Select all"}
            </span>
          }
        />

        <AnimatePresence>
          {selectedIds.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              className="flex items-center gap-1.5"
            >
              <div className="w-px h-4 bg-border mx-1" />
              <Tooltip label="Delete Selected" side="top">
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  aria-label="Delete Selected"
                  className="p-2 rounded-lg bg-destructive/10 border border-destructive/25 text-destructive hover:bg-destructive/20 transition-all cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </Tooltip>
              <Tooltip label={selectedHasUnread ? "Mark as Read" : "Mark as Unread"} side="top">
                <button
                  type="button"
                  onClick={handleToggleMarkSelected}
                  aria-label={selectedHasUnread ? "Mark as Read" : "Mark as Unread"}
                  className="p-2 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer"
                >
                  {selectedHasUnread ? <MailOpen size={15} /> : <Mail size={15} />}
                </button>
              </Tooltip>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
        <AdminListSearch label="Search messages" placeholder="Search messages…" value={searchQuery} onChange={setSearchQuery} className="sm:min-w-40 lg:w-64" />
        <AdminListFilter
          label="Filter messages"
          heading="Status pesan"
          options={[
            { value: "all", label: "Semua pesan" },
            { value: "unread", label: "Belum dibaca" },
            { value: "read", label: "Sudah dibaca" },
          ]}
          value={filterStatus}
          onChange={(next) => setFilterStatus(next === "read" || next === "unread" ? next : "all")}
        />

        <Tooltip label="Refresh Pesan" side="bottom">
          <Button type="button" variant="outline" size="icon" className="shrink-0 bg-muted/35"
            onClick={onRefresh} disabled={isLoading} aria-label="Refresh Pesan" aria-busy={isLoading}>
            <RefreshCw aria-hidden="true" className={isLoading ? "motion-safe:animate-spin" : undefined} />
          </Button>
        </Tooltip>
      </div>
    </div>
  );
}
