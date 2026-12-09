import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { RefreshCw, ChevronLeft, Mail, ChevronDown, Check } from "lucide-react";
import { useMessages } from "../../../../hooks/useMessages";
import MessageToolbar from "./MessageToolbar";
import MessageDetail from "./MessageDetail";
import { ReplyModal } from "../../../ReplyModal";
import { toast } from "sonner";
import { messagesApi } from "@/src/lib/api/messages";
import {
  AdminConfirmModal,
  AdminEmptyState,
  AdminCheckbox,
  AdminPageHeader,
} from "../../AdminSharedUI";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { Button } from "@/src/components/ui/button";
import { Card, CardFooter } from "@/src/components/ui/card";

export default function MessageManager() {
  const {
    setMessages,
    isLoading,
    selectedMessage,
    setSelectedMessage,
    selectedIds,
    searchQuery,
    setSearchQuery,
    filterStatus,
    setFilterStatus,
    currentPage,
    setCurrentPage,
    fetchMessages,
    handleOpenMessage,
    handleDeleteSelected,
    selectedHasUnread,
    handleToggleMarkSelected,
    toggleSelect,
    filteredMessages,
    totalPages,
    paginatedMessages,
    allCurrentSelected,
    handleSelectAll,
    formatGmailDate,
    MESSAGES_PER_PAGE,
    setMessagesPerPage,
  } = useMessages();
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
  const [isPageSizeOpen, setIsPageSizeOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const triggerDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    setConfirmModal({
      isOpen: true,
      title: "Hapus Pesan Terpilih?",
      message: `Apakah Anda yakin ingin menghapus ${selectedIds.length} pesan terpilih secara permanen?`,
      onConfirm: async () => {
        await handleDeleteSelected();
        setConfirmModal(null);
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {selectedMessage ? (
        <MessageDetail
          selectedMessage={selectedMessage}
          onBack={() => setSelectedMessage(null)}
          onDelete={(id) => {
            setConfirmModal({
              isOpen: true,
              title: "Hapus Pesan?",
              message: "Apakah Anda yakin ingin menghapus pesan ini secara permanen?",
              onConfirm: async () => {
                try {
                  await messagesApi.delete(id);
                  setMessages((prev) => prev.filter((m) => m.id !== id));
                  setSelectedMessage(null);
                  toast.success("Pesan telah dihapus");
                } catch (err) {
                  console.error(err);
                  toast.error("Gagal menghapus pesan");
                }
                setConfirmModal(null);
              },
            });
          }}
          onReply={() => setIsReplyModalOpen(true)}
        />
      ) : (
        <>
          {/* Page Header */}
          <AdminPageHeader
            title="Inquiries & Messages"
            subtitle="Pesan masuk dari formulir kontak web portofolio, tawaran kolaborasi, dan pertanyaan klien."
            actions={
              <Tooltip label="Refresh Pesan" side="bottom">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={fetchMessages}
                  disabled={isLoading}
                  aria-label="Refresh Pesan"
                >
                  <RefreshCw className={isLoading ? "animate-spin" : ""} />
                </Button>
              </Tooltip>
            }
          />

          {/* Unified Card: Toolbar + Message List + Pagination Footer */}
          <Card className="overflow-visible">
            <MessageToolbar
              allCurrentSelected={allCurrentSelected}
              handleSelectAll={handleSelectAll}
              selectedIds={selectedIds}
              handleDeleteSelected={triggerDeleteSelected}
              selectedHasUnread={selectedHasUnread}
              handleToggleMarkSelected={handleToggleMarkSelected}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
              totalFiltered={filteredMessages.length}
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
              totalPages={totalPages}
              MESSAGES_PER_PAGE={MESSAGES_PER_PAGE}
            />

            {/* Message List */}
            <div className="divide-y divide-border/70">
              {paginatedMessages.length === 0 ? (
                <div className="py-12 px-4">
                  <AdminEmptyState
                    icon={Mail}
                    title="Tidak Ada Pesan"
                    description={
                      searchQuery || filterStatus !== "all"
                        ? "Tidak ada pesan yang cocok dengan kriteria pencarian atau filter yang dipilih."
                        : "Kotak masuk Anda masih kosong. Pesan yang dikirim melalui formulir kontak akan muncul di sini."
                    }
                  />
                </div>
              ) : (
                paginatedMessages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    onClick={() => handleOpenMessage(msg)}
                    className={`group relative flex items-center gap-4 px-5 py-3.5 transition-colors cursor-pointer ${
                      msg.is_read
                        ? "hover:bg-muted/40"
                        : "bg-primary/[0.04] hover:bg-primary/[0.08]"
                    }`}
                  >
                    <div
                      onClick={(e) => toggleSelect(msg.id!, e)}
                      className={`shrink-0 transition-opacity duration-200 ${
                        selectedIds.includes(msg.id!)
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      <AdminCheckbox
                        checked={selectedIds.includes(msg.id!)}
                        onChange={() => {}}
                      />
                    </div>
                    <div
                      className={`w-28 md:w-48 shrink-0 truncate text-sm ${
                        !msg.is_read
                          ? "font-bold text-foreground"
                          : "font-medium text-muted-foreground"
                      }`}
                    >
                      {msg.name}
                    </div>
                    <div className="flex-1 min-w-0 overflow-hidden text-sm whitespace-nowrap text-ellipsis text-muted-foreground hidden sm:block">
                      <span
                        className={
                          !msg.is_read ? "text-foreground font-semibold" : ""
                        }
                      >
                        Pesan Baru —{" "}
                      </span>
                      <span className="ml-1 opacity-85">{msg.message}</span>
                    </div>
                    <div className="flex-1 min-w-0 overflow-hidden text-sm whitespace-nowrap text-ellipsis text-muted-foreground sm:hidden">
                      <span>{msg.message}</span>
                    </div>
                    <div className="w-16 shrink-0 text-right text-[11px] font-mono text-muted-foreground uppercase tracking-tighter tabular-nums">
                      {formatGmailDate(msg.created_at)}
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer: Pagination + Rows per page */}
            {filteredMessages.length > 0 && (
              <CardFooter className="border-t border-border/70 px-5 py-3.5 bg-muted/15 flex flex-wrap items-center justify-between gap-3 rounded-b-2xl">
                <div className="text-[11px] text-muted-foreground tabular-nums">
                  Menampilkan{" "}
                  <span className="font-semibold text-foreground">
                    {(currentPage - 1) * MESSAGES_PER_PAGE + 1}–
                    {Math.min(currentPage * MESSAGES_PER_PAGE, filteredMessages.length)}
                  </span>{" "}
                  dari{" "}
                  <span className="font-semibold text-foreground">
                    {filteredMessages.length}
                  </span>{" "}
                  pesan
                </div>

                <div className="flex flex-wrap items-center gap-3 ml-auto">
                  {totalPages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                        className="h-8 px-2.5 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-35 disabled:cursor-not-allowed text-[10px] font-bold uppercase tracking-wider transition-all hidden sm:inline-flex items-center cursor-pointer"
                      >
                        First
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="size-8 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center transition-all cursor-pointer"
                      >
                        <ChevronLeft size={14} />
                      </button>

                      <div className="flex items-center gap-1">
                        {getPageNumbers(currentPage, totalPages).map((p, i) =>
                          p === "..." ? (
                            <span
                              key={`dot-${i}`}
                              className="px-1.5 text-muted-foreground text-xs"
                            >
                              …
                            </span>
                          ) : (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setCurrentPage(p as number)}
                              className={`size-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                currentPage === p
                                  ? "bg-primary text-primary-foreground shadow-sm"
                                  : "bg-background border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
                              }`}
                            >
                              {p}
                            </button>
                          ),
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={currentPage === totalPages}
                        className="size-8 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center transition-all cursor-pointer"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="m9 18 6-6-6-6" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentPage(totalPages)}
                        disabled={currentPage === totalPages}
                        className="h-8 px-2.5 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-35 disabled:cursor-not-allowed text-[10px] font-bold uppercase tracking-wider transition-all hidden sm:inline-flex items-center cursor-pointer"
                      >
                        Last
                      </button>
                    </div>
                  )}

                  {/* Rows per page selector */}
                  <div className="relative z-40">
                    <Tooltip label="Jumlah baris per halaman" side="top">
                      <button
                        type="button"
                        onClick={() => setIsPageSizeOpen((prev) => !prev)}
                        className="h-8 px-3 rounded-lg bg-background border border-border text-foreground hover:bg-muted/60 text-[11px] font-semibold tabular-nums inline-flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <span>{MESSAGES_PER_PAGE} baris</span>
                        <ChevronDown
                          size={12}
                          className={`text-muted-foreground transition-transform ${
                            isPageSizeOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </Tooltip>

                    <AnimatePresence>
                      {isPageSizeOpen && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: 6 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: 6 }}
                          className="absolute right-0 bottom-full mb-2 w-28 bg-popover border border-border rounded-xl shadow-xl overflow-hidden py-1 z-50"
                        >
                          {([10, 20, 50, 100] as const).map((size) => (
                            <button
                              key={size}
                              type="button"
                              onClick={() => {
                                setMessagesPerPage(size);
                                setIsPageSizeOpen(false);
                              }}
                              className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-all cursor-pointer ${
                                MESSAGES_PER_PAGE === size
                                  ? "text-primary bg-primary/10 font-bold"
                                  : "text-foreground hover:bg-muted/60 font-medium"
                              }`}
                            >
                              <span className="tabular-nums">{size} baris</span>
                              {MESSAGES_PER_PAGE === size && <Check size={12} />}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </CardFooter>
            )}
          </Card>
        </>
      )}

      {selectedMessage && isReplyModalOpen && (
        <ReplyModal
          isOpen={isReplyModalOpen}
          onClose={() => setIsReplyModalOpen(false)}
          recipientEmail={selectedMessage.email as string}
          subject="Balasan Untuk Pesan Anda"
          onSuccess={() => {
            setIsReplyModalOpen(false);
            toast.success(`Email berhasil dikirim ke ${selectedMessage.name}`);
          }}
        />
      )}
      <AdminConfirmModal
        isOpen={confirmModal?.isOpen || false}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />
    </div>
  );
}

function getPageNumbers(currentPage: number, totalPages: number): (number | string)[] {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const filtered = pages.filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1,
  );
  const result: (number | string)[] = [];
  filtered.forEach((p, i) => {
    if (i > 0 && p - filtered[i - 1] > 1) result.push("...");
    result.push(p);
  });
  return result;
}
