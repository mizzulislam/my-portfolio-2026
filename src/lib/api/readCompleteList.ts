type Page<T> = { data: T[] | null; count: number | null; error: unknown };

// The server may return fewer rows than requested, even before the final page.
// Callers must use a stable order with an id tie-breaker.
export async function readCompleteList<T extends { id?: string }>(
  readPage: (from: number, to: number) => PromiseLike<Page<T>>,
): Promise<T[]> {
  const rows: T[] = [];
  const seen = new Set<string>();
  let total: number | undefined;
  do {
    const { data, count, error } = await readPage(rows.length, rows.length + 199);
    if (error) throw error;
    if (count == null || !data || (!data.length && rows.length < count)) {
      throw new Error("Daftar belum lengkap.");
    }
    total ??= count;
    if (total !== count || rows.length + data.length > total) throw new Error("Jumlah data berubah.");
    for (const row of data) {
      if (!row.id || seen.has(row.id)) throw new Error("Daftar berubah selama pemuatan.");
      seen.add(row.id);
      rows.push(row);
    }
  } while (rows.length < total);
  return rows;
}
