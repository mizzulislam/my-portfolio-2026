import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import type { Message } from "@/src/types";
import { toast } from "sonner";
import { messagesApi } from "@/src/lib/api/messages";

export function useMessages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "unread" | "read">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [messagesPerPage, setMessagesPerPage] = useState<number>(10);
  const MESSAGES_PER_PAGE = messagesPerPage;

  const [totalCount, setTotalCount] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const fetchMessages = () => setRefresh(n => n + 1);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setIsLoading(true);
    setSelectedIds([]);
    const timer = setTimeout(async () => {
      try {
        const result = await messagesApi.getPage(searchQuery, filterStatus, currentPage, messagesPerPage, signal);
        if (signal.aborted) return;
        setMessages(result.data);
        setTotalCount(result.count);
        setCurrentPage(page => Math.min(page, Math.max(1, Math.ceil(result.count / messagesPerPage))));
      } catch {
        if (!signal.aborted) {
          setMessages([]);
          setTotalCount(0);
          toast.error("Gagal memuat pesan");
        }
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    }, searchQuery ? 240 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, filterStatus, currentPage, messagesPerPage, refresh]);

  const handleOpenMessage = async (msg: Message) => {
    setSelectedMessage(msg);
    if (!msg.is_read) {
      try {
        await messagesApi.markAsRead(msg.id);
        setSelectedMessage(current =>
          current?.id === msg.id ? { ...current, is_read: true } : current
        );
        fetchMessages();
      } catch {
        toast.error("Gagal menandai pesan sebagai dibaca.");
      }
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    const { data, error } = await supabase.from("messages").delete().in("id", selectedIds).select("id");
    if (error) {
      toast.error("Gagal menghapus pesan.");
      return;
    }
    const changed = new Set(data.map((row) => row.id));
    fetchMessages();
    setSelectedIds((prev) => prev.filter((id) => !changed.has(id)));
    if (changed.size < selectedIds.length) toast.error("Sebagian pesan tidak dapat dihapus.");
  };

  const selectedMessages = messages.filter((m) => selectedIds.includes(m.id!));
  const selectedHasUnread = selectedMessages.some((m) => !m.is_read);

  const handleToggleMarkSelected = async () => {
    if (selectedIds.length === 0) return;
    const markAsRead = selectedHasUnread;
    const { data, error } = await supabase.from("messages").update({ is_read: markAsRead }).in("id", selectedIds).select("id");
    if (error) {
      toast.error("Gagal memperbarui status pesan.");
      return;
    }
    const changed = new Set(data.map((row) => row.id));
    fetchMessages();
    setSelectedIds((prev) => prev.filter((id) => !changed.has(id)));
    if (changed.size < selectedIds.length) toast.error("Status sebagian pesan tidak dapat diperbarui.");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / MESSAGES_PER_PAGE));
  const paginatedMessages = messages;

  const allCurrentSelected =
    paginatedMessages.length > 0 &&
    paginatedMessages.every((m) => selectedIds.includes(m.id!));

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement> | boolean) => {
    const isChecked = typeof e === "boolean" ? e : e.target.checked;
    if (isChecked) {
      setSelectedIds((prev) => [
        ...Array.from(new Set([...prev, ...paginatedMessages.map((m) => m.id!)])),
      ]);
    } else {
      setSelectedIds((prev) =>
        prev.filter((id) => !paginatedMessages.some((m) => m.id === id))
      );
    }
  };


  const formatGmailDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return date
        .toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
        .replace(":", ".");
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
  };

  return {
    messages, setMessages,
    isLoading,
    selectedMessage, setSelectedMessage,
    selectedIds,
    searchQuery, setSearchQuery: (value: string) => { setCurrentPage(1); setSearchQuery(value); },
    filterStatus, setFilterStatus: (value: typeof filterStatus) => { setCurrentPage(1); setFilterStatus(value); },
    currentPage, setCurrentPage,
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
    setMessagesPerPage: (value: number) => { setCurrentPage(1); setMessagesPerPage(value); }
  };
}
