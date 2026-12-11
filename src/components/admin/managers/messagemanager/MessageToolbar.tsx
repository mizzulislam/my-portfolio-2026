import { motion, AnimatePresence } from "motion/react";
import {
  Trash2,
  MailOpen,
  Mail,
  ChevronLeft,
} from "lucide-react";
import { AdminListFilter, AdminListSearch } from "../../AdminListControls";
import { AdminCheckbox } from "../../AdminSharedUI";
import { Tooltip } from "@/src/components/ui/Tooltip";

interface MessageToolbarProps {
  allCurrentSelected: boolean;
  handleSelectAll: (e: any) => void;
  selectedIds: string[];
  handleDeleteSelected: () => void;
  selectedHasUnread: boolean;
  handleToggleMarkSelected: () => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filterStatus: "all" | "unread" | "read";
  setFilterStatus: (val: "all" | "unread" | "read") => void;
  totalFiltered: number;
  currentPage: number;
  setCurrentPage: (val: number | ((p: number) => number)) => void;
  totalPages: number;
  MESSAGES_PER_PAGE: number;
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
  totalFiltered,
  currentPage,
  setCurrentPage,
  totalPages,
  MESSAGES_PER_PAGE,
}: MessageToolbarProps) {
  return (
    <div className="relative z-30 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between border-b border-border/70 bg-muted/20 px-5 py-3.5 rounded-t-2xl">
      {/* Left: Checkbox + bulk actions */}
      <div className="flex items-center gap-3">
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

      {/* Right: Search + Filter + Compact Range/Arrows */}
      <div className="flex items-center gap-2 flex-wrap justify-end">
        <AdminListSearch label="Search messages" placeholder="Search messages…" value={searchQuery} onChange={setSearchQuery} className="sm:min-w-40" />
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

        <span className="text-[11px] text-muted-foreground font-mono px-1.5 whitespace-nowrap hidden sm:inline-block tabular-nums">
          {totalFiltered === 0
            ? "0-0 of 0"
            : `${(currentPage - 1) * MESSAGES_PER_PAGE + 1}-${Math.min(
                currentPage * MESSAGES_PER_PAGE,
                totalFiltered,
              )} of ${totalFiltered}`}
        </span>

        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <Tooltip label="Previous" side="top">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                aria-label="Previous"
                className="size-8 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-all cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>
            </Tooltip>
            <Tooltip label="Next" side="top">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                aria-label="Next"
                className="size-8 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-all cursor-pointer"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </Tooltip>
          </div>
        )}
      </div>
    </div>
  );
}
