import { useState, useEffect, useRef } from "react";
import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Experience } from "@/src/types/experience";
import { translateToIndonesian } from "@/src/lib/translate";
import { translateArrayToIndonesian } from "@/src/lib/translate";
import { toast } from "sonner";
import { experienceApi } from "@/src/lib/api/experience";
import { useExperience } from "@/src/hooks/useExperience";
import { cn } from "@/src/lib/utils";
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
  Briefcase,
  Building2,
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

function SortableExperienceCard({
  item,
  onEdit,
  onDelete,
  isDraggable = false,
}: {
  item: Experience;
  onEdit: (item: Experience) => void;
  onDelete: (id: string) => void;
  isDraggable?: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id! });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: transition || "transform 200ms ease",
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 999 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`p-5 bg-card border rounded-2xl relative group overflow-hidden transition-all duration-200 shadow-xs ${isDragging ? "border-primary shadow-[0_0_24px_rgba(59,130,246,0.2)]" : "border-border/80 hover:border-primary/40"}`}
    >
      {isDraggable && (
        <Tooltip label="Drag to reorder" side="top">
          <div
            {...attributes}
            {...listeners}
            className="absolute top-4 left-4 size-8 rounded-lg bg-muted/60 border border-border cursor-grab active:cursor-grabbing text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all flex items-center justify-center"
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
      )}

      <div className="flex items-start justify-between gap-4">
        <div className={cn("flex items-start gap-3.5 min-w-0 flex-1", isDraggable && "pl-10")}>
          <div
            className={`size-11 rounded-xl flex items-center justify-center shrink-0 border ${item.type === "work" ? "bg-primary/10 border-primary/20 text-primary" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"}`}
          >
            {item.type === "work" ? (
              <Briefcase size={20} />
            ) : (
              <Building2 size={20} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold text-foreground tracking-tight leading-snug">
                {item.role}
              </h3>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${item.type === "work" ? "bg-primary/10 text-primary border-primary/20" : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"}`}
              >
                {item.type === "work" ? "Professional" : "Organizational"}
              </span>
            </div>
            <p className="text-xs font-medium text-muted-foreground mt-0.5">
              {item.company}
              <span className="mx-1.5 opacity-50">•</span>
              <span className="font-mono text-[11px]">
                {item.start_date} — {item.end_date}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Tooltip label="Edit Pengalaman" side="top">
            <button
              type="button"
              onClick={() => onEdit(item)}
              aria-label="Edit Pengalaman"
              className="size-8 rounded-xl bg-muted/50 hover:bg-primary/15 text-muted-foreground hover:text-primary border border-border transition-all flex items-center justify-center cursor-pointer"
            >
              <Edit2 size={14} />
            </button>
          </Tooltip>
          <Tooltip label="Hapus Pengalaman" side="top">
            <button
              type="button"
              onClick={() => onDelete(item.id!)}
              aria-label="Hapus Pengalaman"
              className="size-8 rounded-xl bg-muted/50 hover:bg-destructive/15 text-muted-foreground hover:text-destructive border border-border transition-all flex items-center justify-center cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </Tooltip>
        </div>
      </div>

      {Array.isArray(item.details) && item.details.length > 0 && (
        <ul className={cn("space-y-1.5 mt-3.5 pt-3 border-t border-border/60", isDraggable ? "pl-10" : "pl-[58px]")}>
          {item.details.slice(0, 2).map((point: string, i: number) => (
            <li
              key={i}
              className="text-muted-foreground text-xs flex items-start gap-2 leading-relaxed"
            >
              <span className="text-primary mt-0.5 shrink-0">•</span>
              <span className="line-clamp-1">{point}</span>
            </li>
          ))}
          {item.details.length > 2 && (
            <li className="text-muted-foreground/70 text-[11px] pl-3.5">
              +{item.details.length - 2} poin lainnya
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
export default function ExperienceManager() {
  const { items, setItems, isLoading, fetchItems } = useExperience();
  const [isReordering, setIsReordering] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<Experience[]>([]);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const [dragSuccess, setDragSuccess] = useState(false);
  const [form, setForm] = useState<Experience>({
    company: "",
    role: "",
    type: "work",
    start_date: "",
    end_date: "",
    location: "",
    logo_url: "",
    details: [],
    role_id: "",
    company_id: "",
    location_id: "",
    details_id: [],
    order: 0,
  });
  const [editId, setEditId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sortBy, setSortBy] = useState<string>("order");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const expSortOptions: SortOption[] = [
    { label: "Urutan Kustom (Default)", value: "order" },
    { label: "Role / Jabatan", value: "role" },
    { label: "Company / Organisasi", value: "company" },
    { label: "Tipe Pengalaman", value: "type" },
    { label: "Periode (Start Date)", value: "start_date" },
  ];

  const sortedExperiences = [...items].sort((a, b) => {
    if (sortBy === "role") {
      const valA = (a.role || "").toLowerCase();
      const valB = (b.role || "").toLowerCase();
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    if (sortBy === "company") {
      const valA = (a.company || "").toLowerCase();
      const valB = (b.company || "").toLowerCase();
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    if (sortBy === "type") {
      const valA = (a.type || "").toLowerCase();
      const valB = (b.type || "").toLowerCase();
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    if (sortBy === "start_date") {
      const valA = (a.start_date || "").toLowerCase();
      const valB = (b.start_date || "").toLowerCase();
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
    setPendingOrder(newItems);
    setItems(newItems);
  };

  const handleConfirmOrder = async () => {
    try {
      await Promise.all(
        pendingOrder.map((item, index) =>
          experienceApi.updateOrder(item.id!, index + 1)
        ),
      );
      setPendingOrder([]);
      setConfirmModal(null);
      setIsReordering(false);
      setDragSuccess(true);
      setTimeout(() => setDragSuccess(false), 3000);
      toast.success("Urutan berhasil diperbarui!");
      fetchItems();
    } catch (err) {
      console.error(err);
      toast.error("Gagal memperbarui urutan");
    }
  };

  const handleDiscardOrder = () => {
    fetchItems();
    setPendingOrder([]);
    setIsReordering(false);
  };

  const resetForm = () => {
    setForm({
      company: "",
      role: "",
      type: "work",
      start_date: "",
      end_date: "",
      location: "",
      logo_url: "",
      details: [],
      role_id: "",
      company_id: "",
      location_id: "",
      details_id: [],
      order: 0,
    });
    setEditId(null);
  };

  const handleSave = async () => {
    if (!form.role || !form.company)
      return toast.error("Role dan Company wajib diisi");
    setIsSubmitting(true);
    try {
      const [role_id, company_id, details_id] = await Promise.all([
        translateToIndonesian(form.role),
        translateToIndonesian(form.company),
        translateArrayToIndonesian(form.details),
      ]);

      const dataToSave = { ...form, role_id, company_id, details_id };

      if (editId) {
        // Zul, pastikan di src/lib/api/experience.ts kamu sudah menambahkan fungsi update ya!
        await experienceApi.update(editId, dataToSave);
        toast.success("Perubahan berhasil disimpan!");
      } else {
        const maxOrder =
          items.length > 0
            ? Math.max(...items.map((i) => i.order || 0)) + 1
            : 1;
        await experienceApi.create({ ...dataToSave, order: maxOrder });
        toast.success("Pengalaman baru ditambahkan");
      }
      resetForm();
      fetchItems();
    } catch (err) {
      console.error(err);
      toast.error("Gagal menyimpan data");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (item: Experience) => {
    setForm(item);
    setEditId(item.id!);
  };
  const handleDelete = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Pengalaman Kerja / Organisasi?",
      message: "Apakah Anda yakin ingin menghapus riwayat pengalaman ini secara permanen?",
      onConfirm: async () => {
        try {
          await experienceApi.delete(id);
          toast.success("Pengalaman berhasil dihapus");
          fetchItems();
        } catch (err) {
          toast.error("Gagal menghapus data");
        }
        setConfirmModal(null);
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* ── Page Header ── */}
      <AdminPageHeader
        title="Career & Experience"
        subtitle="Kelola riwayat karir profesional, pengalaman organisasi, dan rekam jejak kepemimpinan."
        icon={Briefcase}
      />

      <AdminCard
        title={editId ? "Edit Operational Role" : "Add Operational Role"}
        description="Kelola riwayat pengalaman kerja, organisasi, durasi, dan poin pencapaian."
        icon={Briefcase}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
          <div>
            <AdminFieldLabel required>Company / Organization</AdminFieldLabel>
            <AdminInput
              placeholder="Entity name..."
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
            />
          </div>
          <div>
            <AdminFieldLabel required>Role / Position</AdminFieldLabel>
            <AdminInput
              placeholder="System Architect..."
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            />
          </div>
          <div>
            <AdminFieldLabel required>Type</AdminFieldLabel>
            <AdminSelect
              value={form.type}
              onChange={(e) =>
                setForm({ ...form, type: e.target.value as "work" | "org" })
              }
            >
              <option value="work">Professional Experience</option>
              <option value="org">Organizational Record</option>
            </AdminSelect>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <AdminFieldLabel required>Start</AdminFieldLabel>
              <AdminInput
                placeholder="Jan 2023"
                value={form.start_date}
                onChange={(e) =>
                  setForm({ ...form, start_date: e.target.value })
                }
              />
            </div>
            <div>
              <AdminFieldLabel>End</AdminFieldLabel>
              <AdminInput
                placeholder="Present"
                value={form.end_date}
                onChange={(e) =>
                  setForm({ ...form, end_date: e.target.value })
                }
              />
            </div>
          </div>

          <div className="col-span-full">
            <AdminFieldLabel>Location</AdminFieldLabel>
            <AdminInput
              placeholder="Bogor City, ID"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Detail Points (Satu Baris = Satu Poin)</AdminFieldLabel>
            <textarea
              placeholder={
                "Managed tax calculations\nProcessed invoices\nFiled reports"
              }
              value={form.details.join("\n")}
              onChange={(e) =>
                setForm({
                  ...form,
                  details: e.target.value
                    .split("\n")
                    .map((s) => s.trim())
                    .filter((s) => s !== ""),
                })
              }
              rows={5}
              className="w-full h-32 bg-field-bg border border-border rounded-2xl px-4 py-3 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all resize-none"
            />
          </div>

          <div>
            <AdminFieldLabel>Logo</AdminFieldLabel>
            <ImageUpload
              value={form.logo_url}
              onChange={(url) => setForm({ ...form, logo_url: url })}
              label="Upload Logo"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-border">
          {editId && (
            <AdminBtn
              variant="secondary"
              onClick={() => {
                setEditId(null);
                setForm({
                  company: "",
                  role: "",
                  type: "work",
                  start_date: "",
                  end_date: "",
                  location: "",
                  logo_url: "",
                  details: [],
                  role_id: "",
                  company_id: "",
                  location_id: "",
                  details_id: [],
                });
              }}
            >
              Batal
            </AdminBtn>
          )}
          <AdminBtn onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Simpan Pengalaman
          </AdminBtn>
        </div>
      </AdminCard>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h3 className="text-foreground font-black uppercase tracking-widest text-sm">
          {items.length} Experiences
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          {!isReordering && (
            <AdminSortDropdown
              options={expSortOptions}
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
                      message: "Urutan pengalaman akan diperbarui dan langsung terlihat di halaman portfolio.",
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
          icon={Briefcase}
          title="Belum Ada Pengalaman"
          description="Tambahkan riwayat pengalaman kerja Anda melalui formulir di atas untuk menampilkannya pada portfolio."
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={isReordering ? handleDragEnd : () => {}}
        >
          <SortableContext
            items={(isReordering ? items : sortedExperiences).map((i) => i.id!)}
            strategy={rectSortingStrategy}
          >
            <div className="space-y-6">
              {(isReordering ? items : sortedExperiences).map((item) => (
                <SortableExperienceCard
                  key={item.id}
                  item={item}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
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
