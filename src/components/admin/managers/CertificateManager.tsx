import { useFormFeedback, useEditFocus } from "../useFormFeedback";
import { adminLabels } from "../adminLabels";
import { mediaFieldUrl } from "@/src/types/portfolioContent";
import { saveOrder } from "@/src/lib/api/saveOrder";
import { AdminDraftActions, translateDraftFields } from "../AdminDraftActions";
import { BilingualInput } from "../AdminBilingualInput";
import { AdminDraftPreview, DraftContentCard } from "../AdminDraftPreview";
import { CertificationIntroEditor } from "./CertificationIntroEditor";
import { credentialUrl } from "../../../features/certifications/collection";
import { useState } from "react";
import { CATEGORY_ICON_OPTIONS, categoryIcon } from "../../../features/certifications/categoryIcons";
import { CertificationItem } from "@/src/types/certification";
import { confirmDiscard, useDraftForm, useDraftWarning } from "../useDraftGuard";
import { toast } from "sonner";
import { certificationsApi } from "@/src/lib/api/certifications";
import { useCertifications } from "@/src/hooks/useCertifications";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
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
  ArrowUp, ArrowDown,
  GripVertical,
  Award,
  ChevronDown,
  Eye,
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
import { AdminOrderButtons, type OrderPosition, AdminListStatus, AdminListFilter, AdminListSearch, matchesListSearch } from "../AdminListControls";
import AdminSortDropdown, { SortOption } from "../AdminSortDropdown";
import { Tooltip } from "@/src/components/ui/Tooltip";

const categoryColors = [
  "text-yellow-900 dark:text-yellow-300 bg-yellow-500/10 border-yellow-500/20",
  "text-blue-900 dark:text-blue-300 bg-blue-500/10 border-blue-500/20",
  "text-emerald-900 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  "text-purple-900 dark:text-purple-300 bg-purple-500/10 border-purple-500/20",
  "text-pink-900 dark:text-pink-300 bg-pink-500/10 border-pink-500/20",
  "text-orange-900 dark:text-orange-300 bg-orange-500/10 border-orange-500/20",
];

function renderCategoryIcon(iconName: string, size = 16, className = "text-blue-400") {
  const IconComp = categoryIcon(iconName || "");
  return <IconComp size={size} className={className} />;
}

// --- Helper Constants & Functions ---
const MONTH_ORDER: Record<string, number> = { 
    Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, 
    Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};

function toSortValue(year: string, month: string): number {
  const y = parseInt(year) || 0;
  const m = MONTH_ORDER[month] || 0;
  return y * 100 + m; // contoh: Jun 2024 → 202406
}

// --- Komponen Kartu Sertifikat yang Bisa Disortir ---
function SortableCertCard({ item, onEdit, onDelete, isDraggable, position, categoryName, categoryColor,}: {
  item: CertificationItem;
  onEdit: (item: CertificationItem) => void;
  onDelete: (id: string) => void;
  position: OrderPosition;
  isDraggable: boolean;
  categoryName?: string;
  categoryColor?: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, } = useSortable({ id: item.id! });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: transition || "transform 200ms ease",
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 999 : 1,
  };

  const meta = {
    label: categoryName || item.category_id,
    color: categoryColor || categoryColors[0],
  };

  // Format tanggal untuk tampilan
  const issuedDate = [item.issue_month, item.issue_year].filter(Boolean).join(" ");
  const expiryDate = [item.expiry_month, item.expiry_year].filter(Boolean).join(" ");

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border bg-muted/20 p-3 transition-colors sm:px-4 lg:grid-cols-[auto_minmax(0,1fr)_auto] ${
        isDragging
          ? "border-primary cms-drag-glow cursor-grabbing"
          : "border-border/80 hover:border-primary/40 cursor-default"
      }`}
    >
      {/* Thumbnail */}
      <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-background sm:h-16 sm:w-24">
        {item.image_url ? (
          <AssetImage
            src={getSafeImageUrl(item.image_url)}
            alt={item.title}
            className="size-full object-contain p-1"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-center text-xs font-medium text-muted-foreground">
            Tanpa gambar
          </div>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 break-words">
        <span
          className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border mb-2 ${meta.color}`}
        >
          {meta.label}
        </span>
        <h3 className="text-sm font-bold text-foreground tracking-tight leading-snug line-clamp-1 mb-1">
          {item.title}
        </h3>
        {/* Issuer & Date */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
          {item.issuer && (
            <span className="text-xs text-accent-foreground font-medium">
              {item.issuer}
            </span>
          )}
          {issuedDate && (
            <span className="text-[11px] text-muted-foreground font-mono">
              Issued: {issuedDate}
              {expiryDate ? ` · Expires: ${expiryDate}` : " · No Expiration"}
            </span>
          )}
        </div>
        {item.credential_id && (
          <p className="text-[10px] text-muted-foreground/80 font-mono mt-0.5">
            ID: {item.credential_id}
          </p>
        )}
        {/* Terjemahan ID */}
        {item.title_id && (
          <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
            {item.title_id}
          </p>
        )}
      </div>

      {/* Tombol Aksi */}
      <div className="col-span-full flex flex-wrap justify-end gap-1.5 border-t border-border pt-2 lg:col-span-1 lg:border-0 lg:pt-0">
        {isDraggable && (
          <>
          <AdminOrderButtons label={item.title} {...position} />
          <Tooltip label="Geser untuk mengubah urutan" side="top">
            <div
              {...attributes}
              {...listeners}
              aria-label={`Atur urutan ${item.title}`}
              className="size-11 touch-none rounded-lg bg-muted/60 border border-border cursor-grab active:cursor-grabbing text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all flex items-center justify-center"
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
        </>
        )}
        <Tooltip label="Lihat kredensial" side="top">
          <AdminBtn
            variant="ghost"
            size="icon"
            disabled={!credentialUrl(item.link)}
            onClick={() => window.open(credentialUrl(item.link), "_blank", "noopener,noreferrer")}
            aria-label={`Lihat kredensial ${item.title}`}
          >
            <Eye size={16} />
          </AdminBtn>
        </Tooltip>
        <Tooltip label="Edit" side="top">
          <AdminBtn
            variant="secondary"
            size="icon"
            onClick={() => onEdit(item)}
            disabled={isDraggable} aria-label={`Edit ${item.title}`}
          >
            <Edit2 size={16} />
          </AdminBtn>
        </Tooltip>
        <Tooltip label="Hapus" side="top">
          <AdminBtn
            variant="danger"
            size="icon"
            disabled={isDraggable}
            onClick={() => onDelete(item.id!)}
            aria-label={`Hapus ${item.title}`}
          >
            <Trash2 size={16} />
          </AdminBtn>
        </Tooltip>
      </div>

    </div>
  );
}

// ─── Manager Utama ────────────────────────────────────────────
export default function CertificateManager() {
  const EMPTY_FORM: CertificationItem = {
    category_id: "", title: "", title_id: "", issuer: "",
    issue_month: "", issue_year: "", expiry_month: "",
    expiry_year: "", credential_id: "", image_url: "", link: "", order: 0,
  };

  const EMPTY_CAT = { name: "", name_id: "", icon: "", description: "", description_id: "" };

  const { items, categories: dbCategories, fetchAllData, isLoading, supportsExpiry, loadError } = useCertifications();
  const [form, setForm, replaceForm, dirty] = useDraftForm<CertificationItem>(EMPTY_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<CertificationItem[]>([]);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    savingOrder?: boolean;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [savingOrder, setSavingOrder] = useState(false);
  const [imageResetKey, setImageResetKey] = useState(0);
  const [catForm, setCatForm, replaceCategory, categoryDirty] = useDraftForm(EMPTY_CAT);
  const orderDirty = isReordering && pendingOrder.some((item, i) => item.id !== items[i]?.id);
  useDraftWarning(orderDirty);
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [isAddingCat, setIsAddingCat] = useState(false);

  const feedback = useFormFeedback(form, !form.title.trim() ? "en" : undefined);
  const categoryFeedback = useFormFeedback(catForm, !catForm.name.trim() ? "en" : undefined);
  useEditFocus(editId, "certificate-title", isLoading);
  useEditFocus(catEditId, "certificate-category-name", isLoading);
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const moveCategory = async (index: number, offset: number) => {
    if (savingOrder || !dbCategories[index + offset]) return;
    setSavingOrder(true);
    try {
      const next = arrayMove(dbCategories, index, index + offset);
      await saveOrder("cert_categories", next);
      toast.success("Urutan kategori diperbarui.");
    } catch {
      toast.error("Gagal menyimpan urutan kategori. Daftar dimuat ulang.");
    } finally {
      await fetchAllData();
      setSavingOrder(false);
    }
  };

  const handleSaveCategory = async () => {
    if (isReordering || isLoading || loadError || savingOrder) return;
    if (!catForm.name.trim()) return categoryFeedback.fail("certificate-category-name-en", "Isi nama kategori dalam bahasa Inggris (EN).", "en");
    setIsAddingCat(true);
    try {
      const name_id = catForm.name_id.trim();
      const description_id = catForm.description_id.trim();
      const payload = {
        name: catForm.name,
        name_id,
        icon: catForm.icon,
        description: catForm.description,
        description_id,
      };

      if (catEditId) {
        await certificationsApi.updateCategory(catEditId, payload);
      } else {
        await certificationsApi.createCategory({
          ...payload,
          order: Math.max(0, ...dbCategories.map(c => c.order || 0)) + 1,
        });
      }

      replaceCategory(EMPTY_CAT);
      setCatEditId(null);
      fetchAllData(); // Refresh semua data lewat hook
      toast.success("Kategori berhasil disimpan!");
    } catch (err) {
      toast.error("Gagal menyimpan kategori");
    } finally {
      setIsAddingCat(false);
    }
  };

  const handleEditCategory = (cat: {
    id: string;
    name: string;
    name_id?: string;
    icon: string;
    description: string;
    description_id?: string;
  }) => {
    if (!confirmDiscard(categoryDirty)) return;
    setCatEditId(cat.id);
    replaceCategory({
      name: cat.name,
      name_id: cat.name_id ?? "",
      description_id: cat.description_id ?? "",
      icon: cat.icon,
      description: cat.description || "",
    }); // ← ambil description dari DB
  };

  const handleDeleteCategory = (id: string) => {
    if (loadError) return;
    const count = items.filter(item => item.category_id === id).length;
    if (count) {
      setFilterCategory(id);
      setSearchQuery("");
      toast.error(`Pindahkan ${count} sertifikat ke kategori lain sebelum menghapus kategori ini.`);
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: "Hapus Kategori Sertifikat?",
      message: "Hapus kategori kosong ini?",
      onConfirm: async () => {
        try {
          await certificationsApi.deleteCategory(id);
          if (catEditId === id) { setCatEditId(null); replaceCategory(EMPTY_CAT); }
          if (form.category_id === id) setForm({ ...form, category_id: "" });
          toast.success("Kategori berhasil dihapus");
          fetchAllData();
        } catch (err) {
          toast.error("Gagal menghapus kategori");
        }
        setConfirmModal(null);
      },
    });
  };

  const handleSave = async () => {
    if (isReordering || isLoading || loadError || savingOrder) return;
    if (!dbCategories.some(category => category.id === form.category_id)) {
      return feedback.fail("certificate-category", dbCategories.length ? "Pilih kategori sertifikat." : "Tambahkan kategori terlebih dahulu.");
    }
    if (!form.title.trim()) return feedback.fail("certificate-title-en", "Isi judul sertifikat dalam bahasa Inggris (EN).", "en");
    if (form.image_url?.trim() && !mediaFieldUrl(form.image_url)) {
      return feedback.fail("certificate-upload", "Gunakan alamat media HTTPS atau jalur lokal yang diawali /.");
    }
    if (form.link?.trim() && !credentialUrl(form.link)) {
      return feedback.fail("credential-url", "Gunakan alamat kredensial HTTPS yang lengkap.");
    }
    if (form.issue_month && !form.issue_year) return feedback.fail("issue-year", "Pilih tahun terbit atau kosongkan bulan.");
    if (supportsExpiry && form.expiry_month && !form.expiry_year) return feedback.fail("expiry-year", "Pilih tahun berakhir atau kosongkan bulan.");
    if (supportsExpiry && form.expiry_year && toSortValue(form.expiry_year, form.expiry_month || "Dec") < toSortValue(form.issue_year, form.issue_month)) {
      return feedback.fail("expiry-year", "Masa berlaku tidak boleh berakhir sebelum tanggal terbit.");
    }
    setIsSubmitting(true);
    try {
      const title_id = form.title_id.trim();

      const { expiry_month, expiry_year, ...draft } = form;
      const dataToSave = {
        ...draft, title_id, image_url: mediaFieldUrl(form.image_url), link: credentialUrl(form.link),
        ...(supportsExpiry ? { expiry_month, expiry_year } : {}),
      };

      if (editId) {
        const { id: _id, order: _order, ...fields } = dataToSave;
        await certificationsApi.update(editId, fields);
        toast.success("Sertifikat berhasil diperbarui");
      } else {
        const maxOrder = Math.max(0, ...items.map(item => item.order ?? 0)) + 1;
        await certificationsApi.create({ ...dataToSave, order: maxOrder });
        toast.success("Sertifikat berhasil ditambahkan");
      }

      resetForm();
      fetchAllData();
    } catch (err) {
      toast.error("Gagal menyimpan sertifikat");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    replaceForm(EMPTY_FORM);
    setEditId(null);
    setImageResetKey((prev) => prev + 1);
  };

  const handleEdit = (item: CertificationItem) => {
    if (!confirmDiscard(dirty)) return;
    replaceForm({ ...item, title_id: item.title_id ?? "", issuer: item.issuer ?? "", credential_id: item.credential_id ?? "",
      image_url: item.image_url ?? "", link: item.link === "#" ? "" : item.link ?? "" });
    setEditId(item.id!);
    setImageResetKey((prev) => prev + 1);
  };

  const handleDelete = (id: string) => {
    if (loadError || isLoading || savingOrder) return;
    setConfirmModal({
      isOpen: true,
      title: "Hapus Sertifikat secara Permanen?",
      message: "Apakah Anda yakin ingin menghapus sertifikat ini secara permanen?",
      onConfirm: async () => {
        try {
          await certificationsApi.deleteCertification(id);
          if (editId === id) resetForm();
          toast.success("Sertifikat berhasil dihapus");
          fetchAllData();
        } catch (err) {
          toast.error("Gagal menghapus sertifikat");
        }
        setConfirmModal(null);
      },
    });
  };

  // ── Drag & Drop ──
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const sourceList = filteredItems;
    const oldIndex = sourceList.findIndex((i) => i.id === active.id);
    const newIndex = sourceList.findIndex((i) => i.id === over.id);
    moveCertificate(oldIndex, newIndex);
  };

  const moveCertificate = (oldIndex: number, newIndex: number) => {
    if (oldIndex < 0 || newIndex < 0 || savingOrder) return;
    const sourceList = filteredItems;
    const reordered = arrayMove(sourceList, oldIndex, newIndex);
    // Keep the global slots of other categories intact during a filtered drag.
    const scope = new Set(sourceList.map(item => item.id));
    let next = 0;
    setPendingOrder(pendingOrder.map(item => scope.has(item.id) ? reordered[next++] : item));
  };

  const handleDiscardOrder = () => {
    setPendingOrder([]);
    setIsReordering(false);
  };

  const handleConfirmOrder = async () => {
    if (savingOrder) return;
    setSavingOrder(true);
    setConfirmModal(null);
    try {
      await saveOrder("certifications", pendingOrder);
      toast.success("Urutan berhasil disimpan");
    } catch {
      toast.error("Gagal menyimpan urutan sertifikat. Daftar dimuat ulang.");
    } finally {
      await fetchAllData();
      handleDiscardOrder();
      setSavingOrder(false);
    }
  };

  const query = searchQuery.trim().toLocaleLowerCase();
  const filterOptions = [{ value: "all", label: "Semua kategori" }, ...dbCategories.map((category) => ({ value: category.id, label: category.name }))];
  const activeCategory = filterOptions.some((option) => option.value === filterCategory) ? filterCategory : "all";
  const orderCount = items.filter(item => activeCategory === "all" || item.category_id === activeCategory).length;
  const orderScope = filterOptions.find(option => option.value === activeCategory)?.label;
  const filteredItems = (isReordering ? pendingOrder : items).filter((item) =>
    (activeCategory === "all" || item.category_id === activeCategory) &&
    (isReordering || !query || matchesListSearch(query, item.title, item.title_id, item.issuer, item.credential_id)),
  );

  const [sortBy, setSortBy] = useState<string>("order");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const certSortOptions: SortOption[] = [
    { label: "Urutan kustom", value: "order" },
    { label: "Nama sertifikat", value: "title" },
    { label: "Tanggal terbit", value: "issue_date" },
    { label: "Penerbit", value: "organization" },
  ];

  const sortedFilteredItems = [...filteredItems].sort((a, b) => {
    if (sortBy === "title") {
      const valA = (a.title || "").toLowerCase();
      const valB = (b.title || "").toLowerCase();
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    if (sortBy === "organization") {
      const valA = (a.issuer || "").toLowerCase();
      const valB = (b.issuer || "").toLowerCase();
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    if (sortBy === "issue_date") {
      const valA = toSortValue(a.issue_year || "0", a.issue_month || "");
      const valB = toSortValue(b.issue_year || "0", b.issue_month || "");
      return sortOrder === "asc" ? valA - valB : valB - valA;
    }
    const orderA = a.order ?? 0;
    const orderB = b.order ?? 0;
    return sortOrder === "asc" ? orderA - orderB : orderB - orderA;
  });

  const selectClass = "h-10 w-full min-w-0 rounded-xl border border-input bg-field-bg px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";
  const dateFields = (kind: "issue" | "expiry", label: string) => {
    const monthKey = `${kind}_month` as const;
    const yearKey = `${kind}_year` as const;
    const month = form[monthKey] || "";
    const year = form[yearKey] || "";
    const latest = new Date().getFullYear() + 5;
    const years = Array.from({ length: latest - 1899 }, (_, i) => String(latest - i));
    if (year && !years.includes(year)) years.unshift(year);
    return (
      <fieldset className="min-w-0 space-y-2">
        <legend className="text-sm font-medium">{label} (opsional)</legend>
        <div className="grid min-w-0 grid-cols-2 gap-2">
          <select className={selectClass} aria-label={`Bulan ${label.toLowerCase()}`} value={month}
            onChange={event => setForm({ ...form, [monthKey]: event.target.value })}>
            <option value="">Tanpa bulan</option>
            {month && !Object.hasOwn(MONTH_ORDER, month) && <option value={month}>{month}</option>}
            {Object.keys(MONTH_ORDER).map((key, index) =>
              <option key={key} value={key}>{new Date(2020, index, 1).toLocaleString("id-ID", { month: "long" })}</option>)}
          </select>
          <select id={kind + "-year"} className={selectClass} aria-label={`Tahun ${label.toLowerCase()}`} value={year}
            required={!!month} {...feedback.field(kind + "-year")}
            onChange={event => setForm({ ...form, [yearKey]: event.target.value })}>
            <option value="">{month ? "Pilih tahun" : "Tanpa tahun"}</option>
            {years.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        {month && <p className="text-xs text-muted-foreground">Tahun wajib diisi jika bulan dipilih.</p>}
      </fieldset>
    );
  };

  return (
    <div className="flex flex-col gap-6" inert={isAddingCat || isSubmitting} aria-busy={isAddingCat || isSubmitting}>
      {/* ── Page Header ── */}
      <AdminPageHeader
        title={adminLabels.certifications}
        info="Kelola pengantar, kategori, dan dokumen dalam arsip sertifikat."
        icon={Award}
      />

      <CertificationIntroEditor certificates={items} categories={dbCategories} disabled={isLoading || loadError} />

      <AdminListStatus loading={isLoading} failed={loadError} name="daftar sertifikat dan kategori"
        hasData={!!(items.length || dbCategories.length)} retry={fetchAllData} />
      <div className="flex flex-col gap-6" inert={isLoading || loadError || savingOrder}>

      {/* ── Kelola Kategori ── */}
      <AdminCard
        feedback={categoryFeedback} title={catEditId ? `Edit kategori · ${dbCategories.find(cat => cat.id === catEditId)?.name || catForm.name}` : "Tambah kategori"}
        compactHeader
        preview={<AdminDraftPreview fill bilingual>{(lang) => <DraftContentCard title={(lang === "id" && catForm.name_id) || catForm.name} subtitle="Kategori sertifikat" detail={(lang === "id" && catForm.description_id) || catForm.description}>{renderCategoryIcon(catForm.icon, 26)}</DraftContentCard>}</AdminDraftPreview>}
        bilingual
        defaultLanguage="en"
        actions={<AdminDraftActions
            resetLabel={catEditId ? "Batalkan edit kategori" : "Kosongkan formulir kategori"}
            onTranslate={translateDraftFields(catForm, setCatForm, [["name_id", "name"], ["description_id", "description"]])}
            onReset={() => { if (!confirmDiscard(categoryDirty)) return; replaceCategory(EMPTY_CAT); setCatEditId(null); }}
            disabled={isAddingCat || isReordering || savingOrder || isLoading || loadError}
          />}
        footer={<>
          <AdminBtn onClick={handleSaveCategory} disabled={isAddingCat || isReordering || savingOrder || isLoading || loadError}><Save size={16} /> Simpan Kategori</AdminBtn>
        </>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <BilingualInput
            id="certificate-category-name" required requiredLanguage="en"
            label="Nama Kategori"
            value={{ id: catForm.name_id, en: catForm.name }}
            onChange={({ id, en }) => setCatForm({ ...catForm, name_id: id, name: en })}
          />
          <div>
            <AdminFieldLabel htmlFor="category-icon">Ikon kategori</AdminFieldLabel>
            <div className="flex min-w-0 items-center gap-2">
              {renderCategoryIcon(catForm.icon)}
              <select id="category-icon" className={selectClass} value={catForm.icon}
                onChange={e => setCatForm({ ...catForm, icon: e.target.value })}>
                <option value="">Ikon bawaan</option>
                {catForm.icon && !CATEGORY_ICON_OPTIONS.some(option => option.name === catForm.icon) &&
                  <option value={catForm.icon}>{catForm.icon}</option>}
                {CATEGORY_ICON_OPTIONS.map(option => <option key={option.name} value={option.name}>{option.label}</option>)}
              </select>
            </div>
          </div>
          <BilingualInput
            id="certificate-category-description"
            label="Deskripsi Kategori"
            className="col-span-full"
            value={{ id: catForm.description_id, en: catForm.description }}
            onChange={({ id, en }) => setCatForm({ ...catForm, description_id: id, description: en })}
          />
        </div>

      </AdminCard>

      <AdminCard title={`Daftar Kategori (${dbCategories.length})`} compactHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {!isLoading && !loadError && !dbCategories.length && (
            <p className="text-sm text-muted-foreground">Belum ada kategori. Tambahkan kategori sebelum membuat sertifikat.</p>
          )}
          {dbCategories.map((cat, i) => (
            <div
              key={cat.id}
              className={`flex flex-wrap gap-3 items-center justify-between p-4 rounded-2xl border transition-all ${
                catEditId === cat.id
                  ? "bg-primary/10 border-primary/35"
                  : "bg-muted/30 border-border hover:border-primary/30"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0 wrap-anywhere">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                  {renderCategoryIcon(cat.icon, 18)}
                </div>
                <div>
                  <p className="text-foreground text-sm font-bold leading-tight">
                    {cat.name}
                  </p>
                  <p className="text-muted-foreground text-[10px] font-mono uppercase tracking-widest mt-0.5">
                    {items.filter((i) => i.category_id === cat.id).length}{" "}
                    certificates
                  </p>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                {[-1, 1].map(offset => <button key={offset} type="button"
                  className="grid size-9 place-items-center rounded-lg hover:bg-muted disabled:opacity-40"
                  disabled={!dbCategories[i + offset] || savingOrder || isLoading || loadError || isReordering}
                  aria-label={(offset < 0 ? "Naikkan " : "Turunkan ") + cat.name}
                  onClick={() => moveCategory(i, offset)}>
                  {offset < 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                </button>)}
                <Tooltip label="Edit category" side="top">
                  <button
                    onClick={() => handleEditCategory(cat)}
                    className="p-2 rounded-xl bg-muted/60 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                    aria-label={`Edit kategori ${cat.name}`}
                  >
                    <Edit2 size={14} />
                  </button>
                </Tooltip>
                <Tooltip label="Delete category" side="top">
                  <button
                    disabled={isReordering || isLoading || loadError || savingOrder}
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="cursor-pointer rounded-lg p-2 text-destructive hover:bg-destructive/10"
                    aria-label={`Hapus kategori ${cat.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </Tooltip>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>
      {/* Modern Category Dropdown */}
      <AdminCard
        feedback={feedback} title={editId ? `Edit sertifikat · ${items.find(item => item.id === editId)?.title || form.title}` : "Tambah sertifikat"}
        compactHeader
        preview={
          <AdminDraftPreview
            fill
            bilingual
            controls={
              <ImageUpload
                value={form.image_url}
                onChange={(url) => setForm(current => ({ ...current, image_url: url }))}
                id="certificate-upload" label="Unggah media sertifikat"
                resetKey={imageResetKey}
                previewClassName="h-[3.875rem]"
              />
            }
          >
            {(lang) => <DraftContentCard title={(lang === "id" && form.title_id) || form.title} subtitle={dbCategories.find((category) => category.id === form.category_id)?.[lang === "id" ? "name_id" : "name"] || dbCategories.find((category) => category.id === form.category_id)?.name} detail={[form.issuer, [form.issue_month, form.issue_year].filter(Boolean).join(" "), form.credential_id].filter(Boolean).join(" · ")} image={form.image_url} imageStyle="contain" imagePlaceholder="Unggah foto atau video untuk melihat tampilan sertifikat." />}
          </AdminDraftPreview>
        }
        bilingual
        defaultLanguage="en"
        actions={<AdminDraftActions
            resetLabel={editId ? "Batalkan edit" : "Kosongkan formulir"}
            onTranslate={translateDraftFields(form, setForm, [["title_id", "title"]])}
            onReset={() => { if (confirmDiscard(dirty)) resetForm(); }}
            disabled={isSubmitting || isReordering || isLoading || savingOrder}
          />}
        footer={<>
          <AdminBtn onClick={handleSave} disabled={isSubmitting || isReordering || savingOrder || isLoading || loadError}><Save size={16} /> Simpan Sertifikat</AdminBtn>
        </>}
      >
        <div className="space-y-6">
          <div>
            <AdminFieldLabel htmlFor="certificate-category" required>Kategori sertifikat</AdminFieldLabel>
            <select id="certificate-category" className={selectClass} required {...feedback.field("certificate-category")}
              value={form.category_id ?? ""} onChange={event => setForm({ ...form, category_id: event.target.value })}>
              <option value="">Pilih kategori</option>
              {dbCategories.map(category => <option key={category.id} value={category.id}>{category.name_id || category.name}</option>)}
            </select>
          </div>
          <BilingualInput id="certificate-title" label="Judul Sertifikat" required requiredLanguage="en" value={{ id: form.title_id ?? "", en: form.title }} onChange={({ id, en }) => setForm({ ...form, title_id: id, title: en })} />

          {/* ── Baris 3: Issuing Organization (full width) ── */}
          <div>
            <AdminFieldLabel htmlFor="certificate-issuer">Penerbit (opsional)</AdminFieldLabel>
            <AdminInput id="certificate-issuer"
              placeholder="Google, Dicoding, Coursera, DQLab..."
              value={form.issuer}
              onChange={(e) => setForm({ ...form, issuer: e.target.value })}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {dateFields("issue", "Tanggal terbit")}
            {supportsExpiry ? dateFields("expiry", "Akhir masa berlaku") : <p className="text-xs text-muted-foreground">
              Kolom masa berlaku belum tersedia di database ini.
            </p>}
          </div>

          {/* ── Baris 5: Credential ID & Credential URL ── */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <AdminFieldLabel htmlFor="credential-id">ID kredensial</AdminFieldLabel>
              <AdminInput id="credential-id"
                placeholder="ABCD-1234-EFGH-5678"
                value={form.credential_id}
                onChange={(e) =>
                  setForm({ ...form, credential_id: e.target.value })
                }
              />
            </div>
            <div>
              <AdminFieldLabel htmlFor="credential-url">Tautan kredensial</AdminFieldLabel>
              <AdminInput id="credential-url"
                type="url"
                aria-describedby={form.link?.trim() && !credentialUrl(form.link) ? "credential-link-error" : undefined}
                aria-invalid={!!form.link?.trim() && !credentialUrl(form.link)}
                placeholder="https://www.credly.com/badges/..."
                value={form.link}
                onChange={(e) => setForm({ ...form, link: e.target.value })}
              />
              {form.link?.trim() && !credentialUrl(form.link) && (
                <p id="credential-link-error" role="status" className="mt-2 text-xs text-destructive">Gunakan tautan HTTPS lengkap atau kosongkan kolom ini.</p>
              )}
            </div>
          </div>

          {/* ── Baris 6: Upload Gambar ── */}
        </div>

        {/* Tombol Simpan & Batal */}

      </AdminCard>

      {items.some(item => !dbCategories.some(c => c.id === item.category_id)) && (
        <p role="alert" className="text-sm text-destructive">
          Ada sertifikat tanpa kategori yang sesuai. Pilih kategori pada formulir edit agar sertifikat muncul di arsip.
        </p>
      )}
      {/* ── Filter & Reorder Controls ── */}
      <div className="relative z-40 flex flex-col items-start gap-3 bg-card px-5 py-3 rounded-2xl border border-border/80 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-foreground">
            Daftar Sertifikat ({filteredItems.length})
          </span>
        </div>

        <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 sm:flex-1">
          {!isReordering && (
            <>
              <AdminListSearch label="Cari sertifikat" placeholder="Cari sertifikat, penerbit, atau kredensial…" value={searchQuery} onChange={setSearchQuery} className="sm:min-w-40 lg:max-w-xs" />
              <AdminListFilter label="Filter kategori sertifikat" heading="Kategori sertifikat" options={filterOptions} value={activeCategory} onChange={setFilterCategory} />
              <AdminSortDropdown
                options={certSortOptions}
                sortBy={sortBy}
                onSortByChange={setSortBy}
                sortOrder={sortOrder}
                onSortOrderChange={setSortOrder}
              />
            </>
          )}

          {/* TOMBOL REORDER */}
          {isReordering ? (
            <div className="flex flex-wrap gap-2">
              <AdminBtn
                disabled={savingOrder || !orderDirty}
                onClick={() =>
                  setConfirmModal({
                    isOpen: true,
                    title: "Simpan Urutan Baru?",
                    savingOrder: true,
                    message: "Urutan sertifikat akan diperbarui dan langsung terlihat di halaman portfolio.",
                    onConfirm: handleConfirmOrder,
                  })
                }
                size="normal"
              >
                <Check size={16} /> Simpan urutan
              </AdminBtn>
              <AdminBtn
                variant="secondary"
                aria-label="Batalkan pengurutan"
                disabled={savingOrder}
                onClick={() => { if (confirmDiscard(orderDirty)) handleDiscardOrder(); }}
                size="normal"
              >
                <X size={16} />
              </AdminBtn>
            </div>
          ) : (
            <AdminBtn variant="secondary"
              disabled={isLoading || loadError || savingOrder || isSubmitting || isAddingCat || orderCount < 2}
              onClick={() => { setPendingOrder(items); setIsReordering(true); }}
            >
              <GripVertical size={16} /> Atur urutan ({orderCount})
            </AdminBtn>
          )}
        </div>
      </div>

      {/* ── Daftar Sertifikat ── */}
      {isReordering && <p role="status" className="text-sm text-muted-foreground wrap-anywhere">
        Mengurutkan sertifikat · {orderScope} ({orderCount}). Pencarian dipulihkan setelah selesai.
      </p>}
      {filteredItems.length === 0 ? isLoading || loadError ? null : (
        <AdminEmptyState
          icon={Award}
          actionLabel={items.length ? "Hapus filter" : undefined}
          onAction={() => { setSearchQuery(""); setFilterCategory("all"); }}
          title={items.length ? "Sertifikat tidak ditemukan" : "Belum Ada Sertifikat"}
          description={items.length ? "Ubah kata kunci atau filter kategori." : "Tambahkan sertifikat melalui formulir di atas."}
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={isReordering ? handleDragEnd : () => {}}
        >
          <SortableContext
            items={(isReordering ? filteredItems : sortedFilteredItems).map((i) => i.id!)}
            strategy={rectSortingStrategy}
          >
            <div className="space-y-3">
              {(isReordering ? filteredItems : sortedFilteredItems).map((item, index) => {
                const catIndex = dbCategories.findIndex(
                  (c) => c.id === item.category_id,
                );
                return (
                  <SortableCertCard
                    key={item.id}
                    item={item}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    position={{ index, total: filteredItems.length, move: moveCertificate }}
                    isDraggable={isReordering}
                    categoryName={
                      dbCategories.find((c) => c.id === item.category_id)?.name
                    }
                    categoryColor={categoryColors[catIndex % categoryColors.length]}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      )}

      </div>
      {/* ── Popup Konfirmasi ── */}
      <AdminConfirmModal
        isOpen={confirmModal?.isOpen || false}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        confirmText={confirmModal?.savingOrder ? "Simpan urutan" : undefined}
        variant={confirmModal?.savingOrder ? "primary" : "danger"}
        onCancel={() => setConfirmModal(null)}
      />

    </div>
  );
}
