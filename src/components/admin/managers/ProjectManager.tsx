import { BilingualInput } from "../AdminBilingualInput";
import { AdminDraftActions, translateDraftFields } from "../AdminDraftActions";
import { AdminDraftPreview, DraftContentCard } from "../AdminDraftPreview";
import { useState, useEffect, useRef } from "react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Project } from "@/src/types/project";
import { translateToIndonesian } from "@/src/lib/translate";
import { translateArrayToIndonesian } from "@/src/lib/translate";
import { toast } from "sonner";
import { projectsApi } from "@/src/lib/api/projects";
import { useProjects } from "@/src/hooks/useProjects";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { auditLogger } from "@/src/lib/auditLogger";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  ExternalLink,
  Award,
  ListFilter,
  ChevronDown,
  Eye,
  GripVertical,
  FileText,
  FolderKanban,
  Save,
} from "lucide-react";
import {
  AdminCard,
  AdminFieldLabel,
  AdminInput,
  AdminBtn,
  AdminSelect,
  ImageUpload,
  AdminConfirmModal,
  AdminEmptyState,
  AdminPageHeader,
} from "../AdminSharedUI";
import { AdminListSearch, matchesListSearch } from "../AdminListControls";
import AdminSortDropdown, { SortOption } from "../AdminSortDropdown";
import { Tooltip } from "@/src/components/ui/Tooltip";

function SortableCard({
  item,
  onEdit,
  onDelete,
  onEditDetail,
  isDraggable = false,
}: {
  item: Project;
  onEdit: (item: Project) => void;
  onDelete: (id: string) => void;
  onEditDetail: (id: string) => void;
  isDraggable?: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: item.id! });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: transition || "transform 200ms ease",
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 999 : 1,
    scale: isDragging ? "1.05" : "1",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`p-5 rounded-2xl border bg-card group transition-all duration-200 relative flex flex-col h-full shadow-xs ${
        isDragging
          ? "border-primary cms-drag-glow cursor-grabbing"
          : "border-border/80 hover:border-primary/40 cursor-default"
      }`}
    >
      {/* Indikator posisi saat di-drag */}
      {isDraggable && (
        <div className="absolute inset-0 rounded-2xl bg-primary/10 border-2 border-primary border-dashed pointer-events-none z-10" />
      )}

      {/* Drag Handle */}
      {isDraggable && <Tooltip label="Drag to change order" side="top">
        <div
          {...attributes}
          {...listeners}
          className="absolute top-3.5 right-3.5 size-8 rounded-lg bg-background/85 backdrop-blur-sm border border-border cursor-grab active:cursor-grabbing text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all z-20 flex items-center justify-center"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
            <circle cx="5" cy="4" r="1.5" />
            <circle cx="11" cy="4" r="1.5" />
            <circle cx="5" cy="8" r="1.5" />
            <circle cx="11" cy="8" r="1.5" />
            <circle cx="5" cy="12" r="1.5" />
            <circle cx="11" cy="12" r="1.5" />
          </svg>
        </div>
      </Tooltip>}

      <div className="aspect-video w-full rounded-xl bg-muted mb-4 overflow-hidden border border-border/80 shrink-0">
        {item.image_url ? (
          <img
            src={getSafeImageUrl(item.image_url)}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
            No Image
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div>
            <h3 className="text-base font-bold text-foreground tracking-tight leading-snug line-clamp-1">
              {item.title}
            </h3>
            {(item.short_title_id || item.short_title) && (
              <p className="mt-1 text-[11px] font-medium text-primary/90 truncate">
                Tab Section 6: {item.short_title_id || item.short_title}
              </p>
            )}
          </div>
          {item.description && (
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {item.description}
            </p>
          )}
          {(item.tags ?? []).length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {(item.tags ?? []).map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] font-semibold"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3.5 flex flex-wrap items-center justify-end gap-2 border-t border-border/70 mt-auto">
          <AdminBtn variant="secondary" onClick={() => onEdit(item)}>
            <Edit2 size={14} /> Edit
          </AdminBtn>
          <AdminBtn variant="ghost" onClick={() => onEditDetail(item.id!)}>
            <FileText size={14} /> Detail
          </AdminBtn>
          <AdminBtn variant="danger" onClick={() => onDelete(item.id!)}>
            <Trash2 size={14} />
          </AdminBtn>
        </div>
      </div>
    </div>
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
  order: 0,
};

// ─── Projects Manager ─────────────────────────────────
export default function ProjectManager() {
  const navigate = useNavigate();
  const [dragSuccess, setDragSuccess] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<Project[]>([]);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const { items, setItems, fetchItems } = useProjects();
  const [form, setForm] = useState<Project>(INITIAL_PROJECT_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<string>("order");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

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
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    const newItems = arrayMove(items, oldIndex, newIndex);

    // Simpan urutan baru sementara, belum ke Supabase
    setPendingOrder(newItems);
    setItems(newItems);
  };

  const handleConfirmOrder = async () => {
    try {
      await projectsApi.updateOrder(pendingOrder);

      setPendingOrder([]);
      setConfirmModal(null);
      setIsReordering(false);
      setDragSuccess(true);

      auditLogger.log("Reorder Projects", "projects", "Urutan tampilan proyek berhasil diperbarui.");
      toast.success("Urutan proyek berhasil diperbarui!");

      setTimeout(() => setDragSuccess(false), 3000);
      fetchItems();
    } catch (err) {
      console.error(err);
      toast.error("Gagal memperbarui urutan");
    }
  };

  const handleDiscardOrder = () => {
    setPendingOrder([]);
    setIsReordering(false);
  };

  const resetForm = () => {
    setForm(INITIAL_PROJECT_FORM);
    setEditId(null);
  };
  
  const handleSave = async () => {
    if (!form.title.trim()) return toast.error("Judul proyek wajib diisi!");
    setIsSubmitting(true);
    try {
      const parsedTags = (form.tags ?? []).map((tag) => tag.trim()).filter(Boolean);
      const parsedTagsId = (form.tags_id ?? []).map((tag) => tag.trim()).filter(Boolean);
      const trimmedShortTitle = form.short_title?.trim() ?? "";

      const [title_id, short_title_id, desc_id, category_id, tags_id] = await Promise.all([
        form.title_id?.trim() || translateToIndonesian(form.title),
        form.short_title_id?.trim() || (trimmedShortTitle ? translateToIndonesian(trimmedShortTitle) : Promise.resolve("")),
        form.desc_id?.trim() || (form.description?.trim() ? translateToIndonesian(form.description) : Promise.resolve("")),
        form.category_id?.trim() || (form.category?.trim() ? translateToIndonesian(form.category) : Promise.resolve("")),
        parsedTagsId.length ? parsedTagsId : translateArrayToIndonesian(parsedTags),
      ]);

      const dataToSave = {
        title: form.title.trim(),
        title_id,
        short_title: trimmedShortTitle,
        short_title_id,
        description: form.description ?? "",
        desc_id,
        category: form.category ?? "",
        category_id,
        image_url: form.image_url ?? "",
        github_url: form.github_url?.trim() ?? "",
        live_url: form.live_url?.trim() ?? "",
        tags: parsedTags,
        tags_id,
        order: form.order,
      };

      let newProjectId = "";
      if (editId) {
        await projectsApi.update(editId, dataToSave);
        auditLogger.log("Update Project", "projects", `Proyek "${form.title}" berhasil diperbarui.`);
        toast.success("Proyek berhasil diperbarui!");
        resetForm();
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
        resetForm();
        fetchItems();
        if (newProjectId) {
          navigate(`/admin/projects/edit-detail/${newProjectId}`);
        }
      }
    } catch (err) {
      toast.error("Gagal menyimpan proyek");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (item: Project) => {
    setForm({
      ...INITIAL_PROJECT_FORM,
      ...item,
      short_title: item.short_title ?? "",
      short_title_id: item.short_title_id ?? "",
      description: item.description ?? "",
      desc_id: item.desc_id ?? "",
      category: item.category ?? "",
      category_id: item.category_id ?? "",
      image_url: item.image_url ?? "",
      github_url: item.github_url ?? "",
      live_url: item.live_url ?? "",
      tags: item.tags ?? [],
      tags_id: item.tags_id ?? [],
    });
    setEditId(item.id!);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Proyek secara Permanen?",
      message: "Proyek ini akan dihapus secara permanen dan tidak dapat dikembalikan.",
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

  const visibleItems = isReordering ? items : displayedItems;

  return (
    <div className="flex flex-col gap-6">
      {/* ── Page Header ── */}
      <AdminPageHeader
        title="Proyek Saya"
        subtitle="Kelola showcase Proyek Saya (Section 6): judul singkat tab, judul lengkap, kategori, media sampul, tautan proyek, dan rincian studi kasus."
        icon={FolderKanban}
      />

      <AdminCard
        title={editId ? "Edit Proyek" : "Tambah Proyek Baru"}
        compactHeader
        preview={
          <AdminDraftPreview
            fill
            bilingual
            controls={
              <ImageUpload
                value={form.image_url}
                onChange={(url) => setForm({ ...form, image_url: url })}
                label="Unggah Sampul Proyek"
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
                {((lang === "id" ? form.short_title_id : form.short_title)?.trim() || form.short_title?.trim() || form.short_title_id?.trim()) && (
                  <p className="mt-1.5 inline-flex items-center rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                    Tab Section 6: {(lang === "id" && form.short_title_id?.trim()) || form.short_title?.trim() || form.short_title_id}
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
        actions={<AdminDraftActions
            onTranslate={translateDraftFields(form, setForm, [["title_id", "title"], ["short_title_id", "short_title"], ["category_id", "category"], ["desc_id", "description"], ["tags_id", "tags"]])}
            onReset={resetForm}
            disabled={isSubmitting}
          />}
        footer={<>
          <AdminBtn onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Simpan Proyek
          </AdminBtn>
        </>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <BilingualInput
            id="project-title"
            label="Judul Proyek (Lengkap)"
            required
            requiredLanguage="en"
            hint="Ditampilkan saat hover pada box media Section 6 & sebagai judul halaman detail."
            value={{ id: form.title_id ?? "", en: form.title }}
            onChange={({ id, en }) => setForm({ ...form, title_id: id, title: en })}
          />
          <BilingualInput
            id="project-short-title"
            label="Judul Singkat (Tab Section 6)"
            placeholder={{ id: "Mis. SIA Pendapatan UMKM", en: "e.g. MSME Revenue AIS" }}
            hint="Tampil pada bilah tab navigasi Section 6 (disarankan 2–3 kata agar tidak bertabrakan). Jika dikosongkan, memakai judul lengkap."
            value={{ id: form.short_title_id ?? "", en: form.short_title ?? "" }}
            onChange={({ id, en }) => setForm({ ...form, short_title_id: id, short_title: en })}
          />
          <BilingualInput
            id="project-category"
            label="Kategori Proyek"
            hint="Tampil di atas judul saat hover box media Section 6 & badge halaman detail."
            value={{ id: form.category_id ?? "", en: form.category }}
            onChange={({ id, en }) => setForm({ ...form, category_id: id, category: en })}
          />

          {/* Baris Tautan Proyek: Live Demo + GitHub */}
          <div className="col-span-full sm:col-span-1">
            <AdminFieldLabel>Live Demo URL (Tautan Utama)</AdminFieldLabel>
            <AdminInput
              placeholder="https://..."
              value={form.live_url}
              onChange={(e) => setForm({ ...form, live_url: e.target.value })}
            />
          </div>
          <div className="col-span-full sm:col-span-1">
            <AdminFieldLabel>GitHub URL (Cadangan / Detail)</AdminFieldLabel>
            <AdminInput
              placeholder="https://github.com/..."
              value={form.github_url}
              onChange={(e) => setForm({ ...form, github_url: e.target.value })}
            />
          </div>

          {/* Field Opsional: Hanya dipakai oleh Halaman Detail (/project/:id) & Section Legacy */}
          <div className="col-span-full pt-2 border-t border-border/60">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Opsional — Hanya Tampil di Halaman Detail Proyek (/project/:id)
            </p>
            <div className="grid gap-4">
              <BilingualInput
                id="project-description"
                label="Deskripsi"
                hint="Tidak ditampilkan di Section 6 Proyek Saya; tampil di subjudul halaman Detail Proyek."
                multiline
                rows={3}
                value={{ id: form.desc_id ?? "", en: form.description }}
                onChange={({ id, en }) => setForm({ ...form, desc_id: id, description: en })}
              />
              <BilingualInput
                id="project-outputs"
                label="Hasil Utama / Output Kritis"
                hint="Tidak ditampilkan di Section 6 Proyek Saya; tampil di sidebar halaman Detail Proyek. Satu poin per baris."
                multiline
                rows={3}
                value={{ id: (form.tags_id ?? []).join("\n"), en: (form.tags ?? []).join("\n") }}
                onChange={({ id, en }) => setForm({ ...form, tags_id: id.split(/\r?\n/), tags: en.split(/\r?\n/) })}
              />
            </div>
          </div>
        </div>
        {dragSuccess && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[999] bg-green-500/20 border border-green-500/40 text-green-400 px-6 py-3 rounded-2xl font-bold text-sm backdrop-blur-xl shadow-2xl flex items-center gap-3 animate-fade-in">
            <Check size={18} /> The order has been successfully saved!
          </div>
        )}
      </AdminCard>

      {/* Tombol Edit Urutan & Sort Toolbar */}
      <AdminCard
        title={`Daftar Proyek (${visibleItems.length})`}
        compactHeader
        actions={
        <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 lg:w-auto lg:flex-1">
          {!isReordering && (
            <>
              <AdminListSearch label="Cari proyek" placeholder="Cari judul, kategori, atau hasil…" value={searchQuery} onChange={setSearchQuery} className="lg:max-w-xs" />
              <AdminSortDropdown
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
                      message: "Urutan project akan diperbarui dan langsung terlihat di halaman portfolio.",
                      onConfirm: handleConfirmOrder,
                    })
                  }
                >
                  <Check size={16} /> Simpan Urutan
                </AdminBtn>
              )}
              <AdminBtn variant="secondary" onClick={handleDiscardOrder}>
                <X size={16} /> Batal
              </AdminBtn>
            </>
          ) : (
            <AdminBtn variant="secondary" onClick={() => setIsReordering(true)}>
              <GripVertical size={16} />
              Edit Urutan
            </AdminBtn>
          )}
        </div>
        }
      >

        {visibleItems.length === 0 ? (
          <AdminEmptyState
            icon={FolderKanban}
            title={items.length ? "Proyek tidak ditemukan" : "Belum Ada Proyek"}
            description={items.length ? "Coba kata kunci lain." : "Tambahkan proyek baru melalui formulir di atas."}
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={isReordering ? handleDragEnd : () => {}}
          >
            <SortableContext
              items={visibleItems.map((i) => i.id!)}
              strategy={rectSortingStrategy}
            >
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {visibleItems.map((item) => (
                  <SortableCard
                    key={item.id}
                    item={item}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onEditDetail={(id) => navigate(`/admin/projects/edit-detail/${id}`)}
                    isDraggable={isReordering}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </AdminCard>

      {/* Custom Confirmation Modal */}
      <AdminConfirmModal
        isOpen={confirmModal?.isOpen || false}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />

      {/* Notifikasi Sukses */}
      {dragSuccess && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[999] bg-green-500/20 border border-green-500/40 text-green-400 px-8 py-4 rounded-2xl font-bold text-sm backdrop-blur-xl shadow-2xl flex items-center gap-3">
          <Check size={18} /> Urutan berhasil disimpan!
        </div>
      )}
    </div>
  );
}
