export const educationMonths = {
  id: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

export function parseEducationDate(value: string) {
  const match = /^(?:(?:(\d{1,2})\s+)?([\p{L}]+)\.?\s+)?(\d{4})$/iu.exec(value.trim());
  if (!match) return "";
  const [, day, month, year] = match;
  if (!month) return year;
  const short = month.slice(0, 3).toLowerCase();
  const index = educationMonths.id.findIndex((label, i) =>
    label.toLowerCase() === short || educationMonths.en[i].toLowerCase() === short,
  );
  if (index < 0) return "";
  const yearMonth = `${year}-${String(index + 1).padStart(2, "0")}`;
  return day ? `${yearMonth}-${day.padStart(2, "0")}` : yearMonth;
}

export function parseEducationPeriod(period: string) {
  const [first, last, extra] = period.split(/\s*[–—-]\s*/);
  if (!last || extra !== undefined) return null;
  const start = parseEducationDate(first);
  const end = parseEducationDate(last);
  return start && end ? { start, end } : null;
}

export function formatEducationDate(date: string, language: "id" | "en") {
  const [year, month, day] = date.split("-");
  return month ? `${day ? `${Number(day)} ` : ""}${educationMonths[language][Number(month) - 1]} ${year}` : year;
}

export function formatEducationPeriod(start: string, end: string, language: "id" | "en") {
  return `${formatEducationDate(start, language)} – ${formatEducationDate(end, language)}`;
}

export function localizedEducationPeriod(period: string, language: "id" | "en") {
  const dates = language === "en" ? parseEducationPeriod(period) : null;
  return dates ? formatEducationPeriod(dates.start, dates.end, language) : period;
}

export function educationDateBoundary(value: string, end = false) {
  if (value.length === 4) return `${value}-${end ? "12-31" : "01-01"}`;
  if (value.length === 7) {
    const [year, month] = value.split("-").map(Number);
    const day = end ? new Date(year, month, 0).getDate() : 1;
    return `${value}-${String(day).padStart(2, "0")}`;
  }
  return value;
}

export function newestEducationFirst<T extends { period: string }>(entries: T[]) {
  const dated = entries.map((entry) => {
    const range = parseEducationPeriod(entry.period);
    const parts = entry.period.split(/\s*[–—-]\s*/);
    const start = range?.start || parseEducationDate(parts[0]);
    const end = /^(sekarang|saat ini|present|current)$/i.test(parts[1]?.trim() ?? "")
      ? "9999-12-31"
      : range?.end || parseEducationDate(parts[1] ?? "") || start;
    return { entry, end: end && educationDateBoundary(end, true), start: start && educationDateBoundary(start) };
  });
  return dated.sort((a, b) => b.end.localeCompare(a.end) || b.start.localeCompare(a.start)).map(({ entry }) => entry);
}
