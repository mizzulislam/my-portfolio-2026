import { adminLabels } from "../../adminLabels";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Mail } from "lucide-react";
import { useMessages } from "../../../../hooks/useMessages";
import type { AdminBreadcrumbSubPage } from "../../AdminLayout";
import MessageToolbar from "./MessageToolbar";
import MessageDetail from "./MessageDetail";
import { ReplyModal } from "../../../ReplyModal";
import { toast } from "sonner";
import { messagesApi } from "@/src/lib/api/messages";
import {
  AdminConfirmModal,
  AdminEmptyState,
  AdminPageHeader,
} from "../../AdminSharedUI";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { Button } from "@/src/components/ui/button";
import { Card, CardFooter } from "@/src/components/ui/card";
import { Tooltip } from "@/src/components/ui/Tooltip";

export default function MessageManager({
  onDetailChange,
}: {
  onDetailChange?: (subPage: AdminBreadcrumbSubPage | null) => void;
}) {
  const {
    setMessages,
    isLoading, busy, loadFailed,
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
    totalCount,
    totalPages,
    paginatedMessages,
    allCurrentSelected,
    handleSelectAll,
    formatGmailDate,
    MESSAGES_PER_PAGE,
    setMessagesPerPage,
  } = useMessages();
  const origin = useRef<{ id: string; top: number } | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const openMessage = (msg: (typeof paginatedMessages)[number]) => {
    origin.current = { id: msg.id, top: window.scrollY };
    void handleOpenMessage(msg);
  };
  const detailId = selectedMessage?.id;
  useEffect(() => {
    if (detailId) {
      back.current?.focus();
      window.scrollTo(0, 0);
    } else if (!isLoading && origin.current) {
      const { id, top } = origin.current;
      origin.current = null;
      const row = document.getElementById("open-message-" + id);
      if (row) {
        window.scrollTo({ top, behavior: "instant" });
        row.focus({ preventScroll: true });
      } else {
        document.querySelector<HTMLInputElement>('input[aria-label="Cari pesan"]')?.focus();
      }
    }
  }, [detailId, isLoading]);
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    selection?: string[];
    onConfirm?: () => void;
  } | null>(null);

  const handleBackToInbox = useCallback(() => {
    setSelectedMessage(null);
  }, [setSelectedMessage]);

  useEffect(() => {
    if (!onDetailChange) return;
    if (selectedMessage) {
      onDetailChange({
        label: "Detail Pesan",
        onBack: handleBackToInbox,
      });
    } else {
      onDetailChange(null);
    }
  }, [selectedMessage, onDetailChange, handleBackToInbox]);

  useEffect(() => {
    return () => onDetailChange?.(null);
  }, [onDetailChange]);

  useEffect(() => {
    if (confirmModal?.selection && confirmModal.selection !== selectedIds) setConfirmModal(null);
  }, [confirmModal, selectedIds]);

  const triggerDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    setConfirmModal({
      isOpen: true,
      title: "Hapus Pesan Terpilih?",
      message: `Apakah Anda yakin ingin menghapus ${selectedIds.length} pesan terpilih secara permanen?`,
      selection: selectedIds,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {selectedMessage ? (
        <>
        <Button ref={back} variant="outline" className="self-start" onClick={handleBackToInbox}>
          <ChevronLeft aria-hidden="true" /> Kembali ke pesan
        </Button>
        <MessageDetail
          selectedMessage={selectedMessage}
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
                  fetchMessages();
                  toast.success("Pesan telah dihapus");
                } catch (err) {
                  console.error(err);
                  setSelectedMessage(null);
                  fetchMessages();
                  toast.error("Penghapusan tidak terkonfirmasi. Daftar pesan dimuat ulang.");
                }
                setConfirmModal(null);
              },
            });
          }}
          onReply={() => setIsReplyModalOpen(true)}
        />
        </>
      ) : (
        <>
          {/* Page Header */}
          <AdminPageHeader
            title={adminLabels.messages}
            subtitle="Pesan masuk dari formulir kontak web portofolio, tawaran kolaborasi, dan pertanyaan klien."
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
              onRefresh={fetchMessages}
              isLoading={busy}
            />

            {/* Message List */}
            <div className="divide-y divide-border/70">
              {isLoading ? (
                <p role="status" className="py-12 px-4 text-center text-muted-foreground">Memuat pesan…</p>
              ) : loadFailed ? (
                <div className="p-4" role="alert">
                  <AdminEmptyState icon={Mail} title="Gagal memuat pesan" description="Periksa koneksi lalu coba lagi." actionLabel="Coba lagi" onAction={fetchMessages} />
                </div>
              ) : paginatedMessages.length === 0 ? (
                <div className="py-12 px-4">
                  <AdminEmptyState
                    icon={Mail}
                    title={searchQuery || filterStatus !== "all" ? "Pesan tidak ditemukan" : "Belum ada pesan"}
                    actionLabel={searchQuery || filterStatus !== "all" ? "Hapus filter" : undefined}
                    onAction={() => { setSearchQuery(""); setFilterStatus("all"); }}
                    description={
                      searchQuery || filterStatus !== "all"
                        ? "Tidak ada pesan yang cocok dengan kriteria pencarian atau filter yang dipilih."
                        : "Kotak masuk Anda masih kosong. Pesan yang dikirim melalui formulir kontak akan muncul di sini."
                    }
                  />
                </div>
              ) : (
                paginatedMessages.map((msg) => (
                  <div
                    key={msg.id}
                    onClick={() => openMessage(msg)}
                    className={`group relative flex items-center gap-3 px-3 py-3.5 transition-colors cursor-pointer sm:gap-4 sm:px-5 ${
                      msg.is_read
                        ? "hover:bg-muted/40"
                        : "bg-primary/[0.04] hover:bg-primary/[0.08]"
                    }`}
                  >
                    <Checkbox
                      disabled={busy}
                      checked={selectedIds.includes(msg.id)}
                      onClick={(event) => event.stopPropagation()}
                      onCheckedChange={() => toggleSelect(msg.id)}
                      aria-label={`Pilih pesan dari ${msg.name}`}
                      className={`relative after:absolute after:-inset-2.5 ${selectedIds.includes(msg.id)
                        ? ""
                        : "transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100"}`}
                    />
                    <button
                      type="button"
                      onClick={event => { event.stopPropagation(); openMessage(msg); }}
                      id={`open-message-${msg.id}`}
                      aria-label={`Buka pesan dari ${msg.name} · ${msg.subject?.trim() || 'Pesan Tanpa Subjek'}${msg.is_read ? '' : ' · Belum dibaca'}`}
                      className={`text-left focus-visible:outline focus-visible:outline-ring cursor-pointer w-20 sm:w-28 md:w-48 shrink-0 truncate text-sm ${
                        !msg.is_read
                          ? "font-bold text-foreground"
                          : "font-medium text-muted-foreground"
                      }`}
                    >
                      {msg.name}
                    </button>
                    <div className="flex-1 min-w-0 overflow-hidden text-sm whitespace-nowrap text-ellipsis text-muted-foreground hidden sm:block">
                      <span
                        className={
                          !msg.is_read ? "text-foreground font-semibold" : ""
                        }
                      >
                        {msg.subject?.trim() || "Pesan Tanpa Subjek"} —{" "}
                      </span>
                      <span className="ml-1 opacity-85">{msg.message}</span>
                    </div>
                    <div className="flex-1 min-w-0 overflow-hidden text-sm whitespace-nowrap text-ellipsis text-muted-foreground sm:hidden">
                      <span>{msg.subject?.trim() || "Pesan Tanpa Subjek"} — {msg.message}</span>
                    </div>
                    <div title="Waktu Indonesia Barat" className="w-12 shrink-0 text-right sm:w-16 text-[11px] font-mono text-muted-foreground uppercase tracking-tighter tabular-nums">
                      {formatGmailDate(msg.created_at)}
                    </div>
                  </div>
                ))
              )}
            </div>

            {!isLoading && totalCount > 0 && (
              <CardFooter className="flex-wrap justify-between gap-x-4 gap-y-2 rounded-b-2xl border-t border-border/70 bg-muted/20 px-3 py-3.5 sm:px-6">
                <p aria-live="polite" className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                  {(currentPage - 1) * MESSAGES_PER_PAGE + 1}–{Math.min(currentPage * MESSAGES_PER_PAGE, totalCount)} dari {totalCount}
                </p>

                <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2 sm:gap-3">
                  {totalPages > 1 && (
                    <nav aria-label="Navigasi halaman pesan" className="flex max-w-full flex-wrap items-center justify-end gap-1">
                      <Tooltip label="Halaman sebelumnya" side="top">
                        <Button
                          type="button"
                          size="table-action"
                          variant="ghost"
                          aria-label="Halaman sebelumnya"
                          onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                          disabled={currentPage === 1}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <ChevronLeft aria-hidden="true" />
                        </Button>
                      </Tooltip>
                      {getPageNumbers(currentPage, totalPages).map((page, index) =>
                        page === "..." ? (
                          <span key={`ellipsis-${index}`} aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center text-xs text-muted-foreground">…</span>
                        ) : (
                          <Button
                            key={page}
                            type="button"
                            size="table-action"
                            variant="ghost"
                            aria-label={`Halaman ${page}`}
                            aria-current={currentPage === page ? "page" : undefined}
                            onClick={() => setCurrentPage(page)}
                            className="rounded-xl text-muted-foreground tabular-nums hover:text-foreground aria-[current=page]:bg-primary/15 aria-[current=page]:text-primary"
                          >
                            {page}
                          </Button>
                        ),
                      )}
                      <Tooltip label="Halaman berikutnya" side="top">
                        <Button
                          type="button"
                          size="table-action"
                          variant="ghost"
                          aria-label="Halaman berikutnya"
                          onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                          disabled={currentPage === totalPages}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <ChevronRight aria-hidden="true" />
                        </Button>
                      </Tooltip>
                    </nav>
                  )}

                  <Select value={String(MESSAGES_PER_PAGE)} onValueChange={(value) => setMessagesPerPage(Number(value))}>
                    <SelectTrigger aria-label="Jumlah baris per halaman" className="h-8 w-[76px] shrink-0 gap-1.5 border-input bg-card text-sm font-medium tabular-nums hover:bg-accent">
                      <SelectValue>{MESSAGES_PER_PAGE}</SelectValue>
                    </SelectTrigger>
                    <SelectContent side="top" align="end">
                      {[10, 20, 50, 100].map((size) => (
                        <SelectItem key={size} value={String(size)}>{size} baris</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
          subject={`Re: ${selectedMessage.subject?.trim() || "Pesan Tanpa Subjek"}`}
          onSuccess={() => {
            setIsReplyModalOpen(false);
          }}
        />
      )}
      <AdminConfirmModal
        isOpen={!!confirmModal?.isOpen && (!confirmModal.selection || confirmModal.selection === selectedIds)}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={() => {
          if (confirmModal?.selection) {
            setConfirmModal(null);
            void handleDeleteSelected(confirmModal.selection);
          } else {
            confirmModal?.onConfirm?.();
          }
        }}
        onCancel={() => setConfirmModal(null)}
      />
    </div>
  );
}

function getPageNumbers(currentPage: number, totalPages: number): (number | "...")[] {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const filtered = pages.filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1,
  );
  const result: (number | "...")[] = [];
  filtered.forEach((p, i) => {
    if (i > 0 && p - filtered[i - 1] > 1) result.push("...");
    result.push(p);
  });
  return result;
}
