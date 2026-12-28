import { supabase } from "../supabase";

import { parsePortfolioRows, type PortfolioTable, type PortfolioRow } from "./portfolioRows";

// Both the public page and CMS must see all rows in the same order, even with a low PostgREST page cap.
export async function readPortfolioRows<T extends PortfolioTable>(table: T, columns: string, signal?: AbortSignal) {
  const size = table === "cert_categories" ? 50 : 200;
  const rows: PortfolioRow<T>[] = [];
  while (true) {
    const query = supabase.from(table).select(columns, { count: "exact" }).order("order");
    if (table === "projects") query.order("created_at", { ascending: false });
    query.order("id").range(rows.length, rows.length + size - 1);
    const { data, error, count } = await (signal ? query.abortSignal(signal) : query);
    if (error) throw error;
    const page = parsePortfolioRows(table, data);
    if (!page.length && count != null && rows.length < count) throw new Error("Daftar belum lengkap.");
    rows.push(...page);
    if (count != null ? rows.length >= count : page.length < size) return rows;
  }
}
