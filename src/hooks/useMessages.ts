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

  const fetchMessages = async () => {
    setIsLoading(true);
    try {
      const data = await messagesApi.getAll();
      setMessages(data);
    } catch (error) {
      toast.error("Gagal memuat pesan");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus, messagesPerPage]);

  const handleOpenMessage = async (msg: Message) => {
    setSelectedMessage(msg);
    if (!msg.is_read) {
      try {
        await messagesApi.markAsRead(msg.id);
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, is_read: true } : m)));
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
    setMessages((prev) => prev.filter((m) => !changed.has(m.id)));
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
    setMessages((prev) =>
      prev.map((m) => (changed.has(m.id) ? { ...m, is_read: markAsRead } : m))
    );
    setSelectedIds((prev) => prev.filter((id) => !changed.has(id)));
    if (changed.size < selectedIds.length) toast.error("Status sebagian pesan tidak dapat diperbarui.");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const filteredMessages = messages.filter((m) => {
    const matchSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.message.toLowerCase().includes(searchQuery.toLowerCase());
    const matchFilter =
      filterStatus === "all"
        ? true
        : filterStatus === "unread"
          ? !m.is_read
          : m.is_read;
    return matchSearch && matchFilter;
  });

  const totalPages = Math.max(1, Math.ceil(filteredMessages.length / MESSAGES_PER_PAGE));

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedMessages = filteredMessages.slice(
    (currentPage - 1) * MESSAGES_PER_PAGE,
    currentPage * MESSAGES_PER_PAGE
  );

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

  const unreadCount = messages.filter((m) => !m.is_read).length;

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
    searchQuery, setSearchQuery,
    filterStatus, setFilterStatus,
    currentPage, setCurrentPage,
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
    unreadCount,
    formatGmailDate,
    MESSAGES_PER_PAGE,
    setMessagesPerPage
  };
}
