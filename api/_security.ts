import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { hasPortfolioAdminAccess } from "../src/lib/adminAccess.js";
import { contactEmail, contactLimits, contactMinimum, type ContactField } from "../src/lib/contactContract.js";

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "https://mizzulislam.site",
  "https://www.mizzulislam.site",
  "https://izzuls-portfolio.vercel.app",
];

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const field = (key: ContactField) => z.string().trim().max(contactLimits[key])
  .refine(value => Array.from(value).length >= contactMinimum[key]);
export const contactSchema = z.object({
  requestId: z.string().uuid(),
  name: field("name"),
  lastname: field("lastname"),
  email: field("email").regex(contactEmail),
  subject: field("subject"),
  message: field("message"),
  website: z.literal("").optional(),
});

export const replySchema = z.object({
  to: z.string().trim().email("Format email tujuan tidak valid").max(contactLimits.email),
  subject: z.string().trim().min(1, "Subjek tidak boleh kosong").max(150),
  replyText: z.string().trim().min(1, "Isi balasan tidak boleh kosong").max(5000),
});

export function getAllowedOrigins(): string[] {
  const envOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean)
    : [];
  return [...new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins])];
}

export interface ApiRequest {
  headers: Record<string, string | string[] | undefined>;
  method?: string;
  body?: unknown;
}

export interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => unknown; end: () => unknown };
}

export function applyCors(
  req: ApiRequest,
  res: ApiResponse,
): boolean {
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  const allowed = getAllowedOrigins();

  if (origin) {
    const isAllowed =
      allowed.includes(origin) ||
      /^https:\/\/[a-z0-9-]+--izzuls-portfolio\.vercel\.app$/i.test(origin);
    if (!isAllowed) {
      res.status(403).json({ error: "Origin tidak diizinkan." });
      return false;
    }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }

  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return false;
  }

  return true;
}

export async function verifySupabaseAdmin(req: {
  headers: Record<string, string | string[] | undefined>;
}): Promise<{ id: string; email?: string } | null> {
  const authHeader = req.headers.authorization;
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || !raw.startsWith("Bearer ")) return null;

  const token = raw.slice(7).trim();
  if (!token) return null;

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return null;

  const client = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user || !hasPortfolioAdminAccess(data.user)) return null;

  return { id: data.user.id, email: data.user.email };
}
