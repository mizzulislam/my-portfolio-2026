import { useState, useEffect, useRef } from "react";
import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { CertificationItem } from "@/src/types/certification";
import { translateToIndonesian } from "@/src/lib/translate";
import { toast } from "sonner";
import { certificationsApi } from "@/src/lib/api/certifications";
import { useCertifications } from "@/src/hooks/useCertifications";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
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
  Trophy,
  Medal,
  Users,
  FileBadge,
  Star,
  Zap,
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

// --- Category Icons Lookup (Premium Lucide Icons instead of emojis) ---
export const CATEGORY_ICON_OPTIONS = [
  { name: "Trophy", label: "Trophy", icon: Trophy },
  { name: "Medal", label: "Medal", icon: Medal },
  { name: "Award", label: "Award", icon: Award },
  { name: "FileBadge", label: "File Badge", icon: FileBadge },
  { name: "Users", label: "Community / Users", icon: Users },
  { name: "Star", label: "Star / Excellence", icon: Star },
  { name: "Zap", label: "Technical / Zap", icon: Zap },
];

export const CATEGORY_ICON_LOOKUP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Trophy,
  Medal,
  Award,
  FileBadge,
  Users,
  Star,
  Zap,
};

export function renderCategoryIcon(iconName: string, size = 16, className = "text-blue-400") {
  const clean = (iconName || "").replace(/^[^\w]+/, "").trim();
  const IconComp = CATEGORY_ICON_LOOKUP[clean] || Award;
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
      className={`p-4 sm:p-5 rounded-2xl border bg-card group transition-all duration-200 relative flex gap-4 items-center shadow-xs ${
        isDragging
          ? "border-primary shadow-[0_0_24px_rgba(59,130,246,0.2)] cursor-grabbing"
          : "border-border/80 hover:border-primary/40 cursor-default"
      }`}
    >
      {/* Drag Handle */}
      {isDraggable && (
        <Tooltip label="Geser untuk mengubah urutan" side="top">
          <div
            {...attributes}
            {...listeners}
            className="absolute top-3.5 right-3.5 size-8 rounded-lg bg-muted/60 border border-border cursor-grab active:cursor-grabbing text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all flex items-center justify-center"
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

      {/* Thumbnail */}
      <div className="w-24 h-16 sm:w-28 sm:h-20 rounded-xl bg-muted border border-border/80 overflow-hidden shrink-0">
        {item.image_url ? (
          <img
            src={getSafeImageUrl(item.image_url)}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-600 text-xs font-bold">
            No Image
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0 pr-32">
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
      <div className="absolute bottom-5 right-5 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
        <Tooltip label="View Detail" side="top">
          <AdminBtn
            variant="ghost"
            size="icon"
            onClick={() => window.open(item.link, "_blank")}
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
            onClick={() => onDelete(item.id!)}
            aria-label="Delete"
          >
            <Trash2 size={16} />
          </AdminBtn>
        </Tooltip>
      </div>

      {isDraggable && (
        <div
          {...attributes}
          {...listeners}
          className="absolute top-4 right-4 p-2 text-slate-600 hover:text-blue-400 cursor-grab"
        >
          <GripVertical size={18} />
        </div>
      )}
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

  const EMPTY_CAT = { name: "", icon: "", description: "" };

  const { items, setItems, categories, fetchAllData, isLoading } = useCertifications();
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
  } | null>(null);
  const [dragSuccess, setDragSuccess] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [dbCategories, setDbCategories] = useState<{ id: string; name: string; icon: string; description: string }[]>([]);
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

  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    fetchCategories();
    const handleClickOutside = (event: MouseEvent) => {
      // Jika klik terjadi DI LUAR elemen yang diref (filterRef), maka tutup dropdown
      if (
        filterRef.current &&
        !filterRef.current.contains(event.target as Node)
      ) {
        setIsFilterDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await certificationsApi.getCategories();
      if (data) setDbCategories(data);
    } catch (err) {
      toast.error("Gagal memuat kategori");
    }
  };

  const handleSaveCategory = async () => {
    if (!catForm.name.trim()) return toast.error("Nama kategori wajib diisi!");
    setIsAddingCat(true);
    try {
      const name_id = await translateToIndonesian(catForm.name);
      const description_id = await translateToIndonesian(catForm.description);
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
          order: dbCategories.length + 1,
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
    icon: string;
    description: string;
  }) => {
    setCatEditId(cat.id);
    setCatForm({
      name: cat.name,
      icon: cat.icon,
      description: cat.description || "",
    }); // ← ambil description dari DB
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteCategory = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Kategori Sertifikat?",
      message: "Hapus kategori ini? Semua sertifikat di dalamnya akan ikut terhapus!",
      onConfirm: async () => {
        try {
          await certificationsApi.deleteCategory(id);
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
    if (!form.title.trim() || !form.category_id) {
      toast.error("Judul dan kategori wajib diisi!");
      return;
    }

    setIsSubmitting(true);
    try {
      const title_id = form.title_id.trim()
        ? form.title_id
        : await translateToIndonesian(form.title);

      const dataToSave = { ...form, title_id };

      if (editId) {
        await certificationsApi.update(editId, dataToSave);
        toast.success("Sertifikat berhasil diperbarui");
      } else {
        const maxOrder =
          items.length > 0 ? Math.max(...items.map((i) => i.order)) + 1 : 1;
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
    setForm(item);
    setEditId(item.id!);
    setImageResetKey((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Sertifikat secara Permanen?",
      message: "Apakah Anda yakin ingin menghapus sertifikat ini secara permanen?",
      onConfirm: async () => {
        try {
          await certificationsApi.deleteCertification(id);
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
    const reordered = arrayMove(sourceList, oldIndex, newIndex);

    setPendingOrder(reordered);

    // Update tampilan lokal dengan urutan baru
    setItems((prev) => {
      const otherItems = prev.filter(
        (i) => !reordered.some((r) => r.id === i.id),
      );
      return [...otherItems, ...reordered].sort((a, b) => {
        const aIdx = reordered.findIndex((r) => r.id === a.id);
        const bIdx = reordered.findIndex((r) => r.id === b.id);
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        return 0;
      });
    });
  };

  const handleConfirmOrder = async () => {
    try {
      // Kita update satu per satu urutannya
      await Promise.all(
        pendingOrder.map((item, index) =>
          certificationsApi.updateOrder(item.id!, index + 1)
        ),
      );
      setPendingOrder([]);
      setConfirmModal(null);
      setIsReordering(false);
      setDragSuccess(true);
      fetchAllData();
      toast.success("Urutan berhasil disimpan");
      setTimeout(() => setDragSuccess(false), 3000);
    } catch (err) {
      toast.error("Gagal menyimpan urutan baru");
    }
  };

  const handleDiscardOrder = () => {
    fetchAllData();
    setPendingOrder([]);
    setIsReordering(false);
  };

  const filteredItems =
    filterCategory === "all"
      ? items
      : items.filter((i) => i.category_id === filterCategory);

  const [sortBy, setSortBy] = useState<string>("order");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const certSortOptions: SortOption[] = [
    { label: "Urutan Kustom (Default)", value: "order" },
    { label: "Nama Sertifikat (Title)", value: "title" },
    { label: "Tanggal Terbit (Date)", value: "issue_date" },
    { label: "Penerbit (Issuer)", value: "organization" },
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
        subtitle="Kelola kategori sertifikasi, dokumen verifikasi, kredensial lisensi, dan sertifikat kompetensi."
        icon={Award}
      />

      {/* ── Kelola Kategori ── */}
      <AdminCard
        title="Manage Categories"
        description="Tambah, ubah, atau hapus kategori sertifikat beserta ikon dan deskripsinya."
        icon={Award}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 mb-4">
          <div>
            <AdminFieldLabel required>
              {catEditId ? "Edit Category Name (EN)" : "New Category Name (EN)"}
            </AdminFieldLabel>
            <AdminInput
              placeholder="Certificate of Appreciation..."
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            />
          </div>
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
          <div className="col-span-full">
            <AdminFieldLabel>Description (EN)</AdminFieldLabel>
            <AdminInput
              placeholder="Awards and recognitions for..."
              value={catForm.description}
              onChange={(e) =>
                setCatForm({ ...catForm, description: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mb-8 pt-2">
          {catEditId && (
            <AdminBtn
              variant="secondary"
              onClick={() => {
                setCatEditId(null);
                setCatForm(EMPTY_CAT);
              }}
            >
              <X size={16} /> Batal
            </AdminBtn>
          )}
          <AdminBtn onClick={handleSaveCategory} disabled={isAddingCat}>
            {isAddingCat ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Simpan Kategori
          </AdminBtn>
        </div>

        {/* List kategori */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {dbCategories.map((cat, i) => (
            <div
              key={cat.id}
              className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                catEditId === cat.id
                  ? "bg-primary/10 border-primary/35"
                  : "bg-muted/30 border-border hover:border-primary/30"
              }`}
            >
              <div className="flex items-center gap-3">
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
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="p-2 rounded-xl bg-red-500/5 text-red-900 hover:text-red-400 hover:bg-red-500/15 transition-all"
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
        description="Tambahkan atau perbarui data sertifikat, penerbit, tanggal terbit, dan gambar."
        icon={Plus}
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

          {/* ── Baris 2: Judul EN & ID ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
            <div>
              <AdminFieldLabel required>Certificate Title (EN)</AdminFieldLabel>
              <AdminInput
                placeholder="Google AI Professional Certificate..."
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <AdminFieldLabel>
                Certificate Title (ID){" "}
                <span className="text-muted-foreground font-normal text-[11px]">
                  — Leave blank for auto-translate
                </span>
              </AdminFieldLabel>
              <AdminInput
                placeholder="Sertifikat Profesional Google AI..."
                value={form.title_id}
                onChange={(e) => setForm({ ...form, title_id: e.target.value })}
              />
            </div>
          </div>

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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
            {/* ISSUE DATE */}
            <div>
              <AdminFieldLabel required>Issue Date</AdminFieldLabel>
              <div className="grid grid-cols-2 gap-3">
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
            <div>
              <AdminFieldLabel>
                Expiration Date{" "}
                <span className="text-muted-foreground font-normal text-[11px]">
                  — Leave blank if none
                </span>
              </AdminFieldLabel>
              <div className="grid grid-cols-2 gap-3">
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
            </div>
          </div>

          {/* ── Baris 5: Credential ID & Credential URL ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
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
                placeholder="https://www.credly.com/badges/..."
                value={form.link}
                onChange={(e) => setForm({ ...form, link: e.target.value })}
              />
            </div>
          </div>

          {/* ── Baris 6: Upload Gambar ── */}
          <div>
            <AdminFieldLabel>Certificate Image</AdminFieldLabel>
            <ImageUpload
              value={form.image_url}
              onChange={(url) => setForm({ ...form, image_url: url })}
              label="Upload Certificate Image"
              resetKey={imageResetKey}
            />
          </div>
        </div>

        {/* Tombol Simpan & Batal */}
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border/70">
          {editId && (
            <AdminBtn variant="secondary" onClick={resetForm}>
              <X size={18} /> Batal
            </AdminBtn>
          )}
          <AdminBtn onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Simpan Sertifikat
          </AdminBtn>
        </div>
      </AdminCard>

      {/* ── Filter & Reorder Controls ── */}
      <div className="relative z-40 flex items-center justify-between bg-card px-5 py-3 rounded-2xl border border-border/80 shadow-xs">
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-2">
            Certificates ({filteredItems.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isReordering && (
            <AdminSortDropdown
              options={certSortOptions}
              sortBy={sortBy}
              onSortByChange={setSortBy}
              sortOrder={sortOrder}
              onSortOrderChange={setSortOrder}
            />
          )}

          {/* DROPDOWN FILTER */}
          <div className="relative z-50" ref={filterRef}>
            <button
              type="button"
              onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                filterCategory !== "all"
                  ? "bg-primary/15 border-primary/50 text-primary"
                  : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <ListFilter size={20} />
              {filterCategory !== "all" && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-primary rounded-full border-2 border-background"></span>
              )}
            </button>

            <AnimatePresence>
              {isFilterDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute right-0 z-20 mt-2 w-64 bg-popover border border-border rounded-2xl py-2 shadow-2xl overflow-hidden"
                >
                  {/* Opsi All Categories */}
                  <button
                    onClick={() => {
                      setFilterCategory("all");
                      setIsFilterDropdownOpen(false);
                    }}
                    className={`w-full text-left px-5 py-3 transition-all flex items-center justify-between ${
                      filterCategory === "all"
                        ? "bg-primary/15 text-primary"
                        : "text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <span className="text-xs font-bold uppercase tracking-wider">
                      All Categories
                    </span>
                    {filterCategory === "all" && <Check size={14} />}
                  </button>
                  <div className="h-[1px] bg-border my-1" />{" "}
                  {/* Garis pemisah halus */}
                  {/* List Kategori dari DB */}
                  <div className="max-h-64 overflow-y-auto custom-scrollbar">
                    {dbCategories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setFilterCategory(cat.id);
                          setIsFilterDropdownOpen(false);
                        }}
                        className={`w-full text-left px-5 py-3 transition-all flex items-center gap-3 ${
                          filterCategory === cat.id
                            ? "bg-primary/15 text-primary font-bold"
                            : "text-foreground hover:bg-muted/60"
                        }`}
                      >
                        <div className="w-6 h-6 flex items-center justify-center">
                          {renderCategoryIcon(cat.icon, 16)}
                        </div>
                        <span className="text-sm truncate pr-2">
                          {cat.name}
                        </span>

                        {filterCategory === cat.id && (
                          <div className="ml-auto">
                            <Check size={14} />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* TOMBOL REORDER */}
          {isReordering ? (
            <div className="flex gap-2">
              <AdminBtn
                onClick={() =>
                  setConfirmModal({
                    isOpen: true,
                    title: "Simpan Urutan Baru?",
                    message: "Urutan sertifikat akan diperbarui dan langsung terlihat di halaman portfolio.",
                    onConfirm: handleConfirmOrder,
                  })
                }
                size="normal"
              >
                <Check size={16} /> Save
              </AdminBtn>
              <AdminBtn
                variant="secondary"
                onClick={() => {
                  fetchAllData();
                  setIsReordering(false);
                }}
                size="normal"
              >
                <X size={16} />
              </AdminBtn>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsReordering(true)}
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
          title="Belum Ada Sertifikat"
          description="Tidak ada sertifikat dalam kategori ini. Tambahkan sertifikat baru atau pilih kategori lain."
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
        onCancel={() => setConfirmModal(null)}
      />

      {/* ── Notifikasi Sukses ── */}
      {dragSuccess && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[999] bg-green-500/20 border border-green-500/40 text-green-400 px-8 py-4 rounded-2xl font-bold text-sm backdrop-blur-xl shadow-2xl flex items-center gap-3">
          <Check size={18} /> Order saved successfully!
        </div>
      )}
    </div>
  );
}
