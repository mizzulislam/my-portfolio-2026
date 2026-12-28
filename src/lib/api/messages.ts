import { supabase } from "../supabase";
import { Message } from "@/src/types";
import { auditLogger } from "../auditLogger";
import { requireRow } from "./contentEvents";

const MESSAGE_COLUMNS =
  "id, name, lastname, email, subject, message, is_read, created_at";

export const messagesApi = {
  getPage: async (query: string, status: "all" | "read" | "unread", page: number, size: number, signal: AbortSignal) => {
    const from = (page - 1) * size;
    const { data, error, count } = await supabase
      .rpc("portfolio_search_inbox", { p_query: query.trim(), p_status: status }, { count: "exact" })
      .select(MESSAGE_COLUMNS)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + size - 1)
      .abortSignal(signal);
    if (error && error.code !== "PGRST103") throw error;
    if (error) return { data: [], count: 0 };
    if (count == null) throw new Error("Jumlah pesan tidak tersedia.");
    return { data: data as Message[], count };
  },

  // Tandai pesan sudah dibaca
  markAsRead: async (id: string) => {
    const { error } = await supabase
      .from("messages")
      .update({ is_read: true })
      .eq("id", id)
      .select("id")
      .single();
    if (error) throw error;
    auditLogger.log("Mark Message Read", "messages", `Pesan ID ${id} ditandai telah dibaca.`);
  },

  // Hapus pesan
  delete: async (id: string) => {
    const { data, error } = await supabase.from("messages").delete().eq("id", id).select("id");
    if (error) throw error;
    requireRow(data, id);
    auditLogger.log("Delete Message", "messages", `Pesan ID ${id} dihapus.`, "warning");
  },
};
