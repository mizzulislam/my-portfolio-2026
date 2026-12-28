import { useEffect, useState } from "react";
import { Folder, FolderPlus, Music, Trash2, Video, X } from "lucide-react";
import { toast } from "sonner";
import { ImageUpload, AdminConfirmModal } from "@/src/components/admin/AdminSharedUI";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { ProjectImage } from "./ProjectGallery";
import { isVideoMediaUrl } from "@/src/lib/mediaTypes";

interface FolderEntry { id: string; name: string; createdAt: string }
export interface MediaEntry extends FolderEntry {
  type: "image" | "video" | "audio";
  folderId?: string;
  url: string;
}

function useLibrary<T>(key: string) {
  const [items, setItems] = useState<T[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(items)); }
    catch { toast.error("Pustaka media tidak dapat disimpan di perangkat ini."); }
  }, [key, items]);
  return [items, setItems] as const;
}

const filters = { image: "Gambar", video: "Video", audio: "Audio", folder: "Folder" } as const;

export function ProjectMediaLibrary({ insert }: { insert: (entry: MediaEntry) => void }) {
  const [files, setFiles] = useLibrary<MediaEntry>("canvas_media_files");
  const [folders, setFolders] = useLibrary<FolderEntry>("canvas_folders");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<keyof typeof filters>("image");
  const [folder, setFolder] = useState<FolderEntry | null>(null);
  const [newName, setNewName] = useState<string | null>(null);
  const [removing, setRemoving] = useState<MediaEntry | FolderEntry | null>(null);

  function addMediaList(urls: string[]) {
    const valid = urls.filter(Boolean);
    if (!valid.length) return;
    const entries: MediaEntry[] = valid.map((url) => {
      const type = isVideoMediaUrl(url) ? "video" : "image";
      const name = url.split("/").pop() || (type === "video" ? "Video" : "Gambar");
      return { id: crypto.randomUUID(), name, url, type, folderId: folder?.id, createdAt: new Date().toISOString() };
    });
    setFiles((prev) => [...entries, ...prev]);
    setFilter(entries[entries.length - 1].type);
    setQuery("");
  }

  function remove() {
    if (!removing) return;
    if ("url" in removing) {
      setFiles((prev) => prev.filter((file) => file.id !== removing.id));
    } else {
      setFolders((prev) => prev.filter((item) => item.id !== removing.id));
      setFiles((prev) => prev.map((item) => item.folderId === removing.id ? { ...item, folderId: undefined } : item));
    }
    setRemoving(null);
  }

  const visible: (MediaEntry | FolderEntry)[] = (filter === "folder" ? folders : files.filter((item) =>
    item.type === filter && (!folder || item.folderId === folder.id)))
    .filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-3">
      <ImageUpload value="" resetKey={files.length} previewClassName="h-24" label="Unggah gambar atau video" onChange={() => {}} onUploadMultiple={addMediaList} />
      {newName === null ? (
        <Button variant="outline" className="w-full" onClick={() => setNewName("")}><FolderPlus /> Buat folder</Button>
      ) : (
        <form className="flex items-center gap-1" onSubmit={(event) => {
          event.preventDefault();
          if (!newName.trim()) return;
          setFolders((prev) => [...prev, { id: crypto.randomUUID(), name: newName.trim(), createdAt: new Date().toISOString() }]);
          setNewName(null);
          setFolder(null);
          setQuery("");
          setFilter("folder");
        }}>
          <Input autoFocus aria-label="Nama folder" placeholder="Nama folder" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Button type="submit" size="sm" disabled={!newName.trim()}>Buat</Button>
          <Button variant="ghost" size="icon" aria-label="Batal" type="button" onClick={() => setNewName(null)}><X /></Button>
        </form>
      )}
      <Input aria-label="Cari media" placeholder="Cari nama media…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="flex flex-wrap justify-between border-b">
        {(Object.keys(filters) as (keyof typeof filters)[]).map((key) => (
          <Button key={key} size="sm" variant={filter === key ? "secondary" : "ghost"} aria-pressed={filter === key}
            className="px-1.5" onClick={() => { setFilter(key); if (key === "folder") setFolder(null); }}>
            {filters[key]}
          </Button>
        ))}
      </div>
      {folder && <Button variant="outline" size="sm" className="max-w-full" onClick={() => setFolder(null)}>
        <Folder /><span className="truncate">{folder.name}</span><X />
      </Button>}
      {visible.map((entry) => (
        <div key={entry.id} className="flex items-center gap-2">
          <Button variant="ghost" className="h-12 min-w-0 flex-1 justify-start px-1" onClick={() => {
            if ("url" in entry) insert(entry);
            else { setFolder(entry); setFilter("image"); setQuery(""); }
          }}>
            {"url" in entry ? entry.type === "image"
              ? <span className="h-9 w-12 shrink-0 overflow-hidden rounded-md"><ProjectImage src={entry.url} alt="" /></span>
              : entry.type === "video"
                ? <span className="h-9 w-12 shrink-0 overflow-hidden rounded-md bg-muted"><video muted preload="metadata" playsInline src={entry.url} className="size-full object-cover" /></span>
                : <Music /> : <Folder />}
            <span className="truncate">{entry.name}</span>
          </Button>
          <Button size="icon" variant="ghost" className="text-status-danger-fg" aria-label={`Hapus ${entry.name}`} onClick={() => setRemoving(entry)}><Trash2 /></Button>
        </div>
      ))}
      {!visible.length && <p className="py-5 text-center text-sm text-muted-foreground">Tidak ada {filters[filter].toLowerCase()} di sini.</p>}
      <AdminConfirmModal isOpen={!!removing} title={`Hapus ${removing?.name}?`} confirmText="Hapus"
        message={removing && "url" in removing ? "Media hanya dihapus dari pustaka perangkat ini." : "Semua media di folder ini akan dipindahkan ke pustaka utama."}
        onConfirm={remove} onCancel={() => setRemoving(null)} />
    </div>
  );
}
