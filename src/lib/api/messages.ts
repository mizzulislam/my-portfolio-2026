import { supabase } from "../supabase";
import { Message } from "@/src/types";
import { auditLogger } from "../auditLogger";

const MESSAGE_COLUMNS =
  "id, name, lastname, email, subject, message, is_read, created_at";

export const messagesApi = {
  // Ambil semua pesan
  getAll: async (limit = 200) => {
    const { data, error } = await supabase
      .from("messages")
      .select(MESSAGE_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data as Message[];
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
    const { error } = await supabase.from("messages").delete().eq("id", id);
    if (error) throw error;
    auditLogger.log("Delete Message", "messages", `Pesan ID ${id} dihapus.`, "warning");
  },
};
