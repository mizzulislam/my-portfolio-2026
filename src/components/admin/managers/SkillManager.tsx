import { useFormFeedback, useEditFocus } from "../useFormFeedback";
import { adminLabels } from "../adminLabels";
import { useSettingsForEditing } from "../useSettingsForEditing";
import { AdminDraftActions, translateDraftFields } from "../AdminDraftActions";
import { WorkDeskImageField } from "./WorkDeskContentEditor";
import { mediaFieldUrl } from "@/src/types/portfolioContent";
import { BilingualInput } from "../AdminBilingualInput";
import { Button } from "@/src/components/ui/button";
import { AdminListStatus, AdminListSearch, matchesListSearch } from "../AdminListControls";
import { AdminDraftPreview, DraftContentCard } from "../AdminDraftPreview";
import { useState } from "react";
import React from "react";
import { motion } from "motion/react";
import { confirmDiscard, useDraftForm, useDraftWarning } from "../useDraftGuard";
import { toast } from "sonner";
import { skillsApi } from "@/src/lib/api/skills";
import { useSkills } from "@/src/hooks/useSkills";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import { DEFAULT_SITE_SETTINGS, type SkillsOverviewContent, type SiteSettings } from "@/src/types/siteSettings";
import {
  Plus, Trash2, Edit2, Check, X, Zap, Tag, Brain, Users,
  MessageSquare, Search, Lightbulb, Clock, ShieldCheck, Save,
} from "lucide-react";
import {
  AdminCard, AdminEmptyState, AdminFieldLabel, AdminInput,
  AdminBtn, AdminTextArea, ImageUpload, AdminConfirmModal, AdminPageHeader,
} from "../AdminSharedUI";
import type { SoftSkillDB, HardSkillDB, TechnicalSkillDB } from "@/src/types/skill";

// ─── Tab Type ─────────────────────────────────────────
type SkillTab = "soft" | "hard" | "technical";

function SkillsOverviewContentEditor() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [form, setForm] = useState<SkillsOverviewContent>(DEFAULT_SITE_SETTINGS.landing_content.skills_overview);
  const [saving, setSaving] = useState(false);
  useDraftWarning(!!settings && JSON.stringify(form) !== JSON.stringify(settings.landing_content.skills_overview));

  const loadingNotice = useSettingsForEditing(value => {
    setSettings(value);
    setForm(value.landing_content.skills_overview);
  });
  if (loadingNotice) return loadingNotice;

  const updateGroup = (id: keyof SkillsOverviewContent["groups"], key: "title" | "label" | "example", value: SkillsOverviewContent["groups"][typeof id][typeof key]) => {
    setForm((current) => ({
      ...current,
      groups: { ...current.groups, [id]: { ...current.groups[id], [key]: value } },
    }));
  };

  const save = async () => {
    if (!settings) return;
    if (Object.values(form.illustrations).some(url => url.trim() && !mediaFieldUrl(url))) {
      toast.error("Periksa alamat ilustrasi. Gunakan URL HTTPS atau jalur lokal yang diawali /.");
      return;
    }
    setSaving(true);
    try {
      const saved = await siteSettingsApi.update({
        ...settings,
        landing_content: { ...settings.landing_content, skills_overview: form },
      }, "Pengantar keahlian Keahlian diperbarui.", "skills_overview");
      setSettings(saved);
      setForm(saved.landing_content.skills_overview);
      toast.success("Pengantar keahlian berhasil disimpan");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan konten keahlian");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminCard
      title="Pengantar keahlian"
      info="Kosongkan judul grup untuk menyembunyikan grup dalam bahasa tersebut. Grup tanpa item juga disembunyikan."
      compactHeader
      footer={<AdminBtn onClick={save} disabled={!settings || saving}><Save size={16} />{saving ? "Menyimpan…" : "Simpan Pengantar keahlian"}</AdminBtn>}
    >
      <fieldset disabled={!settings || saving} className="grid min-w-0 gap-4">
        <BilingualInput id="skills-overview-heading" label="Judul Section" value={form.heading} onChange={(value) => setForm((current) => ({ ...current, heading: value }))} />
        <BilingualInput id="skills-overview-description" label="Deskripsi Section" value={form.description} onChange={(value) => setForm((current) => ({ ...current, description: value }))} multiline rows={2} />
        <BilingualInput id="skills-empty" label="Saat daftar keahlian kosong" value={form.empty} onChange={empty => setForm(current => ({ ...current, empty }))} />
        {(Object.keys(form.groups) as Array<keyof SkillsOverviewContent["groups"]>).map((id) => (
          <div key={id} className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">{id === "hard" ? "Keahlian Teknis" : id === "soft" ? "Keahlian Non-Teknis" : "Perangkat Kerja"}</p>
            <WorkDeskImageField id={`skills-${id}-image`} label="Ilustrasi grup" value={form.illustrations[id]}
              onChange={url => setForm(current => ({ ...current, illustrations: { ...current.illustrations, [id]: url } }))} />
            <BilingualInput id={`skills-${id}-title`} label="Judul Accordion" value={form.groups[id].title} onChange={(value) => updateGroup(id, "title", value)} />
            <BilingualInput id={`skills-${id}-label`} label="Label Konten" value={form.groups[id].label} onChange={(value) => updateGroup(id, "label", value)} />
            <BilingualInput id={`skills-${id}-example`} label="Teks Pendukung" value={form.groups[id].example} onChange={(value) => updateGroup(id, "example", value)} multiline rows={3} />
          </div>
        ))}
      </fieldset>
    </AdminCard>
  );
}

// ─── Keahlian nonteknis Manager ──────────────────────────────
function SoftSkillsManager({ softSkills, setSoftSkills, fetchAllSkills, errors, isLoading }: ReturnType<typeof useSkills>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [form, setForm, replaceForm, dirty] = useDraftForm({ name: "", name_id: "" });
  const [editId, setEditId] = useState<string | null>(null);
  const feedback = useFormFeedback(form, !form.name.trim() ? "en" : undefined);
  useEditFocus(editId, "soft-skill-name", isLoading);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const handleSave = async () => {
    if (!form.name.trim()) return feedback.fail("soft-skill-name-en", "Isi nama keahlian dalam bahasa Inggris (EN).", "en");
    setIsSubmitting(true);
    try {
      const name_id = form.name_id.trim();
      if (editId) {
        await skillsApi.update("soft_skills", editId, { name: form.name, name_id });
        toast.success("Soft skill berhasil diperbarui");
      } else {
        const maxOrder =
          softSkills.length > 0
            ? Math.max(...softSkills.map((i) => i.order ?? 0)) + 1
            : 1;
        await skillsApi.create("soft_skills", { name: form.name, name_id, order: maxOrder });
        toast.success("Soft skill berhasil ditambahkan");
      }
      replaceForm({ name: "", name_id: "" });
      setEditId(null);
      fetchAllSkills();
    } catch (err) {
      toast.error("Gagal menyimpan keahlian nonteknis");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (item: SoftSkillDB) => {
    if (!confirmDiscard(dirty)) return;
    replaceForm({ name: item.name, name_id: item.name_id ?? "" });
    setEditId(item.id!);
  };

  const handleDelete = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Keahlian nonteknis?",
      message: "Apakah Anda yakin ingin menghapus keahlian nonteknis ini?",
      onConfirm: async () => {
        try {
          await skillsApi.delete("soft_skills", id);
          if (editId === id) { setEditId(null); replaceForm({ name: "", name_id: "" }); }
          toast.success("Skill berhasil dihapus");
          fetchAllSkills();
        } catch (err) {
          toast.error("Gagal menghapus skill");
        }
        setConfirmModal(null);
      },
    });
  };

  const softIcons: Record<string, any> = {
    communicat: MessageSquare,
    komunikasi: MessageSquare,
    critical: Brain,
    "berpikir kritis": Brain,
    detail: Search,
    "berorientasi detail": Search,
    fast: Zap,
    "pembelajar cepat": Zap,
    problem: Lightbulb,
    "penyelesaian masalah": Lightbulb,
    team: Users,
    "kerja sama tim": Users,
    time: Clock,
    "manajemen waktu": Clock,
    ethic: ShieldCheck,
    "etika kerja": ShieldCheck,
  };

  const getIcon = (name: string) => {
    const n = name.toLowerCase();
    for (const [key, Icon] of Object.entries(softIcons)) {
      if (n.includes(key)) return Icon;
    }
    return Tag;
  };

  const query = searchQuery.trim().toLocaleLowerCase();
  const visibleItems = softSkills.filter((item) => !query || matchesListSearch(query, item.name, item.name_id));

  return (
    <div className="space-y-6" inert={isSubmitting} aria-busy={isSubmitting}>
      <AdminCard
        feedback={feedback}
        title={editId ? `Edit · ${softSkills.find(item => item.id === editId)?.name || form.name}` : "Tambah keahlian nonteknis"}
        compactHeader
        preview={<AdminDraftPreview fill bilingual>{(lang) => <DraftContentCard title={(lang === "id" && form.name_id) || form.name} subtitle="Keahlian nonteknis"><Brain className="size-5 text-primary" /></DraftContentCard>}</AdminDraftPreview>}
        bilingual
        defaultLanguage="en"
        actions={<AdminDraftActions resetLabel={editId ? "Batalkan edit" : "Kosongkan formulir"}
            onTranslate={translateDraftFields(form, setForm, [["name_id", "name"]])}
            onReset={() => { if (!confirmDiscard(dirty)) return; replaceForm({ name: "", name_id: "" }); setEditId(null); }}
            disabled={isSubmitting}
          />}
        footer={<>
          <AdminBtn onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Simpan Keahlian nonteknis
          </AdminBtn>
        </>}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <div className="col-span-full">
            <BilingualInput
              id="soft-skill-name"
              label="Nama keahlian"
              required requiredLanguage="en"
              value={{ id: form.name_id, en: form.name }}
              onChange={({ id, en }) => setForm({ name_id: id, name: en })}
            />
          </div>
        </div>

      </AdminCard>

      <AdminCard title={`Daftar Keahlian nonteknis (${visibleItems.length})`} compactHeader actions={<AdminListSearch label="Cari Keahlian nonteknis" value={searchQuery} onChange={setSearchQuery} className="sm:w-56 sm:flex-none" />}>
        {visibleItems.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleItems.map((item) => {
              const Icon = getIcon(item.name);
              return (
                <div
                  key={item.id}
                  className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-border bg-muted/20 p-3 transition-colors hover:border-primary/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                      <Icon size={16} className="text-indigo-400" />
                    </div>
                    <div>
                      <p className="text-sm font-black text-foreground">{item.name}</p>
                      {item.name_id && (
                        <p className="text-[10px] text-muted-foreground">{item.name_id}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 justify-end gap-1">
                    <Button type="button" variant="ghost" size="table-action" aria-label={`Edit ${item.name}`}
                      onClick={() => handleEdit(item)}
                  className="text-primary hover:bg-primary/10 hover:text-primary"
                    >
                      <Edit2 size={15} />
                    </Button>
                    <Button type="button" variant="ghost" size="table-action" aria-label={`Hapus ${item.name}`}
                      onClick={() => handleDelete(item.id!)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : isLoading || errors.soft ? null : (
          <AdminEmptyState icon={Tag} actionLabel={softSkills.length ? "Hapus pencarian" : undefined} onAction={() => setSearchQuery("")} title={softSkills.length ? "Keahlian nonteknis tidak ditemukan" : "Belum ada Keahlian nonteknis"} description={softSkills.length ? "Coba kata kunci lain." : "Tambahkan melalui formulir di atas."} />
        )}
      </AdminCard>
      <AdminConfirmModal
        isOpen={confirmModal?.isOpen || false}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />
    </div>
  );
}

// ─── Keahlian teknis Manager ──────────────────────────────
function HardSkillsManager({ hardSkills, setHardSkills, fetchAllSkills, errors, isLoading }: ReturnType<typeof useSkills>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [form, setForm, replaceForm, dirty] = useDraftForm({ name: "", name_id: "" });
  const [editId, setEditId] = useState<string | null>(null);
  const feedback = useFormFeedback(form, !form.name.trim() ? "en" : undefined);
  useEditFocus(editId, "hard-skill-name", isLoading);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const handleSave = async () => {
    if (!form.name.trim()) return feedback.fail("hard-skill-name-en", "Isi nama keahlian dalam bahasa Inggris (EN).", "en");
    setIsSubmitting(true);
    try {
      const name_id = form.name_id.trim();
      if (editId) {
        await skillsApi.update("hard_skills", editId, { name: form.name, name_id });
        toast.success("Hard skill berhasil diperbarui");
      } else {
        const maxOrder =
          hardSkills.length > 0
            ? Math.max(...hardSkills.map((i) => i.order ?? 0)) + 1
            : 1;
        await skillsApi.create("hard_skills", { name: form.name, name_id, order: maxOrder });
        toast.success("Hard skill berhasil ditambahkan");
      }
      replaceForm({ name: "", name_id: "" });
      setEditId(null);
      fetchAllSkills();
    } catch (err) {
      toast.error("Gagal menyimpan keahlian teknis");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (item: HardSkillDB) => {
    if (!confirmDiscard(dirty)) return;
    replaceForm({ name: item.name, name_id: item.name_id ?? "" });
    setEditId(item.id!);
  };

  const handleDelete = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Keahlian teknis?",
      message: "Apakah Anda yakin ingin menghapus keahlian teknis ini?",
      onConfirm: async () => {
        try {
          await skillsApi.delete("hard_skills", id);
          if (editId === id) { setEditId(null); replaceForm({ name: "", name_id: "" }); }
          toast.success("Skill berhasil dihapus");
          fetchAllSkills();
        } catch (err) {
          toast.error("Gagal menghapus skill");
        }
        setConfirmModal(null);
      },
    });
  };

  const query = searchQuery.trim().toLocaleLowerCase();
  const visibleItems = hardSkills.filter((item) => !query || matchesListSearch(query, item.name, item.name_id));

  return (
    <div className="space-y-6" inert={isSubmitting} aria-busy={isSubmitting}>
      <AdminCard
        feedback={feedback}
        title={editId ? `Edit · ${hardSkills.find(item => item.id === editId)?.name || form.name}` : "Tambah keahlian teknis"}
        compactHeader
        preview={<AdminDraftPreview fill bilingual>{(lang) => <DraftContentCard title={(lang === "id" && form.name_id) || form.name} subtitle="Keahlian teknis"><Zap className="size-5 text-primary" /></DraftContentCard>}</AdminDraftPreview>}
        bilingual
        defaultLanguage="en"
        actions={<AdminDraftActions resetLabel={editId ? "Batalkan edit" : "Kosongkan formulir"}
            onTranslate={translateDraftFields(form, setForm, [["name_id", "name"]])}
            onReset={() => { if (!confirmDiscard(dirty)) return; replaceForm({ name: "", name_id: "" }); setEditId(null); }}
            disabled={isSubmitting}
          />}
        footer={<>
          <AdminBtn onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Simpan Keahlian teknis
          </AdminBtn>
        </>}
      >
        <div className="col-span-full">
          <BilingualInput
            id="hard-skill-name"
            label="Nama keahlian"
            required requiredLanguage="en"
            value={{ id: form.name_id, en: form.name }}
            onChange={({ id, en }) => setForm({ name_id: id, name: en })}
          />
        </div>

      </AdminCard>

      <AdminCard title={`Daftar Keahlian teknis (${visibleItems.length})`} compactHeader actions={<AdminListSearch label="Cari Keahlian teknis" value={searchQuery} onChange={setSearchQuery} className="sm:w-56 sm:flex-none" />}>
        {visibleItems.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-border bg-muted/20 p-3 hover:border-primary/30"
              >
                <span className="text-sm font-bold text-foreground">
                  {item.name}
                </span>
                {item.name_id && (
                  <span className="text-[10px] text-muted-foreground">
                    / {item.name_id}
                  </span>
                )}
                <div className="ml-auto flex shrink-0 justify-end gap-1">
                  <Button type="button" variant="ghost" size="table-action" aria-label={`Edit ${item.name}`}
                    onClick={() => handleEdit(item)}
                  className="text-primary hover:bg-primary/10 hover:text-primary"
                  >
                    <Edit2 size={12} />
                  </Button>
                  <Button type="button" variant="ghost" size="table-action" aria-label={`Hapus ${item.name}`}
                    onClick={() => handleDelete(item.id!)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 size={12} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : isLoading || errors.hard ? null : (
          <AdminEmptyState icon={Tag} actionLabel={hardSkills.length ? "Hapus pencarian" : undefined} onAction={() => setSearchQuery("")} title={hardSkills.length ? "Keahlian teknis tidak ditemukan" : "Belum ada Keahlian teknis"} description={hardSkills.length ? "Coba kata kunci lain." : "Tambahkan melalui formulir di atas."} />
        )}
      </AdminCard>
      <AdminConfirmModal
        isOpen={confirmModal?.isOpen || false}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />
    </div>
  );
}

// ─── Technical Skills Manager ─────────────────────────
function TechnicalSkillsManager({ technicalSkills, setTechnicalSkills, fetchAllSkills, errors, isLoading }: ReturnType<typeof useSkills>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [form, setForm, replaceForm, dirty] = useDraftForm<TechnicalSkillDB>({
    name: "",
    category: "",
    logo_url: "",
  });
  const [editId, setEditId] = useState<string | null>(null);
  const feedback = useFormFeedback(form);
  useEditFocus(editId, "tool-name", isLoading);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageResetKey, setImageResetKey] = useState(0);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const handleSave = async () => {
    if (!form.name.trim()) return feedback.fail("tool-name", "Isi nama perangkat kerja.");
    setIsSubmitting(true);
    try {
      const dataToSave = {
        name: form.name,
        category: form.category,
        logo_url: form.logo_url,
      };
      if (editId) {
        await skillsApi.update("skills", editId, dataToSave);
        toast.success("Technical skill berhasil diperbarui");
      } else {
        const maxOrder =
          technicalSkills.length > 0
            ? Math.max(...technicalSkills.map((i) => i.order ?? 0)) + 1
            : 1;
        await skillsApi.create("skills", { ...dataToSave, order: maxOrder });
        toast.success("Technical skill berhasil ditambahkan");
      }
      replaceForm({ name: "", category: "", logo_url: "" });
      setEditId(null);
      setImageResetKey((k) => k + 1);
      fetchAllSkills();
    } catch (err) {
      toast.error("Gagal menyimpan perangkat kerja");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (item: TechnicalSkillDB) => {
    if (!confirmDiscard(dirty)) return;
    replaceForm({
      name: item.name,
      category: item.category ?? "",
      logo_url: item.logo_url ?? "",
    });
    setEditId(item.id!);
    setImageResetKey((k) => k + 1);
  };

  const handleDelete = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Perangkat kerja?",
      message: "Apakah Anda yakin ingin menghapus technical tool ini?",
      onConfirm: async () => {
        try {
          await skillsApi.delete("skills", id);
          if (editId === id) {
            replaceForm({ name: "", category: "", logo_url: "" });
            setEditId(null);
            setImageResetKey(k => k + 1);
          }
          toast.success("Tool berhasil dihapus");
          fetchAllSkills();
        } catch (err) {
          toast.error("Gagal menghapus tool");
        }
        setConfirmModal(null);
      },
    });
  };

  const query = searchQuery.trim().toLocaleLowerCase();
  const visibleItems = technicalSkills.filter((item) => !query || matchesListSearch(query, item.name, item.category));

  return (
    <div className="space-y-6" inert={isSubmitting} aria-busy={isSubmitting}>
      <AdminCard
        feedback={feedback}
        title={editId ? `Edit · ${technicalSkills.find(item => item.id === editId)?.name || form.name}` : "Tambah perangkat kerja"}
        compactHeader
        preview={
          <AdminDraftPreview
            fill
            controls={
              <ImageUpload
                value={form.logo_url ?? ""}
                onChange={(url) => setForm({ ...form, logo_url: url })}
                label="Unggah Logo / Media Tool"
                resetKey={imageResetKey}
                previewClassName="h-[3.875rem]"
              />
            }
          >
            <DraftContentCard title={form.name} subtitle={form.category} image={form.logo_url} imageStyle="icon" />
          </AdminDraftPreview>
        }
        actions={<AdminDraftActions resetLabel={editId ? "Batalkan edit" : "Kosongkan formulir"} onReset={() => {
            if (!confirmDiscard(dirty)) return;
            replaceForm({ name: "", category: "", logo_url: "" });
            setEditId(null);
            setImageResetKey((key) => key + 1);
          }} disabled={isSubmitting} />}
        footer={<>
          <AdminBtn onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Simpan Tool
          </AdminBtn>
        </>}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <div>
            <AdminFieldLabel htmlFor="tool-name" required>Nama perangkat kerja</AdminFieldLabel>
            <AdminInput id="tool-name" required {...feedback.field("tool-name")}
              placeholder="MS Excel, SPSS, Python..."
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <AdminFieldLabel htmlFor="tool-category">Kategori (opsional)</AdminFieldLabel>
            <AdminInput id="tool-category"
              placeholder="Spreadsheet, Statistics, Programming..."
              value={form.category ?? ""}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>
        </div>

      </AdminCard>

      <AdminCard title={`Daftar Perangkat kerja (${visibleItems.length})`} compactHeader actions={<AdminListSearch label="Cari Perangkat kerja" value={searchQuery} onChange={setSearchQuery} className="sm:w-56 sm:flex-none" />}>
        {visibleItems.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleItems.map((item) => (
              <div
                key={item.id}
                className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-muted/20 p-3 transition-colors hover:border-primary/30"
              >
                {/* Logo preview */}
                <div className="w-14 h-14 rounded-2xl bg-white border border-border flex items-center justify-center overflow-hidden">
                  {item.logo_url ? (
                    <AssetImage
                      src={getSafeImageUrl(item.logo_url)}
                      alt={item.name}
                      className="w-full h-full object-contain p-1.5"
                    />
                  ) : (
                    <Tag size={20} className="text-slate-500" />
                  )}
                </div>
                <div className="min-w-0 break-words">
                  <p className="text-xs font-black text-foreground uppercase tracking-tight">
                    {item.name}
                  </p>
                  {item.category && (
                    <p className="text-[9px] text-muted-foreground uppercase tracking-widest">
                      {item.category}
                    </p>
                  )}
                </div>
                {/* Actions */}
                <div className="mt-auto flex justify-end gap-1 border-t border-border pt-2">
                  <Button type="button" variant="ghost" size="table-action" aria-label={`Edit ${item.name}`}
                    onClick={() => handleEdit(item)}
                  className="text-primary hover:bg-primary/10 hover:text-primary"
                  >
                    <Edit2 size={12} />
                  </Button>
                  <Button type="button" variant="ghost" size="table-action" aria-label={`Hapus ${item.name}`}
                    onClick={() => handleDelete(item.id!)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 size={12} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : isLoading || errors.technical ? null : (
          <AdminEmptyState icon={Tag} actionLabel={technicalSkills.length ? "Hapus pencarian" : undefined} onAction={() => setSearchQuery("")} title={technicalSkills.length ? "Perangkat kerja tidak ditemukan" : "Belum ada Perangkat kerja"} description={technicalSkills.length ? "Coba kata kunci lain." : "Tambahkan melalui formulir di atas."} />
        )}
      </AdminCard>
      <AdminConfirmModal
        isOpen={confirmModal?.isOpen || false}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />
    </div>
  );
}

// ─── Main Export ──────────────────────────────────────
export default function SkillManager() {
  const [activeTab, setActiveTab] = useState<SkillTab>("soft");
  const skills = useSkills();
  const [visited, setVisited] = useState<SkillTab[]>(["soft"]);
  const managers = { soft: SoftSkillsManager, hard: HardSkillsManager, technical: TechnicalSkillsManager };

  const tabs: { key: SkillTab; label: string; icon: any }[] = [
    { key: "soft", label: "Keahlian nonteknis", icon: Brain },
    { key: "hard", label: "Keahlian teknis", icon: Zap },
    { key: "technical", label: "Perangkat kerja", icon: Tag },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* ── Page Header ── */}
      <AdminPageHeader
        title={adminLabels.skills}
        info="Kelola kelompok dan daftar keahlian yang tampil di halaman portofolio."
        icon={Zap}
      />

      <SkillsOverviewContentEditor />

      {/* Tab Header */}
      <div className="flex flex-wrap gap-2 bg-card border border-border rounded-2xl p-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={activeTab === tab.key}
            onClick={() => {
              setVisited(keys => keys.includes(tab.key) ? keys : [...keys, tab.key]);
              setActiveTab(tab.key);
            }}
            className={`flex-auto flex items-center justify-center gap-2 px-2 sm:flex-1 sm:px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === tab.key
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
            }`}
          >
            <tab.icon className="shrink-0" size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Keep visited forms mounted so each tab retains its draft and language. */}
      {visited.map(key => {
        const Manager = managers[key];
        return (
          <motion.div key={key} hidden={activeTab !== key}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
            <AdminListStatus loading={skills.isLoading} failed={skills.errors[key]} name="daftar keahlian"
              hasData={!!skills[`${key}Skills`].length} retry={skills.fetchAllSkills} />
            <div inert={skills.isLoading || skills.errors[key]} className={skills.isLoading || skills.errors[key] ? "mt-4" : undefined}>
              <Manager {...skills} />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
