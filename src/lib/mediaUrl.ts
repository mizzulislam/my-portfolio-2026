// Root-relative assets and HTTPS only. Never resolve an arbitrary host relative to the page.
export function mediaUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const value = raw.trim();
  if (/[\x00-\x1f\\]/.test(value)) return "";
  if (/^\/(?!\/)/.test(value)) return value;
  if (!/^https:\/\/[^/\s]/i.test(value)) return "";
  try {
    const url = new URL(value);
    return url.username || url.password ? "" : value;
  } catch { return ""; }
}

export function videoEmbed(raw: unknown): string {
  const value = mediaUrl(raw);
  if (!value || value.startsWith("/")) return "";
  const url = new URL(value);
  if (url.port) return "";
  const host = url.hostname.replace(/^www\./, "");
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = /^\/(?:video\/)?(\d+)\/?([a-z0-9]+)?\/?$/i.exec(url.pathname);
    if (!match) return "";
    const hash = match[2] || url.searchParams.get("h");
    return "https://player.vimeo.com/video/" + match[1] + (hash && /^[a-z0-9]+$/i.test(hash) ? "?h=" + hash : "");
  }
  if (!["youtube.com","m.youtube.com","youtu.be","youtube-nocookie.com"].includes(host)) return "";
  const id = host === "youtu.be" ? url.pathname.slice(1)
    : url.pathname === "/watch" ? url.searchParams.get("v")
    : /^\/(?:shorts|embed|live)\/([\w-]+)\/?$/.exec(url.pathname)?.[1];
  if (!id || !/^[\w-]{11}$/.test(id)) return "";
  const target = new URL("https://www." + (host === "youtube-nocookie.com" ? host : "youtube.com") + "/embed/" + id);
  const start = url.searchParams.get("start") || url.searchParams.get("t");
  if (start && /^\d+s?$/.test(start)) target.searchParams.set("start", start.replace(/s$/, ""));
  return target.href;
}
