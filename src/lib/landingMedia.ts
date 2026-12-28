// Only bundled artwork has a web rendition. User uploads, custom CMS URLs
// and versioned URLs pass through unchanged. Vite hashes each file separately.
const renditions = import.meta.glob<string>("../assets/landing/**/*.webp", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});

export function landingImage(src: string) {
  const prefix = "/assets/creative-ledger/";
  if (!src?.startsWith(prefix)) return src;
  const hashIndex = src.indexOf("#");
  const base = hashIndex >= 0 ? src.slice(0, hashIndex) : src;
  const hash = hashIndex >= 0 ? src.slice(hashIndex) : "";
  const resolved = renditions["../assets/landing/" + base.slice(prefix.length)];
  return resolved ? resolved + hash : src;
}
