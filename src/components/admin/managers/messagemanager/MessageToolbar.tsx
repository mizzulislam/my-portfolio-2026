import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Trash2,
  Check,
  ChevronDown,
  MailOpen,
  Mail,
  ChevronLeft,
  ListFilter,
  Search,
} from "lucide-react";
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
  const [isFilterOpen, setIsFilterOpen] = useState(false);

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
        <div className="relative">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 bg-background border border-border rounded-xl pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all w-44 sm:w-52"
          />
        </div>

        <div className="relative z-40">
          <button
            type="button"
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className={`h-9 flex items-center gap-1.5 px-3 rounded-xl border text-[11px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              filterStatus !== "all"
                ? "bg-primary/10 border-primary/35 text-primary"
                : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted/50"
            }`}
          >
            <ListFilter size={13} />
            <span>
              {filterStatus === "all" ? "All" : filterStatus === "unread" ? "Unread" : "Read"}
            </span>
            <ChevronDown
              size={12}
              className={`transition-transform ${isFilterOpen ? "rotate-180" : ""}`}
            />
          </button>

          <AnimatePresence>
            {isFilterOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 6 }}
                className="absolute right-0 mt-2 w-40 bg-popover border border-border rounded-xl shadow-xl overflow-hidden py-1 z-50"
              >
                {(["all", "unread", "read"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setFilterStatus(opt);
                      setIsFilterOpen(false);
                    }}
                    className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-all cursor-pointer ${
                      filterStatus === opt
                        ? "text-primary bg-primary/10 font-bold"
                        : "text-foreground hover:bg-muted/60 font-medium"
                    }`}
                  >
                    <span>
                      {opt === "all"
                        ? "All Messages"
                        : opt === "unread"
                          ? "Unread Only"
                          : "Read Only"}
                    </span>
                    {filterStatus === opt && <Check size={12} />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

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
