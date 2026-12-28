import { supabase } from "../supabase";
import { publishChange } from "./contentEvents";

export async function saveOrder(
  table: "projects" | "certifications" | "cert_categories",
  items: readonly { id?: string; order?: number | null }[],
) {
  const rows = items.map(({ id, order }) => ({ id, previous: order ?? null }));
  const { data, error } = await supabase.rpc("portfolio_reorder", { p_table: table, p_rows: rows });
  if (error) throw error;
  if (data !== rows.length) throw new Error("Urutan belum terkonfirmasi.");
  publishChange(table === "projects" ? "projects" : "certifications");
}
