interface ProjectVideoFrameProps {
  url?: string | null;
  title: string;
  className: string;
}

export function ProjectVideoFrame({ url, title, className }: ProjectVideoFrameProps) {
  if (typeof url !== "string" || !url.trim()) return null;

  let source: URL;
  try {
    source = new URL(url, window.location.href);
  } catch {
    return null;
  }
  if (source.protocol !== "https:" && source.protocol !== "http:") return null;

  if (source.hostname === "youtu.be") {
    source = new URL(`https://www.youtube.com/embed${source.pathname}${source.search}`);
  } else if (
    (source.hostname === "youtube.com" || source.hostname === "www.youtube.com") &&
    source.pathname === "/watch"
  ) {
    const videoId = source.searchParams.get("v");
    if (!videoId) return null;
    source.pathname = `/embed/${encodeURIComponent(videoId)}`;
    source.searchParams.delete("v");
  }

  return (
    <iframe
      src={source.href}
      title={title}
      className={className}
      loading="lazy"
      sandbox={source.origin === window.location.origin ? "allow-scripts" : undefined}
      allowFullScreen
    />
  );
}
