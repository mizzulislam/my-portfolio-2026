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
  AdminTextArea,
  AdminSelect,
  ImageUpload,
  AdminConfirmModal,
  AdminEmptyState,
  AdminPageHeader,
} from "../AdminSharedUI";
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
          ? "border-primary shadow-[0_0_24px_rgba(59,130,246,0.2)] cursor-grabbing"
          : "border-border/80 hover:border-primary/40 cursor-default"
      }`}
    >
      {/* Indikator posisi saat di-drag */}
      {isDraggable && (
        <div className="absolute inset-0 rounded-2xl bg-primary/10 border-2 border-primary border-dashed pointer-events-none z-10" />
      )}

      {/* Drag Handle */}
      <Tooltip label="Drag to change order" side="top">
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
      </Tooltip>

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
          <h3 className="text-base font-bold text-foreground tracking-tight leading-snug line-clamp-1">
            {item.title}
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
            {item.description}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] font-semibold"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-3.5 flex flex-wrap items-center gap-2 border-t border-border/70 mt-auto">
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
  const [form, setForm] = useState<Project>({
    title: "",
    title_id: "",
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
  });
  const [editId, setEditId] = useState<string | null>(null);
  const [tagsInput, setTagsInput] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sortBy, setSortBy] = useState<string>("order");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const projectSortOptions: SortOption[] = [
    { label: "Urutan Kustom (Default)", value: "order" },
    { label: "Judul Proyek (Title)", value: "title" },
    { label: "Kategori (Category)", value: "category" },
  ];

  const displayedItems = [...items].sort((a, b) => {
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
    setForm({
      title: "",
      title_id: "",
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
    });
    setTagsInput("");
    setEditId(null);
  };
  
  const handleSave = async () => {
    if (!form.title.trim()) return toast.error("Judul proyek wajib diisi!");
    setIsSubmitting(true);
    try {
      const parsedTags = tagsInput
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const [title_id, desc_id, category_id, tags_id] = await Promise.all([
        translateToIndonesian(form.title),
        translateToIndonesian(form.description),
        translateToIndonesian(form.category),
        translateArrayToIndonesian(parsedTags),
      ]);

      const dataToSave = { ...form, tags: parsedTags, title_id, desc_id, category_id, tags_id };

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
    setForm(item);
    setTagsInput(item.tags ? item.tags.join("\n") : "");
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

  return (
    <div className="flex flex-col gap-6">
      {/* ── Page Header ── */}
      <AdminPageHeader
        title="Featured Projects"
        subtitle="Kelola portofolio karya, kategori proyek, tautan live demo, dan rincian studi kasus."
        icon={FolderKanban}
      />

      <AdminCard
        title={editId ? "Edit Project" : "Add New Project"}
        description="Tambahkan atau perbarui karya proyek, kategori, tautan demo, dan gambar sampul."
        icon={Plus}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <div className="col-span-full md:col-span-1">
            <AdminFieldLabel required>Project Title</AdminFieldLabel>
            <AdminInput
              placeholder="Enter project title..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="col-span-full md:col-span-1">
            <AdminFieldLabel>Project Category</AdminFieldLabel>
            <AdminInput
              placeholder="Personal Project, Capstone, Web..."
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>

          {/* Baris 2: Description */}
          <div className="col-span-full">
            <AdminFieldLabel required>Description</AdminFieldLabel>
            <AdminTextArea
              placeholder="Write a short description..."
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          {/* Baris 3: GitHub + Live Demo */}
          <div className="col-span-full md:col-span-1">
            <AdminFieldLabel>GitHub URL</AdminFieldLabel>
            <AdminInput
              placeholder="https://github.com/..."
              value={form.github_url}
              onChange={(e) => setForm({ ...form, github_url: e.target.value })}
            />
          </div>
          <div className="col-span-full md:col-span-1">
            <AdminFieldLabel>Live Demo URL</AdminFieldLabel>
            <AdminInput
              placeholder="https://..."
              value={form.live_url}
              onChange={(e) => setForm({ ...form, live_url: e.target.value })}
            />
          </div>

          {/* Baris 4: Critical Outputs */}
          <div className="col-span-full">
            <AdminFieldLabel>Critical Outputs</AdminFieldLabel>
            <AdminTextArea
              placeholder="Enter critical outputs (one per line)..."
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>

          {/* Baris 5: Project Image — di atas button */}
          <div className="col-span-full">
            <AdminFieldLabel>Project Image</AdminFieldLabel>
            <ImageUpload
              value={form.image_url}
              onChange={(url) => setForm({ ...form, image_url: url })}
              label="Upload Project Image"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-border/70">
          {editId && (
            <AdminBtn
              variant="secondary"
              onClick={() => {
                setEditId(null);
                setForm({
                  title: "",
                  title_id: "",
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
                });
                setTagsInput("");
              }}
            >
              <X size={18} /> Batal
            </AdminBtn>
          )}
          <AdminBtn onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Simpan Proyek
          </AdminBtn>
        </div>
        {dragSuccess && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[999] bg-green-500/20 border border-green-500/40 text-green-400 px-6 py-3 rounded-2xl font-bold text-sm backdrop-blur-xl shadow-2xl flex items-center gap-3 animate-fade-in">
            <Check size={18} /> The order has been successfully saved!
          </div>
        )}
      </AdminCard>

      {/* Tombol Edit Urutan & Sort Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h3 className="text-foreground font-black uppercase tracking-widest text-sm">
          {items.length} Projects
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          {!isReordering && (
            <AdminSortDropdown
              options={projectSortOptions}
              sortBy={sortBy}
              onSortByChange={setSortBy}
              sortOrder={sortOrder}
              onSortOrderChange={setSortOrder}
            />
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
      </div>

      {items.length === 0 ? (
        <AdminEmptyState
          icon={FolderKanban}
          title="Belum Ada Proyek"
          description="Tambahkan proyek baru melalui formulir di atas untuk menampilkannya pada portfolio Anda."
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={isReordering ? handleDragEnd : () => {}}
        >
          <SortableContext
            items={(isReordering ? items : displayedItems).map((i) => i.id!)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(isReordering ? items : displayedItems).map((item) => (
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
