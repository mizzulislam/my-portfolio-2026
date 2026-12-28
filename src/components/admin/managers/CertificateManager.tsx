import { mediaFieldUrl } from "@/src/types/portfolioContent";
import { saveOrder } from "@/src/lib/api/saveOrder";
import { AdminDraftActions, translateDraftFields } from "../AdminDraftActions";
import { BilingualInput } from "../AdminBilingualInput";
import { AdminDraftPreview, DraftContentCard } from "../AdminDraftPreview";
import { CertificationIntroEditor } from "./CertificationIntroEditor";
import { credentialUrl } from "../../../features/certifications/collection";
import { useState } from "react";
import { CATEGORY_ICON_OPTIONS, categoryIcon } from "../../../features/certifications/categoryIcons";
import { motion, AnimatePresence } from "motion/react";
import { CertificationItem } from "@/src/types/certification";
import { translateToIndonesian } from "@/src/lib/translate";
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
import { AdminListFilter, AdminListSearch, matchesListSearch } from "../AdminListControls";
import AdminSortDropdown, { SortOption } from "../AdminSortDropdown";
import { Tooltip } from "@/src/components/ui/Tooltip";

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
function SortableCertCard({ item, onEdit, onDelete, isDraggable, categoryName, categoryColor,}: {
  item: CertificationItem;
  onEdit: (item: CertificationItem) => void;
  onDelete: (id: string) => void;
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

  // Warna otomatis berdasarkan index atau fallback
  const colorPalette = [
    "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
    "text-blue-400 bg-blue-500/10 border-blue-500/20",
    "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    "text-purple-400 bg-purple-500/10 border-purple-500/20",
    "text-pink-400 bg-pink-500/10 border-pink-500/20",
    "text-orange-400 bg-orange-500/10 border-orange-500/20",
  ];

  const meta = {
    label: categoryName || item.category_id,
    color: categoryColor || colorPalette[0],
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
          <div className="w-full h-full flex items-center justify-center text-slate-600 text-xs font-bold">
            No Image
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
            <span className="text-xs text-primary font-medium">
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

      {/* Tombol Aksi Box Icon */}
      <div className="col-span-full flex flex-wrap justify-end gap-1.5 border-t border-border pt-2 lg:col-span-1 lg:border-0 lg:pt-0">
        {isDraggable && (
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
        )}
        <Tooltip label="View Detail" side="top">
          <AdminBtn
            variant="ghost"
            size="icon"
            disabled={!credentialUrl(item.link)}
            onClick={() => window.open(credentialUrl(item.link), "_blank", "noopener,noreferrer")}
            aria-label="View Detail"
          >
            <Eye size={16} />
          </AdminBtn>
        </Tooltip>
        <Tooltip label="Edit" side="top">
          <AdminBtn
            variant="secondary"
            size="icon"
            onClick={() => onEdit(item)}
            aria-label="Edit"
          >
            <Edit2 size={16} />
          </AdminBtn>
        </Tooltip>
        <Tooltip label="Delete" side="top">
          <AdminBtn
            variant="danger"
            size="icon"
            disabled={isDraggable}
            onClick={() => onDelete(item.id!)}
            aria-label="Delete"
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
  const [form, setForm] = useState<CertificationItem>(EMPTY_FORM);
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
  const [catForm, setCatForm] = useState(EMPTY_CAT);
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [isAddingCat, setIsAddingCat] = useState(false);

  const [isIconDropdownOpen, setIsIconDropdownOpen] = useState(false);
  const [isCatDropdownOpen, setIsCatDropdownOpen] = useState(false);
  const [isIssueMonthOpen, setIsIssueMonthOpen] = useState(false);
  const [isIssueYearOpen, setIsIssueYearOpen] = useState(false);
  const [isExpiryMonthOpen, setIsExpiryMonthOpen] = useState(false);
  const [isExpiryYearOpen, setIsExpiryYearOpen] = useState(false);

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
    if (!catForm.name.trim()) return toast.error("Nama kategori wajib diisi!");
    setIsAddingCat(true);
    try {
      const name_id = catForm.name_id.trim() || await translateToIndonesian(catForm.name);
      const description_id = catForm.description_id.trim() || await translateToIndonesian(catForm.description);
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

      setCatForm(EMPTY_CAT);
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
    setCatEditId(cat.id);
    setCatForm({
      name: cat.name,
      name_id: cat.name_id ?? "",
      description_id: cat.description_id ?? "",
      icon: cat.icon,
      description: cat.description || "",
    }); // ← ambil description dari DB
    document.querySelector<HTMLInputElement>('[id^="certificate-category-name-"]')?.scrollIntoView({ block: "center" });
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
          if (catEditId === id) { setCatEditId(null); setCatForm(EMPTY_CAT); }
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
    if (!form.title.trim() || !form.category_id) {
      toast.error("Judul dan kategori wajib diisi!");
      return;
    }

    if (form.image_url?.trim() && !mediaFieldUrl(form.image_url)) {
      toast.error("Gunakan alamat media HTTPS atau jalur lokal yang diawali /.");
      return;
    }
    if (form.link?.trim() && !credentialUrl(form.link)) {
      toast.error("Gunakan alamat kredensial HTTPS yang lengkap.");
      return;
    }
    if ((form.issue_month && !form.issue_year) || (form.expiry_month && !form.expiry_year)) {
      toast.error("Lengkapi tahun untuk bulan yang dipilih.");
      return;
    }
    if (form.expiry_year && toSortValue(form.expiry_year, form.expiry_month || "Dec") < toSortValue(form.issue_year, form.issue_month)) {
      toast.error("Masa berlaku tidak boleh berakhir sebelum tanggal terbit.");
      return;
    }
    setIsSubmitting(true);
    try {
      const title_id = form.title_id.trim()
        ? form.title_id
        : await translateToIndonesian(form.title);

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
    setForm(EMPTY_FORM);
    setEditId(null);
    setImageResetKey((prev) => prev + 1);
  };

  const handleEdit = (item: CertificationItem) => {
    setForm({ ...item, title_id: item.title_id ?? "", issuer: item.issuer ?? "", credential_id: item.credential_id ?? "",
      image_url: item.image_url ?? "", link: item.link === "#" ? "" : item.link ?? "" });
    setEditId(item.id!);
    setImageResetKey((prev) => prev + 1);
    document.querySelector<HTMLInputElement>('[id^="certificate-title-"]')?.scrollIntoView({ block: "center" });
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
    if (oldIndex < 0 || newIndex < 0 || savingOrder) return;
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

  const categoryOptions = dbCategories.map((cat) => ({
    value: cat.id,
    label: cat.name,
    icon: cat.icon,
  }));

  // Bulan untuk dropdown
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  // Tahun dari 2015 sampai tahun sekarang + 5
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear - 2014 + 5 }, (_, i) =>
    String(2015 + i),
  );

  return (
    <div className="flex flex-col gap-6">
      {/* ── Page Header ── */}
      <AdminPageHeader
        title="Certificates & Licenses"
        subtitle="Kelola Section 8, kategori dan dokumen dalam arsip sertifikat."
        icon={Award}
      />

      <CertificationIntroEditor certificates={items} categories={dbCategories} disabled={isLoading || loadError} />

      {loadError && <div role="alert" className="flex flex-wrap items-center gap-3">
        Data sertifikasi gagal dimuat. Muat ulang daftar sebelum menyimpan perubahan.
        <AdminBtn onClick={fetchAllData} disabled={isLoading}>Coba lagi</AdminBtn>
      </div>}

      {/* ── Kelola Kategori ── */}
      <AdminCard
        title="Manage Categories"
        compactHeader
        preview={<AdminDraftPreview fill bilingual>{(lang) => <DraftContentCard title={(lang === "id" && catForm.name_id) || catForm.name} subtitle="Kategori sertifikat" detail={(lang === "id" && catForm.description_id) || catForm.description}>{renderCategoryIcon(catForm.icon, 26)}</DraftContentCard>}</AdminDraftPreview>}
        bilingual
        defaultLanguage="en"
        actions={<AdminDraftActions
            onTranslate={translateDraftFields(catForm, setCatForm, [["name_id", "name"], ["description_id", "description"]])}
            onReset={() => { setCatForm(EMPTY_CAT); setCatEditId(null); }}
            disabled={isAddingCat || isReordering || savingOrder || isLoading || loadError}
          />}
        footer={<>
          <AdminBtn onClick={handleSaveCategory} disabled={isAddingCat || isReordering || savingOrder || isLoading || loadError}><Save size={16} /> Simpan Kategori</AdminBtn>
        </>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <BilingualInput
            id="certificate-category-name"
            label="Nama Kategori"
            value={{ id: catForm.name_id, en: catForm.name }}
            onChange={({ id, en }) => setCatForm({ ...catForm, name_id: id, name: en })}
          />
          <div className="relative">
            <AdminFieldLabel>Icon</AdminFieldLabel>
            <button
              type="button"
              onClick={() => setIsIconDropdownOpen(!isIconDropdownOpen)}
              className="w-full h-9 bg-field-bg border border-border rounded-xl px-3 text-xs sm:text-sm text-left flex items-center justify-between hover:border-primary/50 transition-all cursor-pointer"
            >
              <span
                className={`flex items-center gap-2 ${catForm.icon ? "text-foreground" : "text-muted-foreground"}`}
              >
                {catForm.icon ? (
                  <>
                    {renderCategoryIcon(catForm.icon, 16)}
                    <span>{catForm.icon.replace(/^[^\w]+/, "").trim()}</span>
                  </>
                ) : (
                  "Select Icon"
                )}
              </span>

              <ChevronDown
                size={18}
                className={`text-slate-400 transition-transform duration-300 ${isIconDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            <AnimatePresence>
              {isIconDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute z-20 mt-2 w-full bg-popover border border-border rounded-2xl py-2 shadow-2xl overflow-hidden"
                >
                  <div className="grid grid-cols-1 gap-0.5 max-h-60 overflow-y-auto custom-scrollbar">
                    {CATEGORY_ICON_OPTIONS.map((item) => {
                      const Icon = item.icon;
                      const isSelected =
                        catForm.icon === item.name ||
                        catForm.icon?.includes(item.name);
                      return (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => {
                            setCatForm({ ...catForm, icon: item.name });
                            setIsIconDropdownOpen(false);
                          }}
                          className={`w-full text-left px-5 py-2.5 transition-all flex items-center gap-3 ${
                            isSelected
                              ? "bg-primary/15 text-primary font-bold"
                              : "text-foreground hover:bg-muted/60"
                          }`}
                        >
                          <Icon size={16} />
                          <span className="text-xs font-semibold">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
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
                    aria-label="Edit category"
                  >
                    <Edit2 size={14} />
                  </button>
                </Tooltip>
                <Tooltip label="Delete category" side="top">
                  <button
                    disabled={isReordering || isLoading || loadError || savingOrder}
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="cursor-pointer rounded-lg p-2 text-destructive hover:bg-destructive/10"
                    aria-label="Delete category"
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
        title="Add / Edit Certificate"
        compactHeader
        preview={
          <AdminDraftPreview
            fill
            bilingual
            controls={
              <ImageUpload
                value={form.image_url}
                onChange={(url) => setForm(current => ({ ...current, image_url: url }))}
                label="Unggah Media Sertifikat"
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
            onTranslate={translateDraftFields(form, setForm, [["title_id", "title"]])}
            onReset={resetForm}
            disabled={isSubmitting || isReordering || isLoading || savingOrder}
          />}
        footer={<>
          <AdminBtn onClick={handleSave} disabled={isSubmitting || isReordering || savingOrder || isLoading || loadError}><Save size={16} /> Simpan Sertifikat</AdminBtn>
        </>}
      >
        <div className="space-y-6">
          <div className="relative">
            <AdminFieldLabel required>Certificate Category</AdminFieldLabel>
            <button
              type="button"
              onClick={() => setIsCatDropdownOpen(!isCatDropdownOpen)}
              className="w-full h-9 bg-field-bg border border-border rounded-xl px-3 text-xs sm:text-sm text-left flex items-center justify-between hover:border-primary/50 transition-all cursor-pointer"
            >
              <span
                className={
                  form.category_id ? "text-foreground flex items-center gap-2" : "text-muted-foreground"
                }
              >
                {form.category_id ? (
                  <>
                    {renderCategoryIcon(
                      dbCategories.find((c) => c.id === form.category_id)?.icon || "",
                      16
                    )}
                    <span>
                      {dbCategories.find((c) => c.id === form.category_id)?.name || "Select Category"}
                    </span>
                  </>
                ) : (
                  "Select Category"
                )}
              </span>

              <ChevronDown
                size={18}
                className={`text-slate-400 transition-transform duration-300 ${isCatDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>
            <AnimatePresence>
              {isCatDropdownOpen && (
                <motion.div
                  initial={{ opacity: 1, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute z-10 mt-2 w-full bg-popover border border-border rounded-2xl py-2 max-h-60 overflow-y-auto custom-scrollbar shadow-xl"
                >
                  {categoryOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => {
                        setForm({ ...form, category_id: opt.value });
                        setIsCatDropdownOpen(false);
                      }}
                      className="w-full text-left px-5 py-2.5 text-foreground hover:bg-primary/10 transition-all flex items-center gap-2.5"
                    >
                      {renderCategoryIcon(opt.icon, 16)}
                      <span className="text-xs font-medium">{opt.label}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <BilingualInput id="certificate-title" label="Judul Sertifikat" required requiredLanguage="en" value={{ id: form.title_id ?? "", en: form.title }} onChange={({ id, en }) => setForm({ ...form, title_id: id, title: en })} />

          {/* ── Baris 3: Issuing Organization (full width) ── */}
          <div>
            <AdminFieldLabel required>Issuing Organization</AdminFieldLabel>
            <AdminInput
              placeholder="Google, Dicoding, Coursera, DQLab..."
              value={form.issuer}
              onChange={(e) => setForm({ ...form, issuer: e.target.value })}
            />
          </div>

          {/* ── Baris 4: Issue Date & Expiration Date ── */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* ISSUE DATE */}
            <div>
              <AdminFieldLabel required>Issue Date</AdminFieldLabel>
              <div className="grid gap-3 sm:grid-cols-2">
                {/* Month Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsIssueMonthOpen(!isIssueMonthOpen)}
                    className="w-full h-9 bg-field-bg border border-border rounded-xl px-3 text-xs sm:text-sm text-left flex items-center justify-between hover:border-primary/50 transition-all cursor-pointer"
                  >
                    <span
                      className={
                        form.issue_month ? "text-foreground" : "text-muted-foreground"
                      }
                    >
                      {form.issue_month || "Month"}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`text-muted-foreground transition-transform ${isIssueMonthOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  <AnimatePresence>
                    {isIssueMonthOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-20 mt-2 w-full bg-popover border border-border rounded-2xl py-2 max-h-60 overflow-y-auto shadow-xl"
                      >
                        {months.map((m) => (
                          <button
                            key={m}
                            onClick={() => {
                              setForm({ ...form, issue_month: m });
                              setIsIssueMonthOpen(false);
                            }}
                            className="w-full text-left px-5 py-2 text-foreground hover:bg-primary/10 transition-all"
                          >
                            {m}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Year Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsIssueYearOpen(!isIssueYearOpen)}
                    className="w-full h-9 bg-field-bg border border-border rounded-xl px-3 text-xs sm:text-sm text-left flex items-center justify-between hover:border-primary/50 transition-all cursor-pointer"
                  >
                    <span
                      className={
                        form.issue_year ? "text-foreground" : "text-muted-foreground"
                      }
                    >
                      {form.issue_year || "Year"}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`text-muted-foreground transition-transform ${isIssueYearOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  <AnimatePresence>
                    {isIssueYearOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-20 mt-2 w-full bg-popover border border-border rounded-2xl py-2 max-h-60 overflow-y-auto shadow-2xl"
                      >
                        {years.map((y) => (
                          <button
                            key={y}
                            onClick={() => {
                              setForm({ ...form, issue_year: y });
                              setIsIssueYearOpen(false);
                            }}
                            className="w-full text-left px-5 py-2 text-foreground hover:bg-primary/10 transition-all"
                          >
                            {y}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* EXPIRATION DATE */}
            {supportsExpiry ? <div>
              <AdminFieldLabel>
                Expiration Date{" "}
                <span className="text-muted-foreground font-normal text-[11px]">
                  — Leave blank if none
                </span>
              </AdminFieldLabel>
              <div className="grid gap-3 sm:grid-cols-2">
                {/* Expiry Month */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsExpiryMonthOpen(!isExpiryMonthOpen)}
                    className="w-full h-9 bg-field-bg border border-border rounded-xl px-3 text-xs sm:text-sm text-left flex items-center justify-between hover:border-primary/50 transition-all cursor-pointer"
                  >
                    <span
                      className={
                        form.expiry_month ? "text-foreground" : "text-muted-foreground"
                      }
                    >
                      {form.expiry_month || "Month"}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`text-muted-foreground transition-transform ${isExpiryMonthOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  <AnimatePresence>
                    {isExpiryMonthOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-20 mt-2 w-full bg-popover border border-border rounded-2xl py-2 max-h-60 overflow-y-auto shadow-xl"
                      >
                        <button
                          onClick={() => {
                            setForm({ ...form, expiry_month: "" });
                            setIsExpiryMonthOpen(false);
                          }}
                          className="w-full text-left px-5 py-2 text-muted-foreground hover:bg-muted/60 italic"
                        >
                          None
                        </button>
                        {months.map((m) => (
                          <button
                            key={m}
                            onClick={() => {
                              setForm({ ...form, expiry_month: m });
                              setIsExpiryMonthOpen(false);
                            }}
                            className="w-full text-left px-5 py-2 text-foreground hover:bg-primary/10 transition-all"
                          >
                            {m}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Expiry Year */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsExpiryYearOpen(!isExpiryYearOpen)}
                    className="w-full h-9 bg-field-bg border border-border rounded-xl px-3 text-xs sm:text-sm text-left flex items-center justify-between hover:border-primary/50 transition-all cursor-pointer"
                  >
                    <span
                      className={
                        form.expiry_year ? "text-foreground" : "text-muted-foreground"
                      }
                    >
                      {form.expiry_year || "Year"}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`text-muted-foreground transition-transform ${isExpiryYearOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  <AnimatePresence>
                    {isExpiryYearOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-20 mt-2 w-full bg-popover border border-border rounded-2xl py-2 max-h-60 overflow-y-auto shadow-xl"
                      >
                        <button
                          onClick={() => {
                            setForm({ ...form, expiry_year: "" });
                            setIsExpiryYearOpen(false);
                          }}
                          className="w-full text-left px-5 py-2 text-muted-foreground hover:bg-muted/60 italic"
                        >
                          None
                        </button>
                        {years.map((y) => (
                          <button
                            key={y}
                            onClick={() => {
                              setForm({ ...form, expiry_year: y });
                              setIsExpiryYearOpen(false);
                            }}
                            className="w-full text-left px-5 py-2 text-foreground hover:bg-primary/10 transition-all"
                          >
                            {y}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div> : <p className="text-xs text-muted-foreground">
              Kolom masa berlaku belum tersedia di database ini.
            </p>}
          </div>

          {/* ── Baris 5: Credential ID & Credential URL ── */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <AdminFieldLabel>Credential ID</AdminFieldLabel>
              <AdminInput
                placeholder="ABCD-1234-EFGH-5678"
                value={form.credential_id}
                onChange={(e) =>
                  setForm({ ...form, credential_id: e.target.value })
                }
              />
            </div>
            <div>
              <AdminFieldLabel>Credential URL</AdminFieldLabel>
              <AdminInput
                type="url"
                aria-label="Alamat kredensial HTTPS"
                aria-invalid={!!form.link?.trim() && !credentialUrl(form.link)}
                placeholder="https://www.credly.com/badges/..."
                value={form.link}
                onChange={(e) => setForm({ ...form, link: e.target.value })}
              />
              {form.link?.trim() && !credentialUrl(form.link) && (
                <p role="status" className="mt-2 text-xs text-destructive">Gunakan tautan HTTPS lengkap atau kosongkan kolom ini.</p>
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
            <div className="flex gap-2">
              <AdminBtn
                disabled={savingOrder}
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
                onClick={handleDiscardOrder}
                size="normal"
              >
                <X size={16} />
              </AdminBtn>
            </div>
          ) : (
            <button
              type="button"
              disabled={isLoading || loadError || savingOrder || isSubmitting || isAddingCat || filteredItems.length < 2}
              onClick={() => { setPendingOrder(items); setIsReordering(true); }}
              aria-label="Atur urutan sertifikat"
              className="p-2.5 rounded-xl bg-muted/50 border border-border text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            >
              <GripVertical size={20} />
            </button>
          )}
        </div>
      </div>

      {/* ── Daftar Sertifikat ── */}
      {filteredItems.length === 0 ? (
        <AdminEmptyState
          icon={Award}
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
              {(isReordering ? filteredItems : sortedFilteredItems).map((item) => {
                const catIndex = dbCategories.findIndex(
                  (c) => c.id === item.category_id,
                );
                const colorPalette = [
                  "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
                  "text-blue-400 bg-blue-500/10 border-blue-500/20",
                  "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
                  "text-purple-400 bg-purple-500/10 border-purple-500/20",
                  "text-pink-400 bg-pink-500/10 border-pink-500/20",
                  "text-orange-400 bg-orange-500/10 border-orange-500/20",
                ];
                return (
                  <SortableCertCard
                    key={item.id}
                    item={item}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    isDraggable={isReordering}
                    categoryName={
                      dbCategories.find((c) => c.id === item.category_id)?.name
                    }
                    categoryColor={colorPalette[catIndex % colorPalette.length]}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      )}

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
