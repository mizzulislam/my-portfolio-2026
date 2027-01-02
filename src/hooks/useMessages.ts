import { validMessageSelection } from "./messageSelection";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "../lib/supabase";
import type { Message } from "@/src/types";
import { toast } from "sonner";
import { messagesApi } from "@/src/lib/api/messages";

export function useMessages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isMutating, setIsMutating] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [selection, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "unread" | "read">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [messagesPerPage, setMessagesPerPage] = useState<number>(10);
  const MESSAGES_PER_PAGE = messagesPerPage;

  const [totalCount, setTotalCount] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const fetchMessages = () => setRefresh(n => n + 1);

  // Invalidate the rendered page immediately, including the search debounce.
  const request = useMemo(() => ({ searchQuery, filterStatus, currentPage, messagesPerPage, refresh }),
    [searchQuery, filterStatus, currentPage, messagesPerPage, refresh]);
  const [loaded, setLoaded] = useState<typeof request | null>(null);
  const [failed, setFailed] = useState(false);
  const isLoading = request !== loaded;
  const loadFailed = !isLoading && failed;
  const busy = isLoading || isMutating;
  const paginatedMessages = isLoading ? [] : messages;
  const selectedIds = validMessageSelection(paginatedMessages, selection, selection, busy) ? selection : [];

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setSelectedIds([]);
    const timer = setTimeout(async () => {
      try {
        const result = await messagesApi.getPage(searchQuery, filterStatus, currentPage, messagesPerPage, signal);
        if (signal.aborted) return;
        setFailed(false);
        setMessages(result.data);
        setTotalCount(result.count);
        setCurrentPage(page => Math.min(page, Math.max(1, Math.ceil(result.count / messagesPerPage))));
      } catch {
        if (!signal.aborted) {
          setMessages([]);
          setTotalCount(0);
          setFailed(true);
        }
      } finally {
        if (!signal.aborted) {
          setSelectedIds([]);
          setLoaded(request);
        }
      }
    }, searchQuery ? 240 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request]);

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

  const selectedHasUnread = paginatedMessages.some(m => selectedIds.includes(m.id) && !m.is_read);

  const mutateSelection = async (action: "delete" | "mark", confirmed: string[]) => {
    if (!validMessageSelection(paginatedMessages, selection, confirmed, busy)) return;
    setIsMutating(true);
    setSelectedIds([]);
    try {
      const table = supabase.from("messages");
      const query = action === "delete" ? table.delete() : table.update({ is_read: selectedHasUnread });
      const { data, error } = await query.in("id", confirmed).select("id");
      if (error) throw error;
      const changed = new Set(data.map(row => row.id));
      if (confirmed.some(id => !changed.has(id))) toast.error("Sebagian pesan tidak dapat diproses.");
    } catch {
      toast.error(action === "delete" ? "Gagal menghapus pesan." : "Gagal memperbarui status pesan.");
    } finally {
      setIsMutating(false);
      fetchMessages();
    }
  };

  const handleDeleteSelected = (confirmed: string[]) => mutateSelection("delete", confirmed);
  const handleToggleMarkSelected = () => mutateSelection("mark", selectedIds);

  const toggleSelect = (id: string) => {
    if (busy || !paginatedMessages.some(m => m.id === id)) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / MESSAGES_PER_PAGE));

  const allCurrentSelected =
    paginatedMessages.length > 0 &&
    paginatedMessages.every((m) => selectedIds.includes(m.id!));

  const handleSelectAll = (checked: boolean) => {
    if (busy) return;
    setSelectedIds(checked ? paginatedMessages.map(m => m.id) : []);
  };

  const formatGmailDate = (timestamp: string) => {
    const date = new Date(timestamp);
    if (Number.isNaN(date.valueOf())) return "—";
    const timeZone = "Asia/Jakarta";
    const day = new Intl.DateTimeFormat("id-ID", { timeZone });
    return day.format(date) === day.format(new Date())
      ? date.toLocaleTimeString("id-ID", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false })
      : date.toLocaleDateString("id-ID", { timeZone, day: "numeric", month: "short" });
  };

  return {
    messages, setMessages,
    isLoading, busy, loadFailed,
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
