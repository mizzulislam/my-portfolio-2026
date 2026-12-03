import React, { useState } from "react";
import { motion } from "motion/react";
import { RefreshCw, ChevronLeft, Mail } from "lucide-react";
import { useMessages } from "../../../../hooks/useMessages";
import MessageToolbar from "./MessageToolbar";
import MessageDetail from "./MessageDetail";
import { ReplyModal } from "../../../ReplyModal";
import { toast } from "sonner";
import { messagesApi } from "@/src/lib/api/messages";
import { AdminConfirmModal, AdminEmptyState, AdminCheckbox, AdminPageHeader } from "../../AdminSharedUI";

export default function MessageManager() {
  const {
    messages, setMessages, isLoading, selectedMessage, setSelectedMessage, selectedIds,
    searchQuery, setSearchQuery, filterStatus, setFilterStatus, currentPage, setCurrentPage,
    fetchMessages, handleOpenMessage, handleDeleteSelected, selectedHasUnread,
    handleToggleMarkSelected, toggleSelect, filteredMessages, totalPages,
    paginatedMessages, allCurrentSelected, handleSelectAll, unreadCount,
    formatGmailDate, MESSAGES_PER_PAGE
  } = useMessages();
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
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
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* JIKA ADA PESAN TERPILIH, TAMPILKAN DETAIL */}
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
                  // 1. Eksekusi hapus di API
                  await messagesApi.delete(id);
                  // 2. Jika berhasil, update state lokal
                  setMessages((prev) => prev.filter((m) => m.id !== id));
                  setSelectedMessage(null);
                  toast.success("Pesan telah dihapus");
                } catch (err) {
                  // 3. Jika gagal, err akan ditangkap di sini
                  console.error(err);
                  toast.error("Gagal menghapus pesan");
                }
                setConfirmModal(null);
              }
            });
          }}
          onReply={() => setIsReplyModalOpen(true)}
        />
      ) : (
        /* JIKA TIDAK ADA PESAN TERPILIH, TAMPILKAN LIST (KODE INBOX KAMU) */
        <>
          {/* ── Page Header ── */}
          <AdminPageHeader
            title="Inquiries & Messages"
            subtitle="Pesan masuk dari formulir kontak web portofolio, tawaran kolaborasi, dan pertanyaan klien."
            icon={Mail}
            actions={
              <button
                onClick={fetchMessages}
                className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                title="Refresh Pesan"
              >
                <RefreshCw
                  size={18}
                  className={isLoading ? "animate-spin text-blue-400" : ""}
                />
              </button>
            }
          />

          {/* Toolbar */}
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
          <div className="bg-slate-900/40 border border-white/5 rounded-4xl overflow-hidden backdrop-blur-md divide-y divide-white/5 z-0">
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
                  className={`group relative flex items-center gap-4 px-5 py-3 transition-all cursor-pointer border-b border-white/5 ${msg.is_read ? "opacity-80" : "bg-blue-500/5 hover:bg-blue-500/10"}`}
                >
                  <div
                    onClick={(e) => toggleSelect(msg.id!, e)}
                    className={`shrink-0 transition-opacity duration-200 ${selectedIds.includes(msg.id!) ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
                  >
                    <AdminCheckbox
                      checked={selectedIds.includes(msg.id!)}
                      onChange={() => {}}
                    />
                  </div>
                  <div
                    className={`w-28 md:w-48 shrink-0 truncate text-sm ${!msg.is_read ? "font-black text-white" : "font-medium text-slate-400"}`}
                  >
                    {msg.name}
                  </div>
                  <div className="flex-1 min-w-0 overflow-hidden text-sm whitespace-nowrap text-ellipsis text-slate-500 hidden sm:block">
                    <span
                      className={!msg.is_read ? "text-slate-200 font-bold" : ""}
                    >
                      Pesan Baru —{" "}
                    </span>
                    <span className="ml-1 opacity-70">{msg.message}</span>
                  </div>
                  <div className="flex-1 min-w-0 overflow-hidden text-sm whitespace-nowrap text-ellipsis text-slate-500 sm:hidden">
                    <span className="opacity-70">{msg.message}</span>
                  </div>
                  <div className="w-16 shrink-0 text-right text-[11px] font-mono text-slate-500 uppercase tracking-tighter">
                    {formatGmailDate(msg.created_at)}
                  </div>
                </motion.div>
              ))
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2 pb-8">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed text-[10px] font-bold uppercase tracking-widest transition-all hidden sm:block"
              >
                First
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft size={14} />
              </button>

              <div className="flex items-center gap-1">
                {getPageNumbers(currentPage, totalPages).map((p, i) =>
                  p === "..." ? (
                    <span
                      key={`dot-${i}`}
                      className="px-2 text-slate-600 text-xs"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setCurrentPage(p as number)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${currentPage === p ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" : "bg-white/5 border border-white/10 text-slate-400 hover:text-white"}`}
                    >
                      {p}
                    </button>
                  ),
                )}
              </div>

              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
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
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed text-[10px] font-bold uppercase tracking-widest transition-all hidden sm:block"
              >
                Last
              </button>
            </div>
          )}
        </>
      )}
      {/* Modal Balas sebagai cadangan jika dipicu dari list */}
      {selectedMessage && isReplyModalOpen && (
        <ReplyModal
          isOpen={isReplyModalOpen}
          onClose={() => setIsReplyModalOpen(false)}
          recipientEmail={selectedMessage.email as string} // 'as string' memaksa TS percaya data ini ada
          subject={`Balasan Untuk Pesan Anda`}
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
  const filtered = pages.filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1);
  const result: (number | string)[] = [];
  filtered.forEach((p, i) => {
    if (i > 0 && p - filtered[i - 1] > 1) result.push("...");
    result.push(p);
  });
  return result;
}
