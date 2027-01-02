import { AdminInfoPanel } from "../AdminTitleInfo";
import { useSettingsForEditing } from "../useSettingsForEditing";
import { useDraftForm } from "../useDraftGuard";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Save, X } from "lucide-react";
import { arrayMove } from "@dnd-kit/sortable";
import { BilingualInput } from "../AdminBilingualInput";
import { AdminCard, AdminBtn } from "../AdminSharedUI";
import { siteSettingsApi } from "../../../lib/api/siteSettings";
import { getSafeImageUrl } from "../../../lib/imageHelper";
import { AssetImage } from "../../../components/ui/creative-ledger/AssetImage";
import type { CertificationOverview, SiteSettings } from "../../../types/siteSettings";
import type { Certificate, CertificateRows } from "../../../types/certification";
import { certificateSummary, featuredItems, localizeCollection, TRAIL_LIMIT, trailItems } from "../../../features/certifications/collection";

export function CertificationIntroEditor({ certificates, categories, disabled }: CertificateRows & { disabled: boolean }) {
  const [settings, setSettings, replaceSettings] = useDraftForm<SiteSettings | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const collection = useMemo(() => localizeCollection({ certificates, categories }, [], "id"), [certificates, categories]);
  const loadingNotice = useSettingsForEditing(replaceSettings);
  if (!settings) return loadingNotice;
  const content = settings.landing_content.certifications_overview;
  const trail = trailItems(collection.items, collection.categories, content.trailIds);
  const featured = featuredItems(collection.items, collection.categories, content.featuredIds);
  const update = (change: Partial<CertificationOverview>) => setSettings({
    ...settings, landing_content: { ...settings.landing_content, certifications_overview: { ...content, ...change } },
  });
  const save = async () => {
    setSaving(true);
    try {
      const saved = await siteSettingsApi.update({
        ...settings,
        landing_content: {
          ...settings.landing_content,
          certifications_overview: {
            ...content,
            trailIds: content.trailIds === null ? null : trail.map(item => item.id),
            featuredIds: content.featuredIds === null ? null : featured.map(item => item.id),
          },
        },
      }, "Pengantar sertifikat dan arsip sertifikat diperbarui.", "certifications_overview");
      replaceSettings(saved);
      toast.success("Konten sertifikasi berhasil disimpan.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan konten sertifikasi.");
    } finally {
      setSaving(false);
    }
  };
  const field = (key: Exclude<keyof CertificationOverview, "trailIds" | "featuredIds">, label: string, hint?: string) => (
    <BilingualInput id={"cert-intro-" + key} label={label} hint={hint} value={content[key]}
      onChange={value => update({ [key]: value })} />
  );
  return <div inert={saving} aria-busy={saving}><AdminCard title="Pengantar sertifikat" compactHeader
    info="Kosongkan teks untuk menghapusnya. Panah ke arsip tetap tersedia jika teks tautan dihapus."
    footer={<AdminBtn disabled={saving || disabled} onClick={save}><Save size={16} />Simpan konten sertifikasi</AdminBtn>}>
    <fieldset disabled={saving} className="grid min-w-0 gap-4">
      {field("heading", "Judul bagian")}
      {field("summary", "Teks jumlah di atas tautan", "Gunakan {count} untuk jumlah sertifikat dan {categories} untuk jumlah kategori.")}
      {!disabled && content.summary.id.trim() && <p className="text-sm text-muted-foreground break-words">
        {certificateSummary(content.summary.id, collection.items.length, collection.categories.length, "id")}
      </p>}
      {field("cta", "Teks tautan arsip")}
      {field("empty", "Saat daftar sertifikat kosong")}
      <details className="min-w-0 rounded-xl border p-4">
        <summary className="cursor-pointer text-sm font-medium">Teks halaman arsip</summary>
        <div className="mt-4 grid gap-4">
          {field("archiveHeading", "Judul arsip")}
          {field("openCertificate", "Tombol untuk membuka sertifikat")}
          {field("openCredential", "Tautan kredensial")}
        </div>
      </details>
      <ImageSelection kind="trail" disabled={disabled} manual={content.trailIds !== null}
        images={trail} items={collection.items} onChange={trailIds => update({ trailIds })} />
      <ImageSelection kind="featured" disabled={disabled} manual={content.featuredIds !== null}
        images={featured} items={collection.items} onChange={featuredIds => update({ featuredIds })} />
    </fieldset>
  </AdminCard></div>;
}

function ImageSelection({ kind, disabled, manual, images, items, onChange }: {
  kind: "trail" | "featured";
  disabled: boolean;
  manual: boolean;
  images: Certificate[];
  items: Certificate[];
  onChange: (ids: string[] | null) => void;
}) {
  const featured = kind === "featured";
  const limit = featured ? 3 : TRAIL_LIMIT;
  const name = featured ? "pratinjau" : "jejak";
  const ids = images.map(item => item.id);
  const available = items.filter(item => item.image && !images.some(image => image.image === item.image));
  const guidance = featured
    ? "Pilih hingga tiga sertifikat untuk desktop dan ponsel. Urutan pertama di depan, kedua di kiri, ketiga di kanan. Pilihan otomatis mengutamakan kategori kompetensi."
    : `Pilih hingga ${limit} gambar untuk jejak kursor di sisi kiri dan kanan pada desktop.`;
  return <AdminInfoPanel
    label={featured ? "Sertifikat pilihan di beranda" : "Gambar jejak kursor"}
    status={` · ${manual ? "Pilihan sendiri" : "Otomatis"} (${images.length})`}
    info={`${guidance} Kosongkan pilihan untuk menyembunyikan ${name} tanpa menghapus sertifikat.`}
    className="text-sm"
  >
    <fieldset disabled={disabled} className="mt-4 grid min-w-0 gap-3 text-sm">
      <label className="flex items-center gap-2 font-medium">
        <input type="checkbox" id={"cert-" + kind + "-auto"} checked={!manual} onChange={() => onChange(manual ? null : ids)} />
        Pilih otomatis dari kategori dan urutan arsip
      </label>
      <ol className="grid gap-1">
        {images.map((item, index) => <li key={item.id} className="flex min-w-0 items-center gap-2 border-b py-1">
          <AssetImage className="h-10 w-12 object-contain" src={getSafeImageUrl(item.image)} loading="lazy" alt="" />
          <span className="min-w-0 flex-1 break-words">
            {featured && <span className="block text-xs text-muted-foreground">{["Depan", "Kiri", "Kanan"][index]}</span>}
            {item.title}
          </span>
          {manual && <div className="flex">
            {[-1, 1].map(offset => <button type="button" key={offset} disabled={!ids[index + offset]}
              aria-label={(offset < 0 ? "Naikkan " : "Turunkan ") + item.title}
              onClick={() => onChange(arrayMove(ids, index, index + offset))}
              className="grid size-10 place-items-center rounded-lg hover:bg-muted disabled:opacity-30">
              {offset < 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
            </button>)}
            <button type="button" aria-label={"Hapus dari " + name + " " + item.title}
              onClick={() => onChange(ids.filter(id => id !== item.id))}
              className="grid size-10 place-items-center rounded-lg hover:bg-muted"><X size={16} /></button>
          </div>}
        </li>)}
      </ol>
      {manual && <div className="flex min-w-0 flex-wrap gap-3">
        <select id={"cert-" + kind + "-add"} aria-label={"Tambahkan gambar ke " + name} value=""
          className="min-h-11 min-w-0 flex-1 rounded-lg border bg-background px-2"
          disabled={!available.length || ids.length >= limit}
          onChange={event => onChange([...ids, event.target.value])}>
          <option value="" disabled>Tambah gambar ({ids.length}/{limit})</option>
          {available.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <AdminBtn variant="secondary" disabled={!ids.length} onClick={() => onChange([])}>Kosongkan {name}</AdminBtn>
      </div>}
    </fieldset>
  </AdminInfoPanel>;
}
