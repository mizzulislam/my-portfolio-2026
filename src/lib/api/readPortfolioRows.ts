import { supabase } from "../supabase";

type Table = "projects" | "hard_skills" | "soft_skills" | "skills" | "cert_categories" | "certifications";

// Both the public page and CMS must see all rows in the same order, even with a low PostgREST page cap.
export async function readPortfolioRows<T>(table: Table, columns: string, signal?: AbortSignal) {
  const size = table === "cert_categories" ? 50 : 200;
  const rows: T[] = [];
  while (true) {
    const query = supabase.from(table).select(columns, { count: "exact" }).order("order");
    if (table === "projects") query.order("created_at", { ascending: false });
    query.order("id").range(rows.length, rows.length + size - 1);
    const { data, error, count } = await (signal ? query.abortSignal(signal) : query);
    if (error) throw error;
    rows.push(...data as unknown as T[]);
    if (!data.length || (count != null ? rows.length >= count : data.length < size)) return rows;
  }
}
