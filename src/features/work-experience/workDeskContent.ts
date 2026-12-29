import { mediaUrl } from "../../lib/mediaUrl";
import { isVideoMediaUrl } from "../../lib/mediaTypes";
import { Award, Briefcase, FileBadge, Rocket, School, Trophy } from "lucide-react";
import type { Bilingual } from "@/src/types/siteSettings";
import { validateMediaFieldValue } from "@/src/lib/mediaCarousel";

export const workTextFields = {
  heading: ["Judul meja kerja", "Pengalaman Kerja & Organisasi", "Work & Organization Experience"],
  backToEducation: ["Tooltip kembali ke Pendidikan", "Kembali ke Pendidikan Saya", "Back to My Education"],
  workTooltip: ["Tooltip laptop tertutup", "Lihat pengalaman kerja", "View work experience"],
  laptopOpenTooltip: ["Tooltip laptop terbuka", "Laptop terbuka", "Laptop open"],
  organizationTooltip: ["Tooltip stiker organisasi", "Lihat Pengalaman Organisasi", "View Organization Experience"],
  notesTooltip: ["Tooltip sticky notes", "Catatan & Aktivitas", "Notes & Activities"],
  profileTooltip: ["Tooltip ID Card", "Lihat Status Kerja", "Check Work Status"],
  workTitle: ["Judul modal kerja", "Pengalaman Kerja", "Work Experience"],
  workSubtitle: ["Subjudul modal kerja", "Rekam jejak terbukti dalam kepatuhan pajak dan pelaporan keuangan di berbagai peran.", "Proven track record in tax compliance and financial reporting across various roles."],
  organizationTitle: ["Judul modal organisasi", "Pengalaman Organisasi", "Organization Experience"],
  close: ["Label tutup modal", "Tutup", "Close"],
  searchLabel: ["Label pencarian", "Cari pengalaman", "Search experience"],
  searchHint: ["Petunjuk pencarian", "Cari jabatan, instansi, atau keahlian...", "Search role, company, or skill..."],
  filter: ["Tombol filter", "Filter", "Filters"],
  filterHeading: ["Judul panel filter", "Saring pengalaman", "Filter experience"],
  location: ["Filter lokasi", "Lokasi", "Location"],
  allLocations: ["Filter semua lokasi", "Semua lokasi", "All locations"],
  role: ["Filter jabatan", "Role", "Role"],
  allRoles: ["Filter semua jabatan", "Semua role", "All roles"],
  duration: ["Filter durasi", "Lama bekerja", "Duration"],
  allDurations: ["Filter semua durasi", "Semua durasi", "All durations"],
  short: ["Durasi hingga enam bulan", "≤ 6 bulan", "≤ 6 months"],
  medium: ["Durasi tujuh hingga dua belas bulan", "7–12 bulan", "7–12 months"],
  long: ["Durasi lebih dari setahun", "> 1 tahun", "> 1 year"],
  applyFilters: ["Tombol terapkan filter", "Terapkan filter", "Apply filters"],
  recent: ["Urutan terbaru", "Terbaru", "Recent"],
  oldest: ["Urutan terlama", "Terlama", "Oldest"],
  alphabet: ["Urutan alfabet", "A–Z", "A–Z"],
  emptyTitle: ["Judul saat daftar kosong", "Pengalaman tidak ditemukan", "No experience found"],
  emptyHint: ["Petunjuk saat hasil filter kosong", "Coba ubah kata kunci atau filter.", "Try another search or filter."],
  loadError: ["Pesan gagal memuat riwayat", "Riwayat pengalaman belum bisa dimuat.", "Experience could not be loaded."],
  contributions: ["Judul daftar kontribusi", "Kontribusi utama", "Key contributions"],
  notesTitle: ["Nama atau judul dialog catatan", "Muhammad Izzul Islam", "Muhammad Izzul Islam"],
  notesDescription: ["Deskripsi aksesibel catatan", "Catatan singkat dari Izzul.", "Short notes from Izzul."],
  notesBack: ["Tombol kembali di catatan", "Kembali", "Back"],
  notesNext: ["Tombol lanjut di catatan", "Lanjut", "Next"],
  notesDone: ["Tombol selesai di catatan", "Selesai", "Done"],
  profileTitle: ["Judul aksesibel ID Card", "Kartu Profil", "Profile Card"],
  profileDescription: ["Petunjuk aksesibel ID Card", "Klik di luar kartu untuk menutup.", "Click outside the card to close."],
} as const;

export const workAssetFields = {
  backdropDark: ["Latar kantor gelap", "office-backdrop-expanded.webp"],
  backdropLight: ["Latar kantor terang", "office-backdrop-light-expanded.webp"],
  desk: ["Meja dan partisi", "office-desk.webp"],
  notebook: ["Notebook", "notebook.webp"],
  penHolder: ["Tempat pensil", "pen-holder.webp"],
  mousepad: ["Mouse dan mousepad", "mousepad.webp"],
  laptopClosed: ["Laptop tertutup", "laptop-closed.webp"],
  laptopOpen: ["Laptop terbuka", "laptop-open.webp"],
  stickyNotes: ["Sticky notes", "sticky-notes.webp"],
  lanyard: ["Lanyard di meja", "lanyard-id.webp"],
} as const;

export const noteAccents = {
  amber: "text-amber-600 dark:text-amber-300",
  blue: "text-blue-600 dark:text-blue-300",
  emerald: "text-emerald-700 dark:text-emerald-300",
  rose: "text-rose-600 dark:text-rose-300",
} as const;

export const roadmapIcons = { School, FileBadge, Award, Rocket, Trophy, Briefcase } as const;

export interface WorkNote {
  id: string;
  title: Bilingual;
  text: Bilingual;
  avatar: string;
  accent: keyof typeof noteAccents;
  left: number;
  top: number;
  width: number;
}

export interface WorkSticker {
  id: string;
  name: string;
  image: string;
  left: number;
  top: number;
  width: number;
  rotation: number;
}

export interface WorkMilestone {
  id: string;
  year: string;
  event: Bilingual;
  icon: keyof typeof roadmapIcons;
}

export interface WorkDeskContent {
  labels: Record<keyof typeof workTextFields, Bilingual>;
  assets: Record<keyof typeof workAssetFields, string>;
  notes: WorkNote[];
  stickers: WorkSticker[];
  milestones: WorkMilestone[];
  showCardHolder: boolean;
}

const asset = (file: string) => `/assets/creative-ledger/work/${file}`;
const avatar = (file: string) => asset(`avatars/${encodeURIComponent(file)}`);
const notePosition = { left: 0, top: 0, width: 100 };

export const DEFAULT_WORK_DESK: WorkDeskContent = {
  labels: Object.fromEntries(Object.entries(workTextFields).map(([key, [, id, en]]) => [key, { id, en }])) as WorkDeskContent["labels"],
  assets: Object.fromEntries(Object.entries(workAssetFields).map(([key, [, file]]) => [key, asset(file)])) as WorkDeskContent["assets"],
  showCardHolder: true,
  notes: [
    {
      ...notePosition, id: "cara-kerja", accent: "amber", avatar: avatar("Animated Speaker with Blue Jacket and Book.webp"),
      title: { id: "Cara saya bekerja", en: "How I work" },
      text: { id: "Kalau datanya berantakan, saya mulai dengan merapikannya. Setelah cek silang angkanya, saya cari cara paling sederhana untuk menjelaskan hasilnya.", en: "When the data is messy, I start by tidying it up. After cross-checking the numbers, I look for the simplest way to explain what they show." },
    }, {
      ...notePosition, id: "penasaran", accent: "blue", avatar: avatar("Thoughtful Anime Character with Tablet.webp"),
      title: { id: "Hal yang bikin saya penasaran", en: "What makes me curious" },
      text: { id: "Kalau satu tugas di spreadsheet terus berulang, saya jadi penasaran: bagian mana yang bisa diotomasi supaya sisanya lebih enak dikerjakan?", en: "When a spreadsheet task keeps coming back, I wonder which part I could automate to make the rest easier." },
    }, {
      ...notePosition, id: "fun-fact", accent: "emerald", avatar: avatar("Dynamic Presenter with Heart Pin.webp"),
      title: { id: "Fun fact", en: "Fun fact" },
      text: { id: "Di portofolio ini, laptop dan stiker organisasi bisa dibuka. Sticky notes ini juga punya dialognya sendiri. Selamat datang di meja kerja versi ilustrasi!", en: "On this portfolio, you can open the laptop and the organization stickers. These sticky notes have their own dialogue too. Welcome to the illustrated version of my desk!" },
    }, {
      ...notePosition, id: "sedang-dikerjakan", accent: "rose", avatar: avatar("Focused Coder Typing in Perspective.webp"),
      title: { id: "Sedang saya kerjakan", en: "What I’m working on" },
      text: { id: "Saya sedang mengembangkan portofolio interaktif ini. Tiap benda punya peran sendiri, dan saya lagi merapikan bagaimana semuanya terasa menyatu di satu meja.", en: "I’m building this interactive portfolio. Each object has its own role, and I’m refining how they all fit together on one desk." },
    },
  ],
  stickers: [
    { id: "hmpsaks", name: "HMPS AKS", image: asset("org-hmpsaks-sticker.webp"), left: 21.6, top: 52.5, width: 43.3, rotation: 0 },
    { id: "saf", name: "SAF", image: asset("org-saf-sticker.webp"), left: 8, top: 22.5, width: 36, rotation: -5 },
    { id: "tax-center", name: "Tax Center", image: asset("org-tax-center-sticker.webp"), left: 47.3, top: 54.5, width: 41.3, rotation: 6 },
    { id: "fertilizer", name: "Fertilizer Fest 2023", image: asset("org-fertilizer-sticker.webp"), left: 31.3, top: 11.5, width: 54.7, rotation: 1 },
  ],
  milestones: [
    { id: "kuliah", year: "2021", icon: "School", event: { id: "Lulus MAN 3 Sleman & Masuk Perkuliahan", en: "Graduated from MAN 3 Sleman & Entered University" } },
    { id: "ctt", year: "2023", icon: "FileBadge", event: { id: "Sertifikasi Kompetensi Teknisi Pajak (CTT)", en: "Certified Tax Technician (CTT)" } },
    { id: "relawan", year: "2024", icon: "Award", event: { id: "Relawan Pajak DJP & Magang Profesional", en: "Directorate General of Taxes Volunteer & Internship" } },
    { id: "my-tax", year: "2024", icon: "Rocket", event: { id: 'System Analyst "My Tax"', en: 'System Analyst "My Tax"' } },
    { id: "sarjana", year: "2025", icon: "Trophy", event: { id: "Kelulusan Sarjana Akuntansi Syariah", en: "Bachelor of Sharia Accounting Graduation" } },
    { id: "magang", year: "2025", icon: "Briefcase", event: { id: "Magang di PT Mitra Graha Integrasi", en: "Internship at PT Mitra Graha Integrasi" } },
  ],
};

const blank = { id: "", en: "" };
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const string = (value: unknown, fallback = "") => typeof value === "string" ? value.trim() : fallback;
const bilingual = (value: unknown, fallback = blank): Bilingual => {
  const { id, en } = object(value);
  return { id: string(id, fallback.id), en: string(en, fallback.en) };
};
const number = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function workImageUrl(value: unknown, fallback = "") {
  const candidate = string(value, fallback);
  return validateMediaFieldValue(candidate, mediaUrl);
}

// A single full-length strip is shown along both straps. Desk artwork can still use a carousel.
export function lanyardImageUrl(value: unknown) {
  const url = mediaUrl(value);
  return isVideoMediaUrl(url) ? "" : url;
}

function normalizeList<T>(value: unknown, defaults: T[], map: (entry: Record<string, unknown>, index: number) => T) {
  return Array.isArray(value)
    ? value.filter((entry) => entry && typeof entry === "object" && !Array.isArray(entry)).map((entry, index) => map(object(entry), index))
    : defaults;
}

export function normalizeWorkDeskContent(raw: unknown): WorkDeskContent {
  const src = object(raw);
  const labels = object(src.labels);
  const workSubtitle = labels.workSubtitle ?? labels.ledgerSubtitle;
  const assets = object(src.assets);
  const defaults = DEFAULT_WORK_DESK;
  return {
    labels: {
      ...Object.fromEntries(Object.entries(defaults.labels).map(([key, value]) => [key, bilingual(labels[key], value)])) as WorkDeskContent["labels"],
      workSubtitle: bilingual(workSubtitle, defaults.labels.workSubtitle),
    },
    assets: Object.fromEntries(Object.entries(defaults.assets).map(([key, value]) => [key, workImageUrl(assets[key], value)])) as WorkDeskContent["assets"],
    showCardHolder: src.showCardHolder !== false,
    notes: normalizeList(src.notes, defaults.notes, (entry, index) => ({
      id: string(entry.id) || `note-${index + 1}`, title: bilingual(entry.title), text: bilingual(entry.text),
      avatar: workImageUrl(entry.avatar), accent: Object.hasOwn(noteAccents, string(entry.accent)) ? entry.accent as WorkNote["accent"] : "amber",
      left: number(entry.left, 0, -100, 100), top: number(entry.top, 0, -100, 100), width: number(entry.width, 100, 10, 200),
    })),
    stickers: normalizeList(src.stickers, defaults.stickers, (entry, index) => ({
      id: string(entry.id) || `sticker-${index + 1}`, name: string(entry.name), image: workImageUrl(entry.image),
      left: number(entry.left, 20, -100, 100), top: number(entry.top, 20, -100, 100),
      width: number(entry.width, 40, 10, 200), rotation: number(entry.rotation, 0, -180, 180),
    })),
    milestones: normalizeList(src.milestones, defaults.milestones, (entry, index) => ({
      id: string(entry.id) || `milestone-${index + 1}`, year: string(entry.year), event: bilingual(entry.event),
      icon: Object.hasOwn(roadmapIcons, string(entry.icon)) ? entry.icon as WorkMilestone["icon"] : "Briefcase",
    })),
  };
}
