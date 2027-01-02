import { AdminInfoPanel } from "../AdminTitleInfo";
import { confirmDiscard } from "../useDraftGuard";
import { useContext, useEffect, useState, type ReactNode } from "react";
import { LandingDrafts, rememberDraft, restoreDraft, type LandingSection as Section } from "../landingDrafts";
import { Mail, PanelBottom, Save } from "lucide-react";
import { arrayMove } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import { ValidatedInput, ValidationIssue } from "../AdminValidatedInput";
import { focusField, type FormIssue } from "../useFormFeedback";
import { Button } from "@/src/components/ui/button";
import type { Bilingual, SiteSettings } from "@/src/types/siteSettings";
import {
  anchors, destinations, linkTarget, mediaFieldUrl, mediaUrl, validTimeZone, validateContactChannels,
  type ContactContent, type FooterContent, type LinkItem, type ProjectsOverview, type Topic,
} from "@/src/types/portfolioContent";
import { AdminCard, AdminPageHeader } from "../AdminSharedUI";
import { BilingualInput } from "../AdminBilingualInput";
import { CollectionEditor, WorkDeskImageField } from "./WorkDeskContentEditor";

const titles = { projects_overview: "Teks arsip proyek", contact: "Kontak", footer: "Footer" };
const emptyLabel = () => ({ id: "", en: "" });
const groups = { navigation: "Navigasi", archive: "Arsip dan laman", network: "Jejaring", policies: "Kebijakan" } as const;
const groupKeys = Object.keys(groups) as Array<keyof typeof groups>;

function Panel({ label, info, status, children }: { label: string; info?: string; status?: string; children: ReactNode }) {
  const invalid = useContext(ValidationIssue)?.panel === label;
  const marker = invalid ? " · Perlu diperbaiki" : "";
  const fields = <div className="mt-4 grid min-w-0 gap-4">{children}</div>;
  if (info) return <AdminInfoPanel label={label} info={info} status={(status ?? "") + marker}>{fields}</AdminInfoPanel>;
  return <details className="min-w-0 rounded-xl border border-border px-4 py-3">
    <summary className="cursor-pointer font-semibold">{label}{marker}</summary>
    {fields}
  </details>;
}

type FieldList<T> = Array<[keyof T, string, boolean?]>;
function copyFields<T extends Record<string, Bilingual>>(prefix: string, text: T, update: (next: T) => void) {
  return (fields: FieldList<T>) => fields.map(([key, label, multiline]) => (
    <BilingualInput key={String(key)} id={prefix + "-" + String(key)} label={label}
      multiline={multiline} value={text[key]} onChange={value => update({ ...text, [key]: value })} />
  ));
}

function projectFields(text: ProjectsOverview, update: (text: ProjectsOverview) => void) {
  const fields = copyFields("projects", text, update);
  return <>
    {fields([["title", "Judul animasi"], ["heading", "Judul arsip"], ["open", "Ajakan membuka map"],
      ["empty", "Saat daftar proyek kosong"], ["category", "Kategori jika belum diisi"], ["description", "Deskripsi jika ringkasan dan hasil kosong", true]])}
    <Panel label="Isi map dan petunjuk membaca">
      {fields([["folder", "Label nomor map"], ["summary", "Judul ringkasan"], ["record", "Judul identitas"],
        ["attachment", "Judul lampiran"], ["preview", "Judul pratinjau"], ["end", "Penutup ringkasan"],
        ["stacked", "Petunjuk mode tumpuk", true], ["spread", "Petunjuk mode rapi", true]])}
    </Panel>
    <Panel label="Tautan dan halaman detail">
      {fields([["badge", "Lencana demo"], ["view", "Tombol demo di map"], ["visit", "Tautan pada ringkasan"],
        ["back", "Tautan kembali ke arsip"], ["detail", "Detail proyek"], ["demo", "Tombol demo di artikel"],
        ["outcomes", "Judul hasil utama"], ["gallery", "Judul galeri"], ["unavailable", "Saat detail kosong"], ["contact", "Tombol kontak"]])}
    </Panel>
  </>;
}

function Entries<T extends Topic>({ name, prefix, items, create, update, extra }: {
  name: string; prefix: string; items: T[]; create: () => T; update: (next: T[]) => void;
  extra?: (item: T, change: (next: T) => void) => ReactNode;
}) {
  return <CollectionEditor name={name} items={items}
    getTitle={(item, n) => (n + 1) + ". " + (item.label.id || item.label.en || name + " baru")}
    onAdd={() => update([...items, create()])}
    onRemove={id => update(items.filter(item => item.id !== id))}
    onMove={(id, step) => {
      const index = items.findIndex(item => item.id === id);
      update(arrayMove(items, index, index + step));
    }}
    renderFields={item => {
      const change = (next: T) => update(items.map(prev => prev.id === item.id ? next : prev));
      return <>
        <BilingualInput id={prefix + "-" + item.id} label={"Teks " + name} value={item.label}
          onChange={label => change({ ...item, label })} />
        {extra?.(item, change)}
      </>;
    }} />;
}

function LinkList({ prefix, items, update, contact = false }: {
  prefix: string; items: LinkItem[]; update: (next: LinkItem[]) => void; contact?: boolean;
}) {
  return <Entries name="tautan" prefix={prefix} items={items} update={update}
    create={() => ({ id: crypto.randomUUID(), label: emptyLabel(), href: "" })}
    extra={(item, change) => {
      const preset = Object.hasOwn(destinations, item.href) || (!contact && anchors.includes(item.href));
      return <>
        <label className="grid gap-2 text-sm font-medium">Tujuan tautan
          <select className="h-10 w-full rounded-xl border bg-card px-3" value={preset ? item.href : ""}
            onChange={e => change({ ...item, href: e.target.value })}>
            <option value="">Alamat sendiri</option>
            <optgroup label="Dari Pengaturan Situs">
              {Object.entries(destinations).map(([target, label]) => <option key={target} value={target}>{label}</option>)}
            </optgroup>
            {!contact && <optgroup label="Bagian beranda">
              {anchors.map(target => <option key={target}>{target}</option>)}
            </optgroup>}
          </select>
        </label>
        {!preset && <label className="grid gap-2 text-sm font-medium">Alamat tautan
          <ValidatedInput id={`${prefix}-${item.id}-href`} value={item.href} onChange={e => change({ ...item, href: e.target.value })} />
          <span className="text-xs text-muted-foreground">Gunakan https://, /halaman, mailto: atau tel:</span>
        </label>}
      </>;
    }} />;
}

function contactFields(value: ContactContent, change: (next: ContactContent) => void) {
  const fields = copyFields("contact", value.text, text => change({ ...value, text }));
  const pictures = { backdrop: "Latar foto", portrait: "Potret", stamp: "Prangko", pen: "Pena", signature: "Tanda tangan pengganti" };
  return <>
    {fields([["heading", "Judul bagian"], ["title", "Judul ajakan", true], ["summary", "Deskripsi", true]])}
    <Panel label="Tombol dan tautan kontak" info="Kosongkan teks tombol untuk menyembunyikannya. Tautan tambahan tampil sesudah tombol kontak.">
      {fields([["write", "Buka formulir"], ["whatsapp", "WhatsApp"], ["email", "Salin email"], ["copied", "Setelah email disalin"]])}
      <LinkList prefix="contact" contact items={value.links} update={links => change({ ...value, links })} />
    </Panel>
    <Panel label="Topik cepat" info="Saat dipilih, teks topik mengisi subjek pesan.">
      <p className="text-sm text-muted-foreground">Gunakan 3 sampai 180 karakter per topik. Teks topik harus unik dalam setiap bahasa.</p>
      <Entries name="topik" prefix="topic" items={value.topics} update={topics => change({ ...value, topics })}
        create={() => ({ id: crypto.randomUUID(), label: emptyLabel() })} />
    </Panel>
    <Panel label="Formulir pesan" info="Label kolom wajib, judul dialog, status pengiriman dan tombol utama memakai teks bawaan jika kosong.">
      <label><input type="checkbox" checked={value.showForm} onChange={e => change({ ...value, showForm: e.target.checked })} /> Tampilkan formulir di Kontak dan Footer</label>
      {fields([["formTitle", "Judul formulir"], ["firstName", "Label nama depan"], ["firstHint", "Contoh nama depan"],
        ["lastName", "Label nama belakang"], ["lastHint", "Contoh nama belakang"], ["address", "Label email"],
        ["emailHint", "Contoh email"], ["subject", "Label subjek"], ["subjectHint", "Contoh subjek"],
        ["message", "Label pesan"], ["messageHint", "Contoh pesan", true], ["required", "Petunjuk pengisian"],
        ["cancel", "Batal"], ["submit", "Kirim"], ["sending", "Saat mengirim"], ["success", "Pesan berhasil"],
        ["failure", "Pesan gagal", true], ["again", "Kirim lagi"], ["done", "Selesai"]])}
    </Panel>
    <Panel label="Kartu pos dan gambar">
      <label><input type="checkbox" checked={value.showArt} onChange={e => change({ ...value, showArt: e.target.checked })} /> Tampilkan ilustrasi</label>
      {fields([["postcard", "Judul kartu"], ["airmail", "Label pengiriman"], ["greeting", "Salam"],
        ["city", "Kota stempel"], ["year", "Tahun stempel"]])}
      <label><input type="checkbox" checked={value.showSignature} onChange={e => change({ ...value, showSignature: e.target.checked })} /> Tampilkan tanda tangan</label>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        {(Object.keys(pictures) as (keyof typeof pictures)[]).map(key =>
          <WorkDeskImageField key={key} id={"postcard-" + key} label={pictures[key]} value={value.images[key]}
            onChange={url => change({ ...value, images: { ...value.images, [key]: url } })} />)}
      </div>
    </Panel>
  </>;
}

function footerFields(value: FooterContent, change: (next: FooterContent) => void) {
  const fields = copyFields("footer", value.text, text => change({ ...value, text }));
  const pictures = { light: "Logo mode terang", dark: "Logo mode gelap", landscape: "Latar footer" };
  return <>
    {fields([["brand", "Nama situs"], ["bio", "Bio", true], ["creatorBio", "Bio mode Seni", true],
      ["wordmark", "Nama besar di footer"], ["copyright", "Hak cipta"]])}
    <Panel label="Jam dan lokasi">
      <label><input type="checkbox" checked={value.showClock} onChange={e => change({ ...value, showClock: e.target.checked })} /> Tampilkan jam</label>
      <label className="grid gap-2 text-sm font-medium">Zona waktu IANA, misalnya Asia/Jakarta
        <ValidatedInput id="footer-timezone" value={value.timeZone} onChange={e => change({ ...value, timeZone: e.target.value })} />
      </label>
      {fields([["location", "Teks lokasi di samping jam"]])}
    </Panel>
    {groupKeys.map(key => <Panel key={key} label={groups[key]} status={` (${value[key].length})`}
      info="Tautan yang mengikuti Pengaturan Situs disembunyikan jika alamatnya kosong.">
      {fields([[key, key === "policies" ? "Label untuk pembaca layar" : "Judul kolom"]])}
      <LinkList prefix={key} items={value[key]} update={links => change({ ...value, [key]: links })} />
    </Panel>)}
    <Panel label="Logo dan latar">
      {(Object.keys(pictures) as (keyof typeof pictures)[]).map(key =>
        <WorkDeskImageField key={key} id={"footer-" + key} label={pictures[key]} value={value.images[key]}
          onChange={url => change({ ...value, images: { ...value.images, [key]: url } })} />)}
    </Panel>
  </>;
}

function validate(section: Section, settings: SiteSettings): (FormIssue & { panel?: string }) | undefined {
  if (section === "projects_overview") return;
  const contact = section === "contact";
  const content = settings.landing_content[section];
  if (contact) {
    const message = validateContactChannels(settings);
    if (message) return { id: message.includes("WhatsApp") ? "contact-whatsapp" : "contact-email", message };
  }
  const lists: [string, string, LinkItem[]][] = [];
  if (contact) {
    const { topics, links } = settings.landing_content.contact;
    lists.push(["Tombol dan tautan kontak", "contact", links]);
    const seen = { id: new Set<string>(), en: new Set<string>() };
    for (const [i, topic] of topics.entries()) {
      const panel = "Topik cepat";
      const prefix = "topic-" + topic.id + "-";
      if (!topic.label.id.trim() && !topic.label.en.trim()) {
        return { panel, id: prefix + "id", message: `Isi atau hapus topik ${i + 1}.` };
      }
      for (const lang of ["id", "en"] as const) {
        const label = topic.label[lang].trim();
        if (!label) continue;
        if (label.length < 3 || label.length > 180 || seen[lang].has(label)) {
          return { panel, id: prefix + lang, message: `Topik ${i + 1} (${lang.toUpperCase()}) harus unik dan berisi 3 sampai 180 karakter.` };
        }
        seen[lang].add(label);
      }
    }
  } else {
    const footer = settings.landing_content.footer;
    if (!validTimeZone(footer.timeZone)) return { panel: "Jam dan lokasi", id: "footer-timezone", message: "Zona waktu tidak dikenali. Gunakan nama seperti Asia/Jakarta." };
    for (const key of groupKeys) lists.push([groups[key], key, footer[key]]);
  }
  for (const [panel, prefix, items] of lists) {
    for (const [i, item] of items.entries()) {
      const id = `${prefix}-${item.id}-`;
      if (!item.label.id.trim() && !item.label.en.trim()) {
        return { panel, id: id + "id", message: `${panel} · Isi teks tautan ${i + 1} dalam ID atau EN, atau hapus tautannya.` };
      }
      if (!linkTarget(item.href) || (contact && item.href.trim().startsWith("#"))) {
        return { panel, id: id + "href", message: `${panel} · Pilih tujuan atau periksa alamat tautan ${i + 1}.` };
      }
    }
  }
  for (const [key, url] of Object.entries(content.images)) {
    if (url.trim() && !mediaFieldUrl(url)) return {
      panel: contact ? "Kartu pos dan gambar" : "Logo dan latar",
      id: (contact ? "postcard-" : "footer-") + key,
      message: "Periksa gambar. Gunakan tautan HTTPS atau jalur lokal yang diawali /.",
    };
  }
}

export default function LandingEditor({ section }: { section: Section }) {
  const drafts = useContext(LandingDrafts)!;
  const [saved, setSaved] = useState<SiteSettings>();
  const [draft, displayDraft] = useState<SiteSettings>();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false);
    siteSettingsApi.getForEditing().then(data => {
      if (!active) return;
      const restored = restoreDraft(section, drafts.get(section), data);
      if (drafts.has(section)) drafts.set(section, restored);
      setSaved(restored.base);
      displayDraft(restored.value);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt, drafts, section]);
  if (failed) return <div role="alert">Konten gagal dimuat. <Button onClick={() => setAttempt(n => n + 1)}>Coba lagi</Button></div>;
  if (!draft || !saved) return <p role="status">Memuat konten…</p>;

  const title = titles[section];
  const content = draft.landing_content;
  const setDraft = (next: SiteSettings) => {
    rememberDraft(drafts, section, saved, next);
    displayDraft(drafts.has(section) ? next : saved);
  };
  const update = (value: SiteSettings["landing_content"][Section]) =>
    setDraft({ ...draft, landing_content: { ...content, [section]: value } });
  const error = validate(section, draft);
  const save = async () => {
    if (saving || error) return;
    setSaving(true);
    try {
      const result = await siteSettingsApi.update(draft, "Konten " + title + " diperbarui.", section);
      if (drafts.get(section)?.value === draft) drafts.delete(section);
      setSaved(result);
      displayDraft(result);
      toast.success(title + " berhasil disimpan.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal menyimpan konten.");
    } finally { setSaving(false); }
  };
  return <div className="grid min-w-0 gap-6">
    {section !== "projects_overview" && <AdminPageHeader title={title} icon={section === "contact" ? Mail : PanelBottom}
      info="Perubahan berlaku untuk beranda dan halaman yang memakai konten yang sama." />}
    <AdminCard title={section === "projects_overview" ? title : "Konten " + title} compactHeader
      info="Kosongkan teks untuk menghapusnya pada bahasa tersebut. Simpan untuk menerbitkan perubahan."
      footer={<>
        {error && <div className="flex basis-full flex-wrap items-center gap-2">
          <p role="alert" className="mr-auto text-sm text-destructive">{error.message}</p>
          <Button type="button" variant="outline" onClick={() => focusField(error.id)}>Ke kolom bermasalah</Button>
        </div>}
        <Button variant="outline" disabled={saving || saved === draft} onClick={() => { if (confirmDiscard(saved !== draft)) setDraft(saved); }}>Batalkan perubahan</Button>
        <Button disabled={saving || saved === draft || !!error} onClick={save} loading={saving}><Save /> Simpan {title.toLowerCase()}</Button>
      </>}>
      <ValidationIssue.Provider value={error ?? null}>
      <fieldset disabled={saving} className="grid min-w-0 gap-4">
        {section === "projects_overview" && projectFields(content.projects_overview, update)}
        {section === "contact" && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">Email kontak
              <ValidatedInput id="contact-email" type="email" value={draft.email} onChange={e => setDraft({ ...draft, email: e.target.value })} />
            </label>
            <label className="grid gap-2 text-sm font-medium">Nomor WhatsApp
              <ValidatedInput id="contact-whatsapp" type="tel" value={draft.whatsapp_number} onChange={e => setDraft({ ...draft, whatsapp_number: e.target.value })} />
            </label>
          </div>
          <p className="text-sm text-muted-foreground">Kedua alamat mengikuti Pengaturan Situs dan digunakan juga di Footer. Kosongkan untuk menghapus tombolnya.</p>
          {contactFields(content.contact, update)}
        </>}
        {section === "footer" && footerFields(content.footer, update)}
      </fieldset>
      </ValidationIssue.Provider>
    </AdminCard>
  </div>;
}
