import { BilingualInput } from "../AdminBilingualInput";
import { AdminDraftActions, translateDraftFields } from "../AdminDraftActions";
import { AdminDraftPreview, DraftContentCard } from "../AdminDraftPreview";
import { PeriodCalendarField } from "./EducationPeriodField";
import { useState, useEffect, useRef } from "react";
import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Experience } from "@/src/types/experience";
import { toast } from "sonner";
import { experienceApi } from "@/src/lib/api/experience";
import { useExperience } from "@/src/hooks/useExperience";
import { cn } from "@/src/lib/utils";
import { formatEducationDate, parseEducationDate } from "@/src/features/education/educationPeriod";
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
  AdminBtn,
  ImageUpload,
  AdminConfirmModal,
  AdminEmptyState,
  AdminPageHeader,
} from "../AdminSharedUI";
import { AdminListFilter, AdminListSearch, matchesListSearch } from "../AdminListControls";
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
export default function ExperienceManager({ type, onOpenDesk }: { type: Experience["type"]; onOpenDesk: () => void }) {
  const { items, isLoading, fetchItems } = useExperience(type);
  const pageTitle = type === "work" ? "Work Experience" : "Organizational Experience";
  const entityLabel = type === "work" ? "Perusahaan / instansi" : "Organisasi";
  const periodLabel = type === "work" ? "Periode Kerja" : "Periode Organisasi";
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
    type,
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
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [sortBy, setSortBy] = useState<string>("order");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const expSortOptions: SortOption[] = [
    { label: "Urutan kustom", value: "order" },
    { label: "Jabatan", value: "role" },
    { label: entityLabel, value: "company" },
    { label: "Tanggal Mulai", value: "start_date" },
  ];

  const query = searchQuery.trim().toLocaleLowerCase();
  const locationOptions = [
    { value: "all", label: "Semua lokasi" },
    ...[...new Set(items.map((item) => item.location?.trim() || item.location_id?.trim()).filter((location): location is string => Boolean(location)))]
      .sort((a, b) => a.localeCompare(b))
      .map((location) => ({ value: location, label: location })),
  ];
  const activeLocation = locationOptions.some((option) => option.value === locationFilter) ? locationFilter : "all";
  const filteredItems = items.filter((item) => {
    const location = item.location?.trim() || item.location_id?.trim();
    return (activeLocation === "all" || location === activeLocation) && (!query || matchesListSearch(query,
      item.role, item.role_id, item.company, item.company_id, item.location, item.location_id,
      ...(item.details ?? []), ...(item.details_id ?? []),
    ));
  });
  const sortedExperiences = filteredItems.sort((a, b) => {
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
    if (sortBy === "start_date") {
      const valA = parseEducationDate(a.start_date ?? "") || (a.start_date ?? "").toLowerCase();
      const valB = parseEducationDate(b.start_date ?? "") || (b.start_date ?? "").toLowerCase();
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    const orderA = a.order ?? 0;
    const orderB = b.order ?? 0;
    return sortOrder === "asc" ? orderA - orderB : orderB - orderA;
  });
  const reorderItems = pendingOrder.length > 0
    ? pendingOrder
    : [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const visibleItems = isReordering ? reorderItems : sortedExperiences;

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = reorderItems.findIndex((item) => item.id === active.id);
    const newIndex = reorderItems.findIndex((item) => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    setPendingOrder(arrayMove(reorderItems, oldIndex, newIndex));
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
    setPendingOrder([]);
    setIsReordering(false);
  };

  const resetForm = () => {
    setForm({
      company: "",
      role: "",
      type,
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
    if (!form.role.trim() || !form.company.trim())
      return toast.error("Jabatan dan instansi wajib diisi.");
    if (!editId && !form.start_date?.trim())
      return toast.error("Pilih tanggal mulai pengalaman.");
    setIsSubmitting(true);
    try {
      const dataToSave = {
        ...form,
        type,
        company: form.company.trim(),
        role: form.role.trim(),
        company_id: (form.company_id ?? "").trim(),
        role_id: (form.role_id ?? "").trim(),
        location_id: (form.location_id ?? "").trim(),
        details: (form.details ?? []).map((point) => point.trim()).filter(Boolean),
        details_id: (form.details_id ?? []).map((point) => point.trim()).filter(Boolean),
      };

      if (editId) {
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
        title={pageTitle}
        subtitle={type === "work" ? "Kelola riwayat kerja, magang, dan kontribusi profesional." : "Kelola jabatan, kegiatan, dan kontribusi organisasi."}
        icon={Briefcase}
        actions={<AdminBtn variant="secondary" onClick={onOpenDesk}>Meja Kerja &amp; Dialog</AdminBtn>}
      />

      <AdminCard
        title={editId ? "Edit Pengalaman" : "Tambah Pengalaman"}
        compactHeader
        preview={
          <AdminDraftPreview
            fill
            bilingual
            controls={
              <ImageUpload
                value={form.logo_url ?? ""}
                onChange={(url) => setForm({ ...form, logo_url: url })}
                label="Unggah Logo"
                previewClassName="h-[3.875rem]"
              />
            }
          >
            {(lang) => {
              const company = (lang === "id" && form.company_id) || form.company;
              const role = (lang === "id" && form.role_id) || form.role;
              const location = (lang === "id" && form.location_id) || form.location;
              const translatedPoints = form.details_id?.filter((point) => point.trim()) ?? [];
              const points = lang === "id" && translatedPoints.length
                ? translatedPoints
                : (form.details ?? []).filter((point) => point.trim());
              const period = [form.start_date, form.end_date].filter(Boolean).map((date) => {
                const parsed = parseEducationDate(date);
                if (parsed) return formatEducationDate(parsed, lang);
                if (lang === "id" && /^(now|present|current)$/i.test(date)) return "Sekarang";
                return date;
              }).join(" – ");

              if (!company && !role && !period && !location && !form.logo_url && !points.length) {
                return <p className="grid flex-1 place-items-center p-5 text-center text-sm text-muted-foreground">Isi formulir untuk melihat pratinjau pengalaman.</p>;
              }

              return (
                <DraftContentCard title={company} subtitle={role} image={form.logo_url} imageStyle="icon" iconFill detail={period}>
                  {location && <p className="text-sm text-muted-foreground">{location}</p>}
                  {points.length > 0 && (
                    <ul className="list-disc space-y-1 pl-4 text-sm">
                      {points.map((point, index) => <li key={index}>{point}</li>)}
                    </ul>
                  )}
                </DraftContentCard>
              );
            }}
          </AdminDraftPreview>
        }
        bilingual
        defaultLanguage="en"
        actions={<AdminDraftActions
            onTranslate={translateDraftFields(form, setForm, [["role_id", "role"], ["company_id", "company"], ["location_id", "location"], ["details_id", "details"]])}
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
            Simpan Pengalaman
          </AdminBtn>
        </>}
      >
        <div className="flex flex-col gap-4 lg:h-full">
          <div className="grid gap-4 sm:grid-cols-2">
            <BilingualInput id="exp-company" label={entityLabel} required requiredLanguage="en" value={{ id: form.company_id ?? "", en: form.company }} onChange={({ id, en }) => setForm({ ...form, company_id: id, company: en })} />
            <BilingualInput id="exp-role" label="Jabatan" required requiredLanguage="en" value={{ id: form.role_id ?? "", en: form.role }} onChange={({ id, en }) => setForm({ ...form, role_id: id, role: en })} />
            <PeriodCalendarField
              id="experience-period"
              label={periodLabel}
              value={[form.start_date, form.end_date].filter(Boolean).join(" – ")}
              savedStart={parseEducationDate(form.start_date ?? "")}
              savedEnd={parseEducationDate(form.end_date ?? "")}
              ongoingLabel="Masih berlangsung"
              onSelect={(start, end) => setForm((current) => ({
                ...current,
                start_date: formatEducationDate(start, "en"),
                end_date: end ? formatEducationDate(end, "en") : "Present",
              }))}
            />
            <BilingualInput id="exp-location" label="Lokasi" value={{ id: form.location_id ?? "", en: form.location ?? "" }} onChange={({ id, en }) => setForm({ ...form, location_id: id, location: en })} />
          </div>
          <BilingualInput
            id="exp-details"
            className="lg:flex-1"
            label="Kontribusi"
            placeholder={{ id: "Satu poin per baris.", en: "Satu poin per baris." }}
            multiline
            rows={9}
            fill
            value={{ id: (form.details_id ?? []).join("\n"), en: (form.details ?? []).join("\n") }}
            onChange={({ id, en }) => setForm({ ...form, details_id: id.split(/\r?\n/), details: en.split(/\r?\n/) })}
          />
        </div>

      </AdminCard>

      <AdminCard
        title={`Daftar Pengalaman (${visibleItems.length})`}
        compactHeader
        actions={
        <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 lg:w-auto lg:flex-1">
          {!isReordering && (
            <>
              <AdminListSearch label="Cari pengalaman" placeholder="Cari jabatan, instansi, atau kontribusi…" value={searchQuery} onChange={setSearchQuery} className="lg:max-w-xs" />
              {locationOptions.length > 1 && <AdminListFilter label="Filter lokasi pengalaman" heading="Lokasi" options={locationOptions} value={activeLocation} onChange={setLocationFilter} />}
              <AdminSortDropdown
                options={expSortOptions}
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
        }
      >

        {visibleItems.length === 0 ? (
          <AdminEmptyState
            icon={Briefcase}
            title={items.length ? "Pengalaman tidak ditemukan" : "Belum Ada Pengalaman"}
            description={items.length ? "Ubah kata kunci atau filter lokasi." : "Tambahkan pengalaman melalui formulir di atas."}
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={isReordering ? handleDragEnd : () => {}}
          >
            <SortableContext
              items={visibleItems.map((item) => item.id!)}
              strategy={rectSortingStrategy}
            >
              <div className="space-y-2.5">
                {visibleItems.map((item) => (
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
