import type { Bilingual, SiteSettings } from "./siteSettings";
import { policyPages } from "../features/policies/pages";

const pair = (id: string, en = id): Bilingual => ({ id, en });

export const projectCopy = {
  title: pair("PROYEK SAYA", "MY PROJECTS"),
  heading: pair("Arsip proyek", "Project archive"),
  open: pair("Buka berkas", "Open dossier"),
  empty: pair("Belum ada proyek.", "No projects yet."),
  description: pair("Dokumentasi arsip proyek, hasil penerapan, serta lampiran antarmuka dalam berkas lengkap.",
    "Complete project dossier covering architecture notes, key outcomes, and visual evidence."),
  category: pair("Proyek", "Project"),
  folder: pair("Map", "Folder"),
  back: pair("Proyek Saya", "My Projects"),
  summary: pair("Ringkasan", "Overview"),
  outcomes: pair("Hasil utama", "Key outcomes"),
  record: pair("Identitas proyek", "Project record"),
  attachment: pair("Lampiran Galeri", "Gallery Proof"),
  preview: pair("Pratinjau", "Preview"),
  end: pair("Akhir ringkasan", "End of dossier"),
  stacked: pair("Seret setiap lembar satu per satu untuk membaca halaman berikutnya, atau pilih mode rapi.",
    "Drag stacked sheets one by one to read, or switch to arrange view."),
  spread: pair("Arahkan kursor ke tepi kanan/kiri kertas putih lalu klik untuk membalik halaman.",
    "Hover and click the right or left paper edge to turn pages."),
  badge: pair("Live Project"),
  view: pair("Lihat proyek", "View project"),
  visit: pair("Kunjungi proyek", "Visit project"),
  detail: pair("Detail proyek", "Project details"),
  demo: pair("Buka demo", "Live demo"),
  gallery: pair("Galeri proyek", "Project gallery"),
  unavailable: pair("Detail proyek belum tersedia.", "Project details are not available yet."),
  contact: pair("Rekrut Saya", "Hire Me"),
};

const contactCopy = {
  heading: pair("Kontak", "Contact"),
  title: pair("Mulai dari\nsatu pesan.", "Start with\na message."),
  summary: pair("Punya tawaran kerja atau ide kolaborasi? Ceritakan rencana Anda dan bagaimana saya bisa membantu.",
    "Have a role or project in mind? Tell me what you’re working on and how I can help."),
  write: pair("Tulis pesan", "Message"),
  whatsapp: pair("WhatsApp"),
  email: pair("Email"),
  copied: pair("Tersalin", "Copied"),
  postcard: pair("KARTU POS", "POSTCARD"),
  airmail: pair("VIA UDARA", "AIR MAIL"),
  greeting: pair("Salam hangat,", "Warm regards,"),
  city: pair("YOGYAKARTA"),
  year: pair("2026"),
  formTitle: pair("Tulis pesan", "Write a message"),
  firstName: pair("Nama Depan", "First Name"),
  lastName: pair("Nama Belakang", "Last Name"),
  address: pair("Email"),
  subject: pair("Subjek", "Subject"),
  message: pair("Pesan", "Message"),
  firstHint: pair("contoh: Budi…", "e.g. Alex…"),
  lastHint: pair("contoh: Santoso…", "e.g. Morgan…"),
  emailHint: pair("nama@perusahaan.com…", "name@company.com…"),
  subjectHint: pair("contoh: Konsultasi audit pajak / proyek web…", "e.g. Tax compliance support / web build…"),
  messageHint: pair("Ceritakan kebutuhan, linimasa, atau konteks kolaborasi Anda…", "Share your goals, timeline, or collaboration context…"),
  required: pair("Semua kolom wajib diisi.", "All fields are required."),
  cancel: pair("Batal", "Cancel"),
  submit: pair("Kirim pesan", "Send message"),
  sending: pair("Mengirim…", "Sending…"),
  success: pair("Pesan terkirim. Terima kasih!", "Message sent. Thank you!"),
  failure: pair("Pesan gagal terkirim. Periksa koneksi Anda lalu coba lagi, atau hubungi langsung lewat email/WhatsApp.",
    "Message could not be sent. Check your connection and try again, or reach out directly via email or WhatsApp."),
  again: pair("Kirim lagi", "Send another"),
  done: pair("Selesai", "Done"),
};

export const contactImages = {
  backdrop: "/assets/creative-ledger/hero/backdrop.webp",
  portrait: "/assets/creative-ledger/hero/avatar-cutout.webp",
  stamp: "/assets/creative-ledger/contact/postage-stamp.webp",
  pen: "/assets/creative-ledger/hero/props/fountain-pen.webp",
  signature: "",
};

export type LinkItem = { id: string; label: Bilingual; href: string };
export type Topic = Pick<LinkItem, "id" | "label">;
const link = (href: string, id: string, en = id): LinkItem => ({ id: href, href, label: pair(id, en) });

export const defaultContact = {
  text: contactCopy,
  images: contactImages,
  showForm: true,
  showSignature: true,
  showArt: true,
  links: [] as LinkItem[],
  topics: [
    { id: "tax", label: pair("FAT & Perpajakan", "FAT & Taxation") },
    { id: "web", label: pair("Sistem Web", "Web Engineering") },
    { id: "creative", label: pair("Proyek Kreatif", "Creative Project") },
    { id: "general", label: pair("Diskusi Umum", "General Inquiry") },
  ],
};

export const defaultFooter = {
  text: {
    brand: pair("Portofolionya Izzul", "Izzul's Portfolio"),
    bio: pair(
      "Portofolio ini adalah arsip kurasi karya, keahlian, lisensi sertifikasi, dan perjalanan Muhammad Izzul Islam dalam merancang solusi keuangan yang presisi serta sistem web modern.",
      "This portfolio is a curated archive of Muhammad Izzul Islam's work, certifications, skills, and career journey bridging precise finance with modern web engineering.",
    ),
    creatorBio: pair("Lewat foto, musik, dan ilustrasi, saya bercerita tentang hal-hal kecil yang saya jumpai sehari-hari.",
      "A photograph, a song, a sketch. Different ways to tell the stories I find in everyday life."),
    location: pair("WIB · Yogyakarta, ID"),
    navigation: pair("Navigasi", "Menu"),
    archive: pair("Arsip & Laman", "Explore"),
    network: pair("Jejaring", "Connect"),
    policies: pair("Kebijakan situs", "Site policies"),
    wordmark: pair("IZZUL ISLAM"),
    copyright: pair("© 2026 Muhammad Izzul Islam. All Rights Reserved"),
  },
  images: {
    light: "/assets/creative-ledger/brand/light-mode-logo.svg",
    dark: "/assets/creative-ledger/brand/dark-mode-logo.svg",
    landscape: "/assets/creative-ledger/contact/footer-landscape.webp",
  },
  timeZone: "Asia/Jakarta",
  showClock: true,
  navigation: [
    link("#mode-showcase", "Tentang", "About"), link("#education-showcase", "Pendidikan", "Education"),
    link("#experience-showcase", "Pengalaman", "Experience"), link("#my-projects", "Proyek", "Projects"),
    link("#skills", "Keahlian", "Skills"), link("#certifications", "Sertifikasi", "Certifications"),
  ],
  archive: [
    link("/about-me", "Profil Lengkap", "Full Story"), link("/certifications", "Arsip Sertifikat", "Certificate Archive"),
    link("@resume", "Unduh CV (PDF)", "Resume (PDF)"), link("#contact-form", "Formulir Kontak", "Contact Form"),
  ],
  network: [
    link("@linkedin", "LinkedIn"), link("@github", "GitHub"), link("@instagram", "Instagram"),
    link("@youtube", "YouTube"), link("@email", "Email"), link("@whatsapp", "WhatsApp"),
  ],
  policies: policyPages.map(page => link(page.path, page.label)),
};

export type ProjectsOverview = typeof projectCopy;
export type ContactContent = typeof defaultContact;
export type FooterContent = typeof defaultFooter;
export type Localized<T> = { [K in keyof T]: string };
export function localize<T extends Record<string, Bilingual>>(values: T, lang: keyof Bilingual): Localized<T> {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v[lang].trim()])) as Localized<T>;
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function bilingual(raw: unknown, defaults = pair("")) {
  const { id, en } = object(raw);
  return pair(typeof id === "string" ? id : defaults.id, typeof en === "string" ? en : defaults.en);
}

// Missing keys use the original copy. Empty strings and arrays are deliberate CMS removals.
export function normalizeCopy<T extends Record<string, Bilingual>>(raw: unknown, defaults: T): T {
  const input = object(raw);
  return Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, bilingual(input[k], v)])) as T;
}

export function mediaUrl(raw: unknown) {
  if (typeof raw !== "string") return "";
  const value = raw.trim();
  if (/[\x00-\x1f\\]/.test(value)) return "";
  if (/^\/(?!\/)/.test(value)) return value;
  if (!/^https?:\/\/[^/\s]/i.test(value)) return "";
  try {
    const url = new URL(value);
    return url.username || url.password ? "" : value;
  } catch { return ""; }
}

export const destinations = {
  "@email": "Email", "@whatsapp": "WhatsApp", "@resume": "CV",
  "@linkedin": "LinkedIn", "@github": "GitHub", "@instagram": "Instagram", "@youtube": "YouTube",
};
export const anchors = ["#hero", "#mode-showcase", "#education-showcase", "#experience-showcase", "#work-approach",
  "#my-projects", "#skills", "#certifications", "#contact", "#contact-form", "#footer"];

export function linkTarget(raw: unknown) {
  if (typeof raw !== "string") return "";
  const value = raw.trim();
  if (Object.hasOwn(destinations, value) || anchors.includes(value) ||
      /^mailto:[^\s@?]+@[^\s@?]+\.[^\s@?]+$/i.test(value) || /^tel:\+?\d+$/i.test(value)) return value;
  return mediaUrl(value);
}

export function whatsappNumber(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits.startsWith("0") ? "62" + digits.slice(1) : digits;
}

export function validateContactChannels({ email, whatsapp_number }: Pick<SiteSettings, "email" | "whatsapp_number">) {
  if (email.trim() && !linkTarget("mailto:" + email.trim())) return "Periksa format email kontak.";
  const phone = whatsapp_number.trim();
  if (phone && (!/^\+?[\d ().-]+$/.test(phone) || !/^\d{7,15}$/.test(whatsappNumber(phone)))) {
    return "Periksa nomor WhatsApp. Masukkan 7 sampai 15 digit, termasuk kode negara.";
  }
}

export function resolveLink(target: string, site: SiteSettings) {
  if (target === "#contact-form" && !site.landing_content.contact.showForm) return "";
  if (target === "@email") return site.email.trim() ? linkTarget("mailto:" + site.email.trim()) : "";
  if (target === "@whatsapp") {
    const number = whatsappNumber(site.whatsapp_number);
    return number ? "https://wa.me/" + number : "";
  }
  if (target === "@resume") return mediaUrl(site.resume_url);
  if (target === "@linkedin") return mediaUrl(site.linkedin_url);
  if (target === "@github") return mediaUrl(site.github_url);
  if (target === "@instagram") return mediaUrl(site.instagram_url);
  if (target === "@youtube") return mediaUrl(site.youtube_url);
  return linkTarget(target);
}

function images<T extends Record<string, string>>(raw: unknown, defaults: T): T {
  const input = object(raw);
  return Object.fromEntries(Object.entries(defaults).map(([k, v]) =>
    [k, typeof input[k] === "string" ? mediaUrl(input[k]) : v])) as T;
}

function entries<T extends Topic>(raw: unknown, defaults: T[], create: (item: Topic, href: string) => T): T[] {
  if (!Array.isArray(raw)) return defaults;
  const used = new Set<string>();
  return raw.flatMap((value, index) => {
    const item = object(value);
    if (!item.label) return [];
    let id = typeof item.id === "string" && item.id ? item.id : "row-" + index;
    while (used.has(id)) id += "-";
    used.add(id);
    return [create({ id, label: bilingual(item.label) }, linkTarget(item.href))];
  });
}
function links(raw: unknown, defaults: LinkItem[]) {
  return entries(raw, defaults, (item, href) => ({ ...item, href }));
}

export function validTimeZone(value: string) {
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; }
  catch { return false; }
}

export function normalizeContact(raw: unknown): ContactContent {
  const src = object(raw);
  return {
    text: normalizeCopy(src.text, contactCopy),
    images: images(src.images, contactImages),
    showForm: src.showForm !== false,
    showSignature: src.showSignature !== false,
    showArt: src.showArt !== false,
    links: links(src.links, []),
    topics: entries(src.topics, defaultContact.topics, item => item),
  };
}

export function normalizeFooter(raw: unknown, bio = defaultFooter.text.bio): FooterContent {
  const src = object(raw);
  const d = defaultFooter;
  return {
    text: normalizeCopy(src.text, { ...d.text, bio }),
    images: images(src.images, d.images),
    timeZone: typeof src.timeZone === "string" && validTimeZone(src.timeZone) ? src.timeZone : d.timeZone,
    showClock: src.showClock !== false,
    navigation: links(src.navigation, d.navigation),
    archive: links(src.archive, d.archive),
    network: links(src.network, d.network),
    policies: links(src.policies, d.policies),
  };
}
