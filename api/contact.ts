import { createClient } from "@supabase/supabase-js";
import { normalizeContact } from "../src/lib/contactContract.js";
import { applyCors, contactSchema, type ApiRequest, type ApiResponse } from "./_security.js";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!applyCors(req, res)) return;
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Periksa isian formulir." });

  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const inbox = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const id = parsed.data.requestId;
      // Keep the anonymous role and minimal response. An inbox read is never required.
      const { error } = await inbox.from("messages").insert({ id, ...normalizeContact(parsed.data) });
      if (!error) return res.status(200).json({ id });
      if (error.code === "PT429") {
        res.setHeader("Retry-After", "600");
        return res.status(429).json({ error: "Coba lagi dalam 10 menit." });
      }
      if (error.code === "PT409") return res.status(409).json({ error: "Konflik pengiriman." });
    } catch {
      // Do not log messages, credentials or raw provider errors.
    }
  }
  return res.status(503).json({ error: "Inbox belum tersedia." });
}
