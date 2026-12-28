import { videoEmbed } from "@/src/lib/mediaUrl";

interface ProjectVideoFrameProps {
  url?: string | null;
  title: string;
  className: string;
}

export function ProjectVideoFrame({ url, title, className }: ProjectVideoFrameProps) {
  const source = videoEmbed(url);
  if (!source) return null;
  return (
    <iframe
      src={source}
      title={title}
      className={className}
      loading="lazy"
      sandbox="allow-scripts allow-same-origin allow-presentation"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  );
}
