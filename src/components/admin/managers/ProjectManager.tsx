import { useFormFeedback } from "../useFormFeedback";
import { adminLabels } from "../adminLabels";
import { AdminTitleInfo } from "../AdminTitleInfo";
import { showProjectConflict } from "@/src/features/projects/projectConflict";
import LandingEditor from "./LandingEditor";
import { mediaFieldUrl, mediaUrl } from "@/src/types/portfolioContent";
import { isMediaCarouselValue } from "@/src/lib/mediaCarousel";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { BilingualInput } from "../AdminBilingualInput";
import { AdminDraftActions, translateDraftFields } from "../AdminDraftActions";
import { AdminDraftPreview, DraftContentCard } from "../AdminDraftPreview";
import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Project } from "@/src/types/project";
import { confirmDiscard, useDraftForm, useDraftWarning } from "../useDraftGuard";
import { toast } from "sonner";
import { projectsApi } from "@/src/lib/api/projects";
import { useProjects } from "@/src/hooks/useProjects";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { auditLogger } from "@/src/lib/auditLogger";
import { isProjectVideo, readProjectContent } from "@/src/features/projects/projectContent";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Plus, Trash2, Pencil, Check, X, ExternalLink, GripVertical, PanelsTopLeft, FolderKanban, Save, ImageOff, Crop, Clock,
} from "lucide-react";
import {
  AdminCard, AdminFieldLabel, AdminInput, AdminBtn, ImageUpload, AdminConfirmModal, AdminEmptyState, AdminPageHeader,
} from "../AdminSharedUI";
import { MediaEditorDialog } from "../MediaEditorDialog";
import { PortfolioVideo } from "@/src/components/ui/creative-ledger/PortfolioVideo";
import { getMediaPresentationStyle, parseMediaPresentation } from "@/src/lib/mediaFragments";
import { AdminOrderButtons, type OrderPosition, AdminListSearch, matchesListSearch } from "../AdminListControls";
import AdminSortDropdown, { type SortOption } from "../AdminSortDropdown";
import { Button } from "@/src/components/ui/button";
import { Tooltip } from "@/src/components/ui/Tooltip";

function ProjectRow({ item, index, onEdit, onDelete, reordering, position }: {
  position: OrderPosition;
  item: Project;
  index: number;
  onEdit: (item: Project) => void;
  onDelete: (item: Project) => void;
  reordering: boolean;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id!, disabled: !reordering });
  const [failedCover, setFailedCover] = useState("");
  const cover = getSafeImageUrl(item.image_url);
  const title = item.title_id || item.title;
  const tab = item.short_title_id || item.short_title;
  const details = readProjectContent(item.detailed_content_id?.trim() || item.detailed_content);
  const count = details.blocks.filter((block) => !block.isHidden).length;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative flex min-w-0 flex-wrap items-center gap-3 bg-card py-4 first:pt-0 last:pb-0 @3xl:flex-nowrap @3xl:gap-5 ${isDragging ? "z-10 ring-2 ring-ring cms-drag-glow" : ""}`}
    >
      {reordering && (
        <Button ref={setActivatorNodeRef} {...attributes} {...listeners} size="icon" variant="outline"
          className="size-11 shrink-0 touch-none cursor-grab active:cursor-grabbing"
          aria-label={`Pindahkan ${title}, posisi ${index + 1}`}>
          <GripVertical />
        </Button>
      )}
      <div className="flex min-w-0 flex-1 items-center gap-3 @lg:gap-4">
        <div className="grid aspect-[4/3] w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-muted text-muted-foreground @sm:w-24 @3xl:w-32">
          {cover && cover !== failedCover ? (
            <AssetImage src={cover} alt="" loading="lazy" className="size-full object-cover" onError={() => setFailedCover(cover)} />
          ) : <ImageOff size={18} aria-label="Sampul tidak tersedia" />}
        </div>
        <div className="min-w-0 space-y-1">
          <p className="truncate text-xs font-medium text-accent-foreground">
            {reordering ? `Urutan ${index + 1}` : item.category_id || item.category || "Tanpa kategori"}
          </p>
          <h3 className="text-sm font-semibold leading-snug tracking-tight [overflow-wrap:anywhere] @lg:text-base">{title}</h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-muted-foreground">
            {tab && <span className="truncate">Tab <span className="font-medium text-foreground">{tab}</span></span>}
            <span>{count ? `${count} elemen` : "Tanpa elemen"}</span>
          </div>
        </div>
      </div>
      {reordering && <AdminOrderButtons label={title} {...position} />}
      {!reordering && (
        <div role="group" aria-label={`Aksi untuk ${title}`} className="flex w-full shrink-0 items-center gap-1 @sm:gap-2 @3xl:w-auto">
          <Button variant="outline" className="flex-auto px-2 @xs:px-3 @3xl:flex-none" id={`edit-project-${item.id}`} aria-label={`Edit ${title}`} onClick={() => onEdit(item)}>
            <Pencil className="hidden @xs:block" /> Edit
          </Button>
          <Button asChild variant="outline" className="flex-auto px-2 @xs:px-3 @3xl:flex-none">
            <Link to={`/admin/projects/edit-detail/${item.id}`}><PanelsTopLeft className="hidden @xs:block" /> Edit detail</Link>
          </Button>
          <Tooltip label="Buka halaman publik">
            <Button asChild variant="ghost" size="icon" className="text-muted-foreground">
              <Link to={`/project/${item.id}`} target="_blank" rel="noopener noreferrer" aria-label={`Buka halaman publik ${title} di tab baru`}><ExternalLink /></Link>
            </Button>
          </Tooltip>
          <Tooltip label="Hapus proyek">
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:bg-status-danger-bg hover:text-status-danger-fg"
              aria-label={`Hapus proyek ${title}`} onClick={() => onDelete(item)}><Trash2 /></Button>
          </Tooltip>
        </div>
      )}
    </li>
  );
}

const INITIAL_PROJECT_FORM: Project = {
  title: "",
  title_id: "",
  short_title: "",
  short_title_id: "",
  description: "",
  desc_id: "",
  category: "",
  category_id: "",
  image_url: "",
  github_url: "",
  live_url: "",
  tags: [],
  tags_id: [],
  gallery_images: [],
  order: 0,
};

// ─── Projects Manager ─────────────────────────────────
export default function ProjectManager() {
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [archiveOpened, setArchiveOpened] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<Project[]>([]);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    saveOrder?: boolean;
  } | null>(null);
  const { items, isLoading, hasError, fetchItems } = useProjects();
  const [form, setForm, replaceForm, dirty] = useDraftForm<Project>(INITIAL_PROJECT_FORM);
  const feedback = useFormFeedback(form, !form.title.trim() ? "en" : undefined);
  useDraftWarning(pendingOrder.length > 0);
  const [editId, setEditId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<string>("order");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [galleryEditor, setGalleryEditor] = useState<{ index: number; url: string; kind: "image" | "video" } | null>(null);

  const projectSortOptions: SortOption[] = [
    { label: "Urutan kustom", value: "order" },
    { label: "Judul proyek", value: "title" },
    { label: "Kategori", value: "category" },
  ];

  const query = searchQuery.trim().toLocaleLowerCase();
  const displayedItems = items.filter((item) => !query || matchesListSearch(query,
    item.title, item.title_id, item.short_title, item.short_title_id,
    item.category, item.category_id, item.description, item.desc_id,
    ...(item.tags ?? []), ...(item.tags_id ?? []),
  )).sort((a, b) => {
    if (sortBy === "title") {
      const valA = (a.title || "").toLowerCase();
      const valB = (b.title || "").toLowerCase();
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    if (sortBy === "category") {
      const valA = (a.category || "").toLowerCase();
      const valB = (b.category || "").toLowerCase();
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    const orderA = a.order ?? 0;
    const orderB = b.order ?? 0;
    return sortOrder === "asc" ? orderA - orderB : orderB - orderA;
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const moveProject = (from: number, to: number) => {
    if (isSubmitting || from < 0 || to < 0) return;
    setPendingOrder(arrayMove(pendingOrder.length ? pendingOrder : items, from, to));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const ordered = pendingOrder.length ? pendingOrder : items;
    const oldIndex = ordered.findIndex((item) => item.id === active.id);
    const newIndex = ordered.findIndex((item) => item.id === over.id);
    moveProject(oldIndex, newIndex);
  };

  const handleConfirmOrder = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setConfirmModal(null);
    try {
      await projectsApi.updateOrder(pendingOrder);

      auditLogger.log("Reorder Projects", "projects", "Urutan tampilan proyek berhasil diperbarui.");
      toast.success("Urutan proyek berhasil diperbarui!");
    } catch (err) {
      console.error(err);
      toast.error("Gagal memperbarui urutan. Daftar dimuat ulang.");
    } finally {
      handleDiscardOrder();
      await fetchItems();
      setIsSubmitting(false);
    }
  };

  const handleDiscardOrder = () => {
    setPendingOrder([]);
    setIsReordering(false);
  };

  const resetForm = () => {
    replaceForm(INITIAL_PROJECT_FORM);
    setEditId(null);
  };

  const focusAfterClose = useRef<string | null>(null);
  useEffect(() => {
    if (showForm || isLoading || isSubmitting || !focusAfterClose.current) return;
    const target = document.getElementById(focusAfterClose.current);
    focusAfterClose.current = null;
    (target ?? addButton.current)?.focus();
  }, [showForm, isLoading, isSubmitting]);

  const closeForm = () => {
    focusAfterClose.current = editId ? "edit-project-" + editId : "add-project";
    resetForm();
    setShowForm(false);
  };

  const openForm = () => {
    setShowForm(true);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.querySelector<HTMLInputElement>('[id^="project-title-"]')?.focus({ preventScroll: true });
    });
  };

  const handleSave = async () => {
    if (!form.title.trim()) return feedback.fail("project-title-en", "Isi judul lengkap dalam bahasa Inggris (EN).", "en");
    const gallery = (form.gallery_images ?? []).map(url => url.trim()).filter(Boolean);
    const badGallery = (form.gallery_images ?? []).findIndex(url => url.trim() && !mediaUrl(url));
    const badLink = [["project-repo", form.github_url], ["project-live", form.live_url]]
      .find(([, url]) => url?.trim() && url.trim() !== "#" && !mediaUrl(url));
    const invalidId = form.image_url?.trim() && !mediaFieldUrl(form.image_url) ? "project-cover"
      : badGallery >= 0 ? "gallery-" + badGallery : badLink?.[0];
    if (invalidId) return feedback.fail(invalidId, "Gunakan alamat HTTPS atau jalur lokal yang diawali /.");
    setIsSubmitting(true);
    try {
      const parsedTags = (form.tags ?? []).map((tag) => tag.trim()).filter(Boolean);
      const parsedTagsId = (form.tags_id ?? []).map((tag) => tag.trim()).filter(Boolean);
      const trimmedShortTitle = form.short_title?.trim() ?? "";

      const dataToSave = {
        title: form.title.trim(),
        title_id: form.title_id?.trim() ?? "",
        short_title: trimmedShortTitle,
        short_title_id: form.short_title_id?.trim() ?? "",
        description: form.description ?? "",
        desc_id: form.desc_id?.trim() ?? "",
        category: form.category ?? "",
        category_id: form.category_id?.trim() ?? "",
        image_url: mediaFieldUrl(form.image_url),
        gallery_images: [...new Set(gallery.filter(url => mediaUrl(url)))],
        github_url: mediaUrl(form.github_url),
        live_url: mediaUrl(form.live_url),
        tags: parsedTags,
        tags_id: parsedTagsId,
        order: form.order,
      };

      let newProjectId = "";
      if (editId) {
        await projectsApi.update(editId, dataToSave, form.revision);
        auditLogger.log("Update Project", "projects", `Proyek "${form.title}" berhasil diperbarui.`);
        toast.success("Proyek berhasil diperbarui!");
        closeForm();
        fetchItems();
      } else {
        // Logika order otomatis: ambil max order + 1
        const maxOrder =
          items.length > 0
            ? Math.max(...items.map((i) => i.order || 0)) + 1
            : 1;
        const newProject = await projectsApi.create({ ...dataToSave, order: maxOrder } as Omit<Project, 'id'>);
        newProjectId = newProject.id!;
        auditLogger.log("Create Project", "projects", `Proyek baru "${form.title}" berhasil dibuat.`);
        toast.success("Proyek baru berhasil dibuat!");
        closeForm();
        fetchItems();
        if (newProjectId) {
          navigate(`/admin/projects/edit-detail/${newProjectId}`);
        }
      }
    } catch (err) {
      if (!showProjectConflict(err, form)) toast.error("Gagal menyimpan proyek");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (item: Project) => {
    replaceForm({
      ...INITIAL_PROJECT_FORM,
      ...item,
      short_title: item.short_title ?? "",
      short_title_id: item.short_title_id ?? "",
      description: item.description ?? "",
      desc_id: item.desc_id ?? "",
      category: item.category ?? "",
      category_id: item.category_id ?? "",
      image_url: item.image_url ?? "",
      gallery_images: item.gallery_images ?? [],
      github_url: item.github_url ?? "",
      live_url: item.live_url ?? "",
      tags: item.tags ?? [],
      tags_id: item.tags_id ?? [],
    });
    setEditId(item.id!);
    openForm();
  };

  const handleDelete = (item: Project) => {
    const id = item.id!;
    setConfirmModal({
      isOpen: true,
      title: "Hapus Proyek secara Permanen?",
      message: `“${item.title_id || item.title}” beserta seluruh detailnya akan dihapus secara permanen.`,
      onConfirm: async () => {
        try {
          await projectsApi.delete(id);
          auditLogger.log("Delete Project", "projects", `Proyek dengan ID ${id} dihapus.`, "warning");
          toast.success("Proyek berhasil dihapus");
          fetchItems();
        } catch (err) {
          toast.error("Gagal menghapus proyek");
        }
        setConfirmModal(null);
      },
    });
  };

  const visibleItems = isReordering ? (pendingOrder.length ? pendingOrder : items) : displayedItems;

  return (
    <div className="project-cms flex min-w-0 flex-col gap-6" inert={isSubmitting} aria-busy={isSubmitting}>
      <AdminPageHeader
        title={adminLabels.projects}
        info={showForm ? "Lengkapi informasi proyek dan periksa tampilan dalam dua bahasa." : "Kelola isi dan urutan map di bagian Proyek Saya serta halaman detailnya."}
        actions={!showForm && <Button ref={addButton} onClick={openForm} disabled={isReordering || isLoading || hasError}><Plus /> Tambah proyek</Button>}
      />

      <details hidden={showForm} className="min-w-0 rounded-2xl border bg-card"
        onToggle={event => { if (event.currentTarget.open) setArchiveOpened(true); }}>
        <summary className="cursor-pointer p-4 font-semibold sm:px-6">Teks arsip, map dan halaman detail</summary>
        {archiveOpened && <LandingEditor section="projects_overview" />}
      </details>
      {showForm ? (
        <AdminCard
          key="project-form" feedback={feedback}
          title={editId ? `Edit proyek · ${items.find(item => item.id === editId)?.title || form.title}` : "Tambah proyek"}
          compactHeader
          preview={
            <AdminDraftPreview
              fill
              bilingual
              controls={
                <ImageUpload
                  value={form.image_url}
                  allowVideo
                  onChange={url => setForm(current => ({ ...current, image_url: url }))}
                  label="Unggah Sampul (Foto / Video)"
                  previewClassName="h-[3.875rem]"
                />
              }
            >
              {(lang) => (
                <DraftContentCard
                  title={(lang === "id" && form.title_id) || form.title}
                  subtitle={(lang === "id" && form.category_id) || form.category}
                  detail={(lang === "id" && form.desc_id) || form.description}
                  image={form.image_url}
                  imagePlaceholder="Unggah sampul untuk melihat tampilan proyek."
                >
                  {((lang === "id" && form.short_title_id?.trim()) || form.short_title?.trim()) && (
                    <p className="mt-1.5 inline-flex items-center rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                      Tab map · {(lang === "id" && form.short_title_id?.trim()) || form.short_title?.trim()}
                    </p>
                  )}
                  {(lang === "id" && form.tags_id?.length ? form.tags_id : form.tags ?? []).some(Boolean) && (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                      {(lang === "id" && form.tags_id?.length ? form.tags_id : form.tags ?? []).filter(Boolean).map((tag, index) => <li key={index}>{tag}</li>)}
                    </ul>
                  )}
                </DraftContentCard>
              )}
            </AdminDraftPreview>
          }
          bilingual
          defaultLanguage="en"
          actions={<AdminDraftActions resetLabel={editId ? "Kembalikan data tersimpan" : "Kosongkan formulir"}
              onTranslate={translateDraftFields(form, setForm, [["title_id", "title"], ["short_title_id", "short_title"], ["category_id", "category"], ["desc_id", "description"], ["tags_id", "tags"]])}
              onReset={() => {
                if (!confirmDiscard(dirty)) return;
                const original = items.find((item) => item.id === editId);
                if (original) handleEdit(original);
                else resetForm();
              }}
              disabled={isSubmitting}
            />}
          footer={<>
            <AdminBtn variant="secondary" onClick={() => { if (confirmDiscard(dirty)) closeForm(); }} disabled={isSubmitting}>Batal</AdminBtn>
            <AdminBtn onClick={handleSave} disabled={isSubmitting}>
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {editId ? "Simpan perubahan" : "Simpan dan edit detail"}
            </AdminBtn>
          </>}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <BilingualInput
              id="project-title"
              className="sm:col-span-2"
              label="Judul lengkap"
              required
              requiredLanguage="en"
              hint="Tampil di map dan halaman detail. Judul bahasa Inggris wajib diisi."
              value={{ id: form.title_id ?? "", en: form.title }}
              onChange={({ id, en }) => setForm({ ...form, title_id: id, title: en })}
            />
            <BilingualInput
              id="project-short-title"
              label="Judul tab"
              placeholder={{ id: "Mis. SIA Pendapatan UMKM", en: "e.g. MSME Revenue AIS" }}
              hint="Gunakan 2–3 kata. Kosongkan untuk memakai judul lengkap."
              value={{ id: form.short_title_id ?? "", en: form.short_title ?? "" }}
              onChange={({ id, en }) => setForm({ ...form, short_title_id: id, short_title: en })}
            />
            <BilingualInput
              id="project-category"
              label="Kategori"
              hint="Tampil pada map dan halaman detail proyek."
              value={{ id: form.category_id ?? "", en: form.category }}
              onChange={({ id, en }) => setForm({ ...form, category_id: id, category: en })}
            />

            <div className="col-span-full">
              <AdminFieldLabel htmlFor="project-cover">Alamat sampul</AdminFieldLabel>
              {isMediaCarouselValue(form.image_url) && mediaFieldUrl(form.image_url) ? (
                <p className="text-xs text-muted-foreground">Mode carousel aktif pada sampul proyek. Kelola slide di panel pratinjau di atas.</p>
              ) : (
                <AdminInput id="project-cover" {...feedback.field("project-cover")} value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })} />
              )}
            </div>
            <div className="col-span-full grid min-w-0 gap-3 rounded-xl border p-4">
              <AdminTitleInfo label="Galeri proyek" info="Unggah gambar atau tambahkan alamat gambar dan video. Sampul dan media dari editor detail juga muncul di penampil galeri.">
                <h3 className="font-semibold">Galeri proyek</h3>
              </AdminTitleInfo>
              {(form.gallery_images ?? []).map((url, index, images) =>
                <div key={index} className="grid min-w-0 gap-2 border-t pt-3">
                  <AdminFieldLabel htmlFor={"gallery-" + index}>Media {index + 1}</AdminFieldLabel>
                  {mediaUrl(url) && (isProjectVideo(url)
                    ? <PortfolioVideo controls preload="metadata" className="h-28 w-full rounded-lg bg-muted" src={url} />
                    : <img alt="" style={getMediaPresentationStyle(getSafeImageUrl(url))} className="h-28 w-full rounded-lg bg-muted object-contain" src={parseMediaPresentation(getSafeImageUrl(url)).cleanUrl} />)}
                  <AdminInput id={"gallery-" + index} {...feedback.field("gallery-" + index)} value={url} onChange={e =>
                    setForm({ ...form, gallery_images: images.map((value, i) => i === index ? e.target.value : value) })} />
                  <div className="flex flex-wrap justify-end gap-2">
                    {mediaUrl(url) && (
                      <Button type="button" variant="outline" size="sm" onClick={() => setGalleryEditor({ index, url, kind: isProjectVideo(url) ? "video" : "image" })}>
                        {isProjectVideo(url) ? <Clock className="size-3.5" /> : <Crop className="size-3.5" />}
                        {isProjectVideo(url) ? "Durasi" : "Crop / Geser"}
                      </Button>
                    )}
                    <Button type="button" variant="outline" size="sm" disabled={!index}
                      onClick={() => setForm({ ...form, gallery_images: arrayMove(images, index, index - 1) })}>Naik</Button>
                    <Button type="button" variant="outline" size="sm" disabled={index === images.length - 1}
                      onClick={() => setForm({ ...form, gallery_images: arrayMove(images, index, index + 1) })}>Turun</Button>
                    <Button type="button" variant="outline" size="sm" aria-label={"Hapus media " + (index + 1)}
                      onClick={() => setForm({ ...form, gallery_images: images.filter((_, i) => i !== index) })}><Trash2 /> Hapus</Button>
                  </div>
                </div>)}
              <MediaEditorDialog
                open={galleryEditor !== null}
                onOpenChange={(open) => { if (!open) setGalleryEditor(null); }}
                kind={galleryEditor?.kind ?? "image"}
                mediaUrl={galleryEditor?.url}
                label={`Galeri Media ${(galleryEditor?.index ?? 0) + 1}`}
                onApplyUrl={(nextUrl) => {
                  if (!galleryEditor) return;
                  setForm((current) => ({
                    ...current,
                    gallery_images: (current.gallery_images ?? []).map((item, idx) =>
                      idx === galleryEditor.index ? nextUrl : item,
                    ),
                  }));
                }}
              />
              <ImageUpload
                value=""
                allowVideo
                label="Unggah media galeri"
                resetKey={form.gallery_images?.length ?? 0}
                previewClassName="h-20"
                onChange={() => {}}
                onUploadMultiple={(urls) =>
                  setForm((current) => ({
                    ...current,
                    gallery_images: [...(current.gallery_images ?? []), ...urls],
                  }))
                }
              />
              <Button type="button" variant="outline" onClick={() => setForm({ ...form, gallery_images: [...(form.gallery_images ?? []), ""] })}>
                <Plus /> Tambah alamat media
              </Button>
            </div>
            {/* Baris Tautan Proyek: Live Demo + GitHub */}
            <div className="col-span-full sm:col-span-1">
              <AdminFieldLabel htmlFor="project-live">Tautan demo</AdminFieldLabel>
              <AdminInput id="project-live" {...feedback.field("project-live")}
                placeholder="https://..."
                value={form.live_url}
                onChange={(e) => setForm({ ...form, live_url: e.target.value })}
              />
            </div>
            <div className="col-span-full sm:col-span-1">
              <AdminFieldLabel htmlFor="project-repo">Tautan GitHub</AdminFieldLabel>
              <AdminInput id="project-repo" {...feedback.field("project-repo")}
                placeholder="https://github.com/..."
                value={form.github_url}
                onChange={(e) => setForm({ ...form, github_url: e.target.value })}
              />
            </div>

            <div className="col-span-full pt-2 border-t border-border/60">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Map dan halaman detail · Opsional
              </p>
              <div className="grid gap-4">
                <BilingualInput
                  id="project-description"
                  label="Deskripsi"
                  hint="Ringkasan pada map dan halaman detail."
                  multiline
                  rows={3}
                  value={{ id: form.desc_id ?? "", en: form.description }}
                  onChange={({ id, en }) => setForm({ ...form, desc_id: id, description: en })}
                />
                <BilingualInput
                  id="project-outputs"
                  label="Hasil utama"
                  hint="Tulis satu hasil per baris untuk bagian hasil utama."
                  multiline
                  rows={3}
                  value={{ id: (form.tags_id ?? []).join("\n"), en: (form.tags ?? []).join("\n") }}
                  onChange={({ id, en }) => setForm({ ...form, tags_id: id.split(/\r?\n/), tags: en.split(/\r?\n/) })}
                />
              </div>
            </div>
          </div>
        </AdminCard>
      ) : (
        <AdminCard
          key="project-list"
          title={`Daftar Proyek (${visibleItems.length})`}
          info={isReordering ? "Gunakan tombol Naik atau Turun. Seret pegangan atau tekan Spasi, gunakan panah, lalu tekan Spasi lagi untuk melepas." : undefined}
          compactHeader
          actions={
          <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 lg:w-auto lg:flex-1">
            {!isReordering && (
              <>
                <AdminListSearch label="Cari proyek" placeholder="Cari judul, kategori, atau hasil…" value={searchQuery} onChange={setSearchQuery} className="sm:min-w-[15rem] lg:max-w-xs" />
                <AdminSortDropdown
                  className="max-sm:flex-1 max-[360px]:[&_button]:gap-1 max-[360px]:[&_button]:px-2 max-[360px]:[&_button>svg:first-child]:hidden"
                  options={projectSortOptions}
                  sortBy={sortBy}
                  onSortByChange={setSortBy}
                  sortOrder={sortOrder}
                  onSortOrderChange={setSortOrder}
                />
              </>
            )}
            {isReordering ? (
              <>
                {pendingOrder.length > 0 && (
                  <AdminBtn
                    onClick={() =>
                      setConfirmModal({
                        isOpen: true,
                        title: "Simpan Urutan Baru?",
                        message: "Urutan baru akan langsung tampil di portofolio.",
                        saveOrder: true,
                        onConfirm: handleConfirmOrder,
                      })
                    }
                  >
                    <Check size={16} /> Simpan Urutan
                  </AdminBtn>
                )}
                <AdminBtn variant="secondary" onClick={() => { if (confirmDiscard(pendingOrder.length > 0)) handleDiscardOrder(); }}>
                  <X size={16} /> Batal
                </AdminBtn>
              </>
            ) : (
              <AdminBtn variant="secondary" disabled={isLoading || hasError || items.length < 2} onClick={() => setIsReordering(true)}>
                <GripVertical size={16} className="max-[360px]:hidden" />
                Atur semua proyek ({items.length})
              </AdminBtn>
            )}
          </div>
          }
        >

          {isReordering && <p role="status" className="mb-3 text-sm text-muted-foreground">Mengurutkan semua proyek ({items.length}). Pencarian dipulihkan setelah selesai.</p>}
          {isLoading ? (
            <div role="status" className="space-y-4">
              <span className="sr-only">Memuat daftar proyek…</span>
              {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-muted motion-safe:animate-pulse" />)}
            </div>
          ) : hasError ? (
            <AdminEmptyState icon={FolderKanban} title="Daftar proyek gagal dimuat" description={items.length ? "Data terakhir masih tersimpan. Muat ulang sebelum menyunting." : "Periksa koneksi lalu coba lagi."} actionLabel="Coba lagi" onAction={fetchItems} />
          ) : visibleItems.length === 0 ? (
            <AdminEmptyState
              icon={FolderKanban}
              title={items.length ? "Proyek tidak ditemukan" : "Belum Ada Proyek"}
              description={items.length ? "Coba kata kunci lain." : "Buat proyek pertama untuk ditampilkan di portofolio."}
              actionLabel={items.length ? "Hapus pencarian" : "Tambah proyek"} onAction={items.length ? () => setSearchQuery("") : openForm}
            />
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={isReordering ? handleDragEnd : () => {}}
            >
              <SortableContext
                items={visibleItems.map((i) => i.id!)}
                strategy={verticalListSortingStrategy}
              >
                <ul className="@container divide-y divide-border">
                  {visibleItems.map((item, index) => (
                    <ProjectRow key={item.id} item={item} index={index} onEdit={handleEdit}
                      position={{ index, total: visibleItems.length, move: moveProject }} onDelete={handleDelete} reordering={isReordering} />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          )}
        </AdminCard>
      )}
      <AdminConfirmModal
        isOpen={confirmModal?.isOpen || false}
        variant={confirmModal?.saveOrder ? "primary" : "danger"}
        confirmText={confirmModal?.saveOrder ? "Simpan urutan" : "Hapus proyek"}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />
    </div>
  );
}
