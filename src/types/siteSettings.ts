import { DEFAULT_WORK_DESK, lanyardImageUrl, normalizeWorkDeskContent, workImageUrl, type WorkDeskContent } from "@/src/features/work-experience/workDeskContent";
import { DEFAULT_WORK_APPROACH, type WorkApproachContent, type WorkApproachModeContent } from "./workApproachContent";

import {
  defaultContact, defaultFooter, projectCopy, normalizeContact, normalizeCopy, normalizeFooter, mediaFieldUrl,
  type ContactContent, type FooterContent, type ProjectsOverview,
} from "./portfolioContent";

export type Bilingual = { id: string; en: string };

/** Editable content for the landing page Hero (Section 1). */
export interface HeroContent {
  /** Greeting sentence revealed word-by-word, e.g. "Hai, Saya Muhammad Izzul Islam" */
  intro: Bilingual;
  /** Alternating kicker shown after the greeting shrinks */
  presents: Bilingual;
  /** Giant title revealed letter-by-letter */
  title: Bilingual;
  mode_fat_label: Bilingual;
  mode_seni_label: Bilingual;
  scroll_hint: Bilingual;
  /** Full-bleed backdrop image (path or URL) */
  backdrop_url: string;
}

/** Editable content for Section 2 (video showcase / Tentang Saya). */
export interface ShowcaseContent {
  label: Bilingual;
  /** Quote, one line per row (newline separated). Each line animates in separately. */
  quote: Bilingual;
  cta_label: Bilingual;
  cta_href: string;
  /** Background video (path or URL, .webm / .mp4) */
  video_url: string;
  /** Tooltip label for the CV button */
  cv_label: Bilingual;
}

export interface SkillsOverviewContent {
  empty: Bilingual;
  illustrations: Record<"hard" | "soft" | "tools", string>;
  heading: Bilingual;
  description: Bilingual;
  groups: {
    hard: { title: Bilingual; label: Bilingual; example: Bilingual };
    soft: { title: Bilingual; label: Bilingual; example: Bilingual };
    tools: { title: Bilingual; label: Bilingual; example: Bilingual };
  };
}

export interface EducationDeskEntry {
  id: string;
  image: string;
  bookStyle?: "book" | "diploma";
  logo?: string;
  level: Bilingual;
  institution: string;
  institutionEn?: string;
  location: string;
  locationEn?: string;
  period: string;
  drawerSub: Bilingual;
  major?: Bilingual;
  focus: Bilingual;
  badge?: string;
  details: { id: string[]; en: string[] };
  courses: { id: string[]; en: string[] };
}

export interface NonFormalCertPos {
  left: string;
  top: string;
  width: string;
  zIndex: number;
}

export interface NonFormalCertEntry {
  id: string;
  category: Bilingual;
  title: Bilingual;
  issuer: string;
  field: Bilingual;
  date: string;
  location: string;
  credentialNo: string;
  details: { id: string[]; en: string[] };
  competencies: { id: string[]; en: string[] };
  shelfImage: string;
  fullImage: string;
  stackedPos: NonFormalCertPos;
  spreadPos: NonFormalCertPos;
}

export interface CertificationOverview {
  empty: Bilingual;
  heading: Bilingual;
  summary: Bilingual;
  cta: Bilingual;
  archiveHeading: Bilingual;
  openCertificate: Bilingual;
  openCredential: Bilingual;
  /** The first item faces the visitor, followed by the left and right sheets. */
  featuredIds: string[] | null;
  /** null follows the collection, an empty selection intentionally hides the trail. */
  trailIds: string[] | null;
}

export interface LandingContent {
  projects_overview: ProjectsOverview;
  contact: ContactContent;
  footer: FooterContent;
  hero: HeroContent;
  showcase: ShowcaseContent;
  skills_overview: SkillsOverviewContent;
  certifications_overview: CertificationOverview;
  work_desk: WorkDeskContent;
  work_approach: WorkApproachContent;
  work_id_card_image_url?: string;
  work_id_card_holder_url?: string;
  work_id_card_lanyard_url?: string;
  education_desk?: EducationDeskEntry[];
  non_formal_certs?: NonFormalCertEntry[];
  non_formal_prompt_template?: string;
}

export const DEFAULT_NON_FORMAL_PROMPT_TEMPLATE = `Use the attached trapezoid/perspective reference shape as an EXACT geometric mask and 1-point desk shelf template. Warp and fit the entire attached [NAMA DOKUMEN / SERTIFIKAT] cleanly inside that exact 4-corner silhouette—keeping its exact aspect ratio, high-angle ~60° desk perspective, subtle bottom paper thickness, and crisp dark cel-shaded outer outline (#111827). Maintain warm natural paper tones, sharp readable typography, and consistent 2D stylized game/ledger illustration mood matching the study desk scene. Output ONLY this single asset isolated on a pure solid #00FF00 green screen outside the dark outline, with no wooden desk and no cast shadow.`;

export const DEFAULT_NON_FORMAL_CERTS: NonFormalCertEntry[] = [
  {
    id: "bnsp-teknisi-akuntansi",
    category: {
      id: "Sertifikasi Kompetensi Nasional",
      en: "National Competency Certification",
    },
    title: {
      id: "Sertifikat Kompetensi Teknisi Akuntansi",
      en: "Certificate of Competence — Accounting Technician",
    },
    issuer: "Badan Nasional Sertifikasi Profesi (BNSP)",
    field: {
      id: "Menyusun Laporan Keuangan Entitas Tunggal",
      en: "Preparing Single Entity Financial Statements",
    },
    date: "Jul 2026",
    location: "Surakarta, Jawa Tengah",
    credentialNo: "0000.N69.0.3.1950.00110.2.0725",
    details: {
      id: [
        "Lulus uji kompetensi resmi LSP BPVP Surakarta atas nama BNSP pada skema Teknisi Akuntansi Pratama.",
        "Memvalidasi penguasaan siklus akuntansi penuh mulai dari pencatatan jurnal, buku besar, hingga penyusunan laporan keuangan entitas tunggal.",
        "Menguasai penerapan standar akuntansi keuangan serta pengendalian dokumen transaksi secara akurat dan terstruktur.",
      ],
      en: [
        "Passed the official BNSP competency assessment via LSP BPVP Surakarta under the Junior Accounting Technician scheme.",
        "Validated mastery of the full accounting cycle from journal entries and general ledger to single-entity financial statements.",
        "Demonstrated accurate financial reporting and structured transaction documentation in compliance with accounting standards.",
      ],
    },
    competencies: {
      id: [
        "Siklus Akuntansi",
        "Jurnal & Buku Besar",
        "Laporan Keuangan Entitas Tunggal",
        "Rekonsiliasi Bank",
        "Kas Kecil & Kas Bank",
        "Standar Akuntansi",
      ],
      en: [
        "Accounting Cycle",
        "Journal & General Ledger",
        "Single Entity Financial Statements",
        "Bank Reconciliation",
        "Petty Cash & Cash Flow",
        "Accounting Standards",
      ],
    },
    shelfImage: "/assets/creative-ledger/certificates/cert-bnsp.webp",
    fullImage: "/assets/creative-ledger/certificates/cert-bnsp-full.webp",
    stackedPos: { left: "22.39%", top: "5.25%", width: "11.3%", zIndex: 27 },
    spreadPos: { left: "41.5%", top: "8.42%", width: "10%", zIndex: 27 },
  },
  {
    id: "psc-brevet-ab",
    category: {
      id: "Pelatihan Perpajakan Terapan",
      en: "Applied Taxation Training",
    },
    title: {
      id: "Pelatihan Perpajakan Brevet A & B Terapan",
      en: "Applied Tax Training Brevet A & B",
    },
    issuer: "Piranha Smart Center",
    field: {
      id: "Perpajakan Orang Pribadi & Badan",
      en: "Individual & Corporate Taxation",
    },
    date: "Sep 2023",
    location: "Yogyakarta, Indonesia",
    credentialNo: "001/PSC/EBVT-UINSUKA-II/IX/2023",
    details: {
      id: [
        "Menyelesaikan pelatihan intensif perpajakan terapan Brevet A & B berbasis aplikasi dan web.",
        "Menguasai perhitungan, pemotongan, penyetoran, dan pelaporan PPh Pasal 21, PPh Badan, PPh Pemotongan/Pemungutan, serta PPN.",
        "Terampil mengoperasikan sistem administrasi perpajakan elektronik (e-Faktur, e-Bupot, dan pelaporan SPT Masa/Tahunan).",
      ],
      en: [
        "Completed intensive application- and web-based Brevet A & B applied taxation training.",
        "Mastered calculation, withholding, payment, and filing for Income Tax (Art. 21, Corporate, Withholding) and VAT.",
        "Proficient in electronic tax administration systems including e-Faktur, e-Bupot, and periodic/annual tax return filing.",
      ],
    },
    competencies: {
      id: [
        "KUP",
        "PPh Pasal 21",
        "PPh Badan",
        "PPN & PPnBM",
        "PPh Pot-Put",
        "e-Faktur & e-Bupot",
        "Pelaporan SPT",
      ],
      en: [
        "Tax General Provisions",
        "Income Tax Art. 21",
        "Corporate Income Tax",
        "VAT & Luxury Tax",
        "Withholding Tax",
        "e-Faktur & e-Bupot",
        "Tax Return Filing",
      ],
    },
    shelfImage: "/assets/creative-ledger/certificates/cert-psc.webp",
    fullImage: "/assets/creative-ledger/certificates/cert-psc-full.webp",
    stackedPos: { left: "21.45%", top: "10.17%", width: "13.73%", zIndex: 28 },
    spreadPos: { left: "55.2%", top: "10.17%", width: "13.72%", zIndex: 28 },
  },
  {
    id: "google-ai-coursera",
    category: {
      id: "Sertifikat Profesional",
      en: "Professional Certificate",
    },
    title: {
      id: "Google AI Professional Certificate",
      en: "Google AI Professional Certificate",
    },
    issuer: "Google & Coursera",
    field: {
      id: "Applied AI & Workflow Automation",
      en: "Applied AI & Workflow Automation",
    },
    date: "Sep 2026",
    location: "Coursera • Online",
    credentialNo: "UV4GDQA89R3L",
    details: {
      id: [
        "Menyelesaikan 8 modul sertifikasi profesional dari Google untuk penerapan AI generatif di lingkungan kerja.",
        "Menguasai prompt engineering, riset & sintesis informasi, analisis data, serta otomasi pembuatan konten dan dokumen.",
        "Membangun 20+ artefak solusi berbasis AI termasuk perancangan dan deployment aplikasi kustom.",
      ],
      en: [
        "Completed 8 professional modules from Google on applying generative AI across workplace workflows.",
        "Mastered prompt engineering, research synthesis, data analysis, and automated content/document creation.",
        "Built 20+ AI-powered artifacts including custom AI application design and deployment.",
      ],
    },
    competencies: {
      id: [
        "AI Fundamentals",
        "Prompt Engineering",
        "AI for Research",
        "AI Data Analysis",
        "App Building",
        "App Deployment",
      ],
      en: [
        "AI Fundamentals",
        "Prompt Engineering",
        "AI for Research",
        "AI Data Analysis",
        "App Building",
        "App Deployment",
      ],
    },
    shelfImage: "/assets/creative-ledger/certificates/cert-google-ai.webp",
    fullImage: "/assets/creative-ledger/certificates/cert-google-ai-full.webp",
    stackedPos: { left: "21.98%", top: "12.69%", width: "12.78%", zIndex: 29 },
    spreadPos: { left: "71.2%", top: "10.70%", width: "13.99%", zIndex: 29 },
  },
];

export interface AboutChapterItem {
  id: string;
  title: Bilingual;
  story: Bilingual;
  year_range: string;
}

export interface AboutMetricItem {
  id: string;
  value: string;
  label: Bilingual;
}

export interface AboutPageContent {
  chapters: AboutChapterItem[];
  profile_kicker: Bilingual;
  profile_heading: Bilingual;
  bio: Bilingual;
  metrics: AboutMetricItem[];
  tags: string[];
}

export interface SiteSettings {
  id?: string;
  full_name: string;
  title_en: string;
  title_id: string;
  greeting_en: string;
  greeting_id: string;
  bio_en: string;
  bio_id: string;
  availability_status: "available" | "busy" | "open_to_collaborations";
  availability_badge_text: string;
  email: string;
  whatsapp_number: string;
  linkedin_url: string;
  github_url: string;
  instagram_url: string;
  youtube_url: string;
  resume_url: string;
  landing_content: LandingContent;
  about_page_content: AboutPageContent;
  updated_at?: string;
}

export const DEFAULT_LANDING_CONTENT: LandingContent = {
  projects_overview: projectCopy,
  contact: defaultContact,
  footer: defaultFooter,
  work_desk: DEFAULT_WORK_DESK,
  work_approach: DEFAULT_WORK_APPROACH,
  hero: {
    intro: {
      id: "Hai, Saya Muhammad Izzul Islam",
      en: "Hi, I'm Muhammad Izzul Islam",
    },
    presents: {
      id: "dengan bangga mempersembahkan",
      en: "proudly presents",
    },
    title: { id: "PORTOFOLIO", en: "PORTFOLIO" },
    mode_fat_label: { id: "Mode FAT", en: "Mode FAT" },
    mode_seni_label: { id: "Mode Seni", en: "Art Mode" },
    scroll_hint: {
      id: "Scroll untuk melanjutkan",
      en: "Scroll to continue",
    },
    backdrop_url: "/assets/creative-ledger/hero/backdrop.webp",
  },
  showcase: {
    label: { id: "TENTANG SAYA", en: "ABOUT ME" },
    quote: {
      id: "Menjembatani ketepatan finansial dengan\nteknologi web modern, membangun pengalaman\ndigital yang cepat, patuh aturan, dan intuitif.",
      en: "Bridging financial precision with modern\nweb technologies, building fast, compliant,\nand intuitive digital experiences.",
    },
    cta_label: { id: "Lihat Selengkapnya", en: "See More" },
    cta_href: "/about-me",
    video_url: "/assets/creative-ledger/hero/mode-fat.webm",
    cv_label: { id: "Lihat CV (PDF)", en: "View Resume (PDF)" },
  },
  certifications_overview: {
    empty: { id: "Belum ada sertifikat yang dipublikasikan.", en: "No certificates published yet." },
    heading: { id: "Lisensi & Sertifikasi", en: "Licenses & Certifications" },
    summary: { id: "{count} sertifikat dalam {categories} kategori", en: "{count} certificates in {categories} categories" },
    cta: { id: "Jelajahi arsip sertifikat", en: "Browse my certificates" },
    archiveHeading: { id: "Arsip sertifikat", en: "Certificate archive" },
    openCertificate: { id: "Lihat sertifikat", en: "View certificate" },
    openCredential: { id: "Lihat kredensial", en: "View credential" },
    featuredIds: null,
    trailIds: null,
  },
  skills_overview: {
    illustrations: {
      hard: "/assets/creative-ledger/hero/props/ledger-calc.webp",
      soft: "/assets/creative-ledger/work/avatars/Business Mentorship Handshake.webp",
      tools: "/assets/creative-ledger/work/laptop-open.webp",
    },
    empty: { id: "Belum ada keahlian untuk ditampilkan.", en: "No skills to display yet." },
    heading: { id: "Keahlian Saya", en: "My Skills" },
    description: {
      id: "Keterampilan dan perangkat yang saya gunakan dalam akuntansi dan perpajakan.",
      en: "The skills and tools I use in accounting and tax work.",
    },
    groups: {
      hard: {
        title: { id: "Keahlian Teknis", en: "Technical Skills" },
        label: { id: "Penerapan teknis", en: "Technical application" },
        example: {
          id: "Saya mengolah transaksi dan laporan keuangan untuk memastikan perhitungan pajak serta pelaporan SPT tersusun akurat.",
          en: "I process transactions and financial statements to verify tax calculations and prepare accurate tax returns.",
        },
      },
      soft: {
        title: { id: "Keahlian Non-Teknis", en: "Soft Skills" },
        label: { id: "Penerapan bersama orang lain", en: "People and process" },
        example: {
          id: "Saya menjelaskan proses e-Filing kepada wajib pajak, berkomunikasi dengan jelas, dan memeriksa detail sebelum pengiriman.",
          en: "I explain the e-Filing process to taxpayers, communicate clearly, and review details before submission.",
        },
      },
      tools: {
        title: { id: "Perangkat Kerja", en: "Work Tools" },
        label: { id: "Alur kerja digital", en: "Digital workflow" },
        example: {
          id: "Saya menggunakan spreadsheet, perangkat statistik, dan aplikasi akuntansi untuk mengolah, memeriksa, serta menyajikan data.",
          en: "I use spreadsheets, statistical software, and accounting tools to process, check, and present data.",
        },
      },
    },
  },
};

export const DEFAULT_EDUCATION_DESK: EducationDeskEntry[] = [
  {
    id: "min-1-ende",
    image: "/assets/creative-ledger/education/min1-rapor.webp?v=2",
    bookStyle: "book",
    level: { id: "Pendidikan Dasar", en: "Elementary School" },
    institution: "MIN 1 Ende",
    location: "Ende, Nusa Tenggara Timur",
    period: "2009 – 2015",
    drawerSub: {
      id: "Ende, Nusa Tenggara Timur",
      en: "Ende, East Nusa Tenggara",
    },
    focus: {
      id: "Madrasah Ibtidaiyah Negeri 1 Ende",
      en: "State Islamic Elementary School 1 Ende",
    },
    details: {
      id: [
        "Membangun fondasi kuat dalam literasi, numerasi dasar, serta kedisiplinan belajar sejak dini.",
        "Aktif mengikuti kegiatan belajar kelompok, lomba akademik tingkat madrasah, dan kegiatan keagamaan.",
        "Menumbuhkan ketertarikan awal terhadap berhitung dan keteraturan pencatatan.",
      ],
      en: [
        "Built a strong foundation in literacy, basic numeracy, and early study discipline.",
        "Actively participated in study groups, school-level academic competitions, and religious activities.",
        "Developed an early interest in arithmetic and structured record-keeping.",
      ],
    },
    courses: {
      id: [
        "Matematika Dasar",
        "Bahasa Indonesia",
        "Ilmu Pengetahuan Alam",
        "Ilmu Pengetahuan Sosial",
        "Pendidikan Agama Islam",
        "Bahasa Arab",
      ],
      en: [
        "Basic Mathematics",
        "Indonesian Language",
        "Natural Sciences",
        "Social Studies",
        "Islamic Religious Education",
        "Arabic Language",
      ],
    },
  },
  {
    id: "mtsn-1-ende",
    image: "/assets/creative-ledger/education/mtsn1-rapor.webp?v=2",
    bookStyle: "book",
    level: { id: "Menengah Pertama", en: "Junior High School" },
    institution: "MTsN 1 Ende",
    location: "Ende, Nusa Tenggara Timur",
    period: "2015 – 2018",
    drawerSub: {
      id: "Ende, Nusa Tenggara Timur",
      en: "Ende, East Nusa Tenggara",
    },
    focus: {
      id: "Madrasah Tsanawiyah Negeri 1 Ende",
      en: "State Islamic Junior High School 1 Ende",
    },
    details: {
      id: [
        "Mengasah kemampuan berpikir logis dan analitis melalui mata pelajaran eksakta dan IPS terpadu.",
        "Berpartisipasi aktif dalam kegiatan ekstrakurikuler serta kepanitiaan siswa di lingkungan madrasah.",
        "Menjaga konsistensi prestasi akademik sebagai persiapan melanjutkan pendidikan ke Yogyakarta.",
      ],
      en: [
        "Sharpened logical and analytical thinking through exact sciences and integrated social studies.",
        "Actively participated in extracurriculars and student committees within the school.",
        "Maintained consistent academic performance in preparation for senior high school in Yogyakarta.",
      ],
    },
    courses: {
      id: [
        "Matematika",
        "IPA Terpadu",
        "IPS Terpadu",
        "Bahasa Inggris",
        "Bahasa Indonesia",
        "Teknologi Informasi & Komunikasi",
      ],
      en: [
        "Mathematics",
        "Integrated Science",
        "Integrated Social Studies",
        "English",
        "Indonesian Language",
        "Information & Communication Technology",
      ],
    },
  },
  {
    id: "man-3-sleman",
    image: "/assets/creative-ledger/education/man3-rapor.webp?v=2",
    bookStyle: "book",
    logo: "/assets/logos/man3-logo.webp",
    level: { id: "Menengah Atas (MIPA)", en: "Senior High School (Science)" },
    institution: "MAN 3 Sleman",
    location: "Sleman, DI Yogyakarta",
    period: "Jul 2018 – Mei 2021",
    badge: "85.43 / 100",
    drawerSub: {
      id: "Matematika dan Ilmu Pengetahuan Alam",
      en: "Mathematics and Natural Sciences",
    },
    major: {
      id: "Matematika dan Ilmu Pengetahuan Alam",
      en: "Mathematics and Natural Sciences",
    },
    focus: {
      id: "Madrasah Aliyah Negeri 3 Sleman (Mayoga), Jurusan MIPA",
      en: "State Islamic Senior High School 3 Sleman, Natural Sciences (MIPA)",
    },
    details: {
      id: [
        "Mengembangkan kemampuan analitis dan numerik yang kuat melalui pemecahan masalah kompleks dan mata pelajaran kuantitatif.",
        "Aktif dalam organisasi sekolah dengan menjaga keseimbangan antara peran kepemimpinan dan catatan akademik yang solid.",
        "Menjalani studi di jurusan Ilmu Pengetahuan Alam (MIPA) dengan dedikasi untuk membangun dasar pemikiran yang logis dan disiplin.",
      ],
      en: [
        "Developed strong analytical and numerical skills through problem-solving and quantitative subjects.",
        "Active in student organizations, maintaining a balance between leadership roles and a strong academic record.",
        "Pursued the Natural Sciences (MIPA) curriculum with dedication to building a solid logical and disciplined foundation.",
      ],
    },
    courses: {
      id: [
        "Matematika",
        "Ekonomi",
        "Informatika",
        "Fisika",
        "Kimia",
        "Biologi",
        "Bahasa dan Sastra Inggris",
        "Bahasa Indonesia",
        "Pendidikan Agama Islam",
      ],
      en: [
        "Mathematics",
        "Economics",
        "Informatics",
        "Physics",
        "Chemistry",
        "Biology",
        "English Language and Literature",
        "Indonesian Language",
        "Islamic Religious Education",
      ],
    },
  },
  {
    id: "uin-sunan-kalijaga",
    image: "/assets/creative-ledger/education/uin-ijazah.webp?v=2",
    bookStyle: "diploma",
    logo: "/assets/logos/uin-logo.webp",
    level: { id: "Sarjana (S1)", en: "Bachelor's Degree" },
    institution: "UIN Sunan Kalijaga Yogyakarta",
    location: "Sleman, DI Yogyakarta",
    period: "Agu 2021 – Jun 2025",
    badge: "3.74 / 4.00",
    drawerSub: {
      id: "Sarjana Akuntansi Syariah",
      en: "Bachelor of Islamic Accounting",
    },
    major: {
      id: "Sarjana Akuntansi Syariah",
      en: "Bachelor of Islamic Accounting",
    },
    focus: {
      id: "Sarjana Akuntansi Syariah (Lulusan Terbaik & Tercepat)",
      en: "Bachelor of Islamic Accounting (Highest & Most Accelerated Graduate)",
    },
    details: {
      id: [
        "Meraih predikat 'Lulusan Tercepat & Terbaik' Program Studi Akuntansi Syariah dengan IPK 3,74/4,00.",
        "Menyelesaikan riset skripsi mendalam mengenai pengaruh pengungkapan ESG, karakteristik dewan, dan struktur kepemilikan terhadap kinerja perusahaan.",
        "Menguasai implementasi sistem akuntansi terkomputerisasi untuk menjamin pelaporan keuangan yang akurat dan efisien.",
      ],
      en: [
        "Graduated with honors as the Highest & Most Accelerated Graduate of the Sharia Accounting Department (GPA 3.74/4.00).",
        "Authored an undergraduate thesis analyzing the correlation between ESG disclosures, board characteristics, and firm performance.",
        "Mastered computerized accounting systems and financial reporting standards to ensure high-accuracy data management.",
      ],
    },
    courses: {
      id: [
        "Akuntansi Perpajakan",
        "Perpajakan",
        "Akuntansi Keuangan",
        "Akuntansi Biaya",
        "Akuntansi Sektor Publik",
        "Pengauditan",
        "Analisis Laporan Keuangan",
        "Sistem Informasi Akuntansi",
        "Analisis & Perancangan Sistem Informasi",
        "Manajemen Keuangan Syariah",
        "Tata Kelola Perusahaan",
        "Manajemen Risiko",
      ],
      en: [
        "Tax Accounting",
        "Taxation",
        "Financial Accounting",
        "Cost Accounting",
        "Public Sector Accounting",
        "Auditing",
        "Financial Statement Analysis",
        "Accounting Information Systems",
        "Information Systems Analysis & Design",
        "Islamic Financial Management",
        "Corporate Governance",
        "Risk Management",
      ],
    },
  },
];

export const DEFAULT_ABOUT_PAGE_CONTENT: AboutPageContent = {
  chapters: [
    {
      id: "childhood",
      title: { id: "Masa Kecil", en: "Childhood" },
      story: {
        id: "Langkah kecil penuh rasa ingin tahu.",
        en: "Small steps filled with endless curiosity.",
      },
      year_range: "2002 – 2014",
    },
    {
      id: "family",
      title: { id: "Keluarga", en: "Family" },
      story: {
        id: "Saya anak kedua dari tiga bersaudara.",
        en: "I am the second of three siblings.",
      },
      year_range: "ROOTS",
    },
    {
      id: "university",
      title: { id: "Masa Kuliah", en: "University" },
      story: {
        id: "Menemukan presisi di Akuntansi Syariah & FAT.",
        en: "Finding precision in Sharia Accounting & FAT.",
      },
      year_range: "2020 – 2024",
    },
    {
      id: "creative",
      title: { id: "Karya & Hobi", en: "Creative Craft" },
      story: {
        id: "Menangkap cerita lewat lensa, gitar, dan sketsa.",
        en: "Capturing stories through lens, guitar, and sketch.",
      },
      year_range: "EXPLORATION",
    },
    {
      id: "present",
      title: { id: "Hari Ini", en: "Present Day" },
      story: {
        id: "Menyatukan ketelitian angka dan estetika visual.",
        en: "Uniting financial rigor with visual storytelling.",
      },
      year_range: "2025 – NOW",
    },
  ],
  profile_kicker: { id: "PROFIL RINGKAS", en: "PROFILE SUMMARY" },
  profile_heading: { id: "Tentang Saya", en: "About Me" },
  bio: {
    id: "Lulusan Akuntansi dengan fokus kuat pada perpajakan dan bersertifikat Teknisi Pajak (CTT). Berpengalaman menangani kepatuhan pajak, termasuk memproses lebih dari 200 faktur pajak dan mendampingi 40+ wajib pajak dalam pelaporan SPT Tahunan. Teliti, analitis, dan berorientasi pada akurasi pelaporan keuangan guna mendukung operasional bisnis. Mencari peluang untuk berkontribusi sebagai Staf Pajak atau Akuntansi di organisasi yang dinamis.",
    en: "Accounting graduate with a strong focus on taxation and certified as a Tax Technician (CTT). Experienced in handling tax compliance, including processing 200+ tax invoices and assisting 40+ individual taxpayers in annual tax return. Detail-oriented and analytical, with proven ability to ensure accuracy in tax reporting and support financial operations. Seeking to leverage my skills as a Tax or Accounting Staff in a dynamic organization.",
  },
  metrics: [
    {
      id: "gpa",
      value: "3.74",
      label: { id: "IPK dari 4.00", en: "GPA out of 4.00" },
    },
    {
      id: "certs",
      value: "15+",
      label: { id: "Sertifikat", en: "Certifications" },
    },
    {
      id: "invoices",
      value: "200+",
      label: { id: "Retur Faktur Pajak", en: "Tax Invoice Returns" },
    },
    {
      id: "taxpayers",
      value: "40+",
      label: { id: "Wajib Pajak Dibantu", en: "Taxpayers Assisted" },
    },
    {
      id: "wht",
      value: "3.000+",
      label: { id: "Verifikasi WHT", en: "WHT Verifications" },
    },
    {
      id: "vibe",
      value: "9",
      label: { id: "Proyek Vibe Coding", en: "Vibe Coding Projects" },
    },
  ],
  tags: ["Akuntansi Syariah", "CTT", "Finance, Accounting & Tax"],
};

const LEGACY_BIO_ID =
  "Menjembatani ketepatan finansial dengan teknologi web modern, membangun pengalaman digital yang cepat, patuh aturan, dan intuitif.";
const LEGACY_BIO_EN =
  "Bridging financial precision with modern web technologies, building performant, compliant, and intuitive digital experiences.";
const SEO_TAGLINE_BIOS_ID = new Set([
  "Muhammad Izzul Islam, Tax (CTT) & Web Developer — Sarjana Akuntansi Syariah UIN Sunan Kalijaga Yogyakarta & Teknisi Pajak Bersertifikat.",
  "Muhammad Izzul Islam, FAT & AI Enthusiast — Sarjana Akuntansi Syariah UIN Sunan Kalijaga Yogyakarta & Teknisi Pajak Bersertifikat (CTT).",
]);
const SEO_TAGLINE_BIOS_EN = new Set([
  "Muhammad Izzul Islam, Tax (CTT) & Web Developer — Sharia Accounting graduate (UIN Sunan Kalijaga) & Certified Tax Technician (CTT).",
  "Muhammad Izzul Islam, FAT & AI Enthusiast — Sharia Accounting graduate (UIN Sunan Kalijaga) & Certified Tax Technician (CTT).",
]);

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  full_name: "Muhammad Izzul Islam",
  title_en: "Tax & Financial Analyst | Web Developer",
  title_id: "Analis Perpajakan & Keuangan | Pengembang Web",
  greeting_en: "Hello, I am",
  greeting_id: "Halo, saya",
  bio_en: "Muhammad Izzul Islam, FAT & AI Enthusiast — Sharia Accounting graduate (UIN Sunan Kalijaga) & Certified Tax Technician (CTT).",
  bio_id: "Muhammad Izzul Islam, FAT & AI Enthusiast — Sarjana Akuntansi Syariah UIN Sunan Kalijaga Yogyakarta & Teknisi Pajak Bersertifikat (CTT).",
  availability_status: "available",
  availability_badge_text: "Available for Opportunities",
  email: "mizzulislam.id@gmail.com",
  whatsapp_number: "+62 878-0256-8095",
  linkedin_url: "https://linkedin.com/in/mizzulislam",
  github_url: "https://github.com/mizzulislam",
  instagram_url: "https://www.instagram.com/m.izulislm/",
  youtube_url: "https://www.youtube.com/@izzulzul8749",
  resume_url: "/CV-Muhammad-Izzul-Islam.pdf",
  landing_content: DEFAULT_LANDING_CONTENT,
  about_page_content: DEFAULT_ABOUT_PAGE_CONTENT,
};

const pickBilingual = (value: unknown, fallback: Bilingual): Bilingual => {
  const v = (value ?? {}) as Partial<Bilingual>;
  return {
    id: typeof v.id === "string" ? v.id : fallback.id,
    en: typeof v.en === "string" ? v.en : fallback.en,
  };
};

const pickString = (value: unknown, fallback: string): string =>
  typeof value === "string" ? value : fallback;

function normalizeWorkApproach(raw: unknown): WorkApproachContent {
  const value = (raw ?? {}) as Partial<Record<keyof WorkApproachContent, unknown>>;
  const defaults = DEFAULT_WORK_APPROACH;
  const normalizeMode = (mode: unknown, fallback: WorkApproachModeContent): WorkApproachModeContent => {
    const fields = (mode ?? {}) as Partial<Record<keyof WorkApproachModeContent, unknown>>;
    const empty = { id: "", en: "" };
    const steps = Array.isArray(fields.steps)
      ? fields.steps.flatMap((step, index) => {
        if (!step || typeof step !== "object" || Array.isArray(step)) return [];
        const id = typeof step.id === "string" ? step.id.trim() : "";
        return [{
          id: id || `step-${index + 1}`,
          title: pickBilingual(step.title, empty),
          description: pickBilingual(step.description, empty),
        }];
      })
      : fallback.steps;
    return {
      title: pickBilingual(fields.title, fallback.title),
      description: pickBilingual(fields.description, fallback.description),
      photoUrl: workImageUrl(pickString(fields.photoUrl, fallback.photoUrl).trim()),
      photoAlt: pickBilingual(fields.photoAlt, fallback.photoAlt),
      steps,
    };
  };
  return {
    label: pickBilingual(value.label, defaults.label),
    projects: pickBilingual(value.projects, defaults.projects),
    analyst: normalizeMode(value.analyst, defaults.analyst),
    creator: normalizeMode(value.creator, defaults.creator),
  };
}

/** Deep-merges a (possibly partial / legacy) landing_content payload with defaults. */
export function normalizeLandingContent(raw: unknown, bio: Bilingual = defaultFooter.text.bio): LandingContent {
  const d = DEFAULT_LANDING_CONTENT;
  const src = (raw ?? {}) as {
    projects_overview?: unknown;
    contact?: unknown;
    footer?: unknown;
    hero?: any;
    showcase?: any;
    skills_overview?: any;
    certifications_overview?: Partial<LandingContent["certifications_overview"]>;
    work_desk?: unknown;
    work_approach?: unknown;
    work_id_card_image_url?: unknown;
    work_id_card_holder_url?: unknown;
    work_id_card_lanyard_url?: unknown;
    education_desk?: unknown;
    non_formal_certs?: unknown;
    non_formal_prompt_template?: unknown;
  };
  const h = src.hero ?? {};
  const s = src.showcase ?? {};
  const sk = src.skills_overview ?? {};
  const rawDesk = Array.isArray(src.education_desk)
    ? src.education_desk
    : DEFAULT_EDUCATION_DESK;
  const education_desk: EducationDeskEntry[] =
    rawDesk.map((item: any, idx: number) => ({
          id: pickString(item?.id, `edu-desk-${idx + 1}`),
          image: pickString(
            item?.image,
            "/assets/creative-ledger/education/min1-rapor.webp?v=2",
          ),
          bookStyle: item?.bookStyle === "diploma" ? "diploma" : "book",
          logo: typeof item?.logo === "string" && item.logo ? item.logo : undefined,
          level: pickBilingual(item?.level, {
            id: "Pendidikan",
            en: "Education",
          }),
          institution: pickString(item?.institution, "Instansi"),
          institutionEn: pickString(item?.institutionEn, ""),
          location: pickString(item?.location, ""),
          locationEn: pickString(item?.locationEn, ""),
          period: pickString(item?.period, ""),
          drawerSub: pickBilingual(item?.drawerSub, {
            id: pickString(item?.location, ""),
            en: pickString(item?.location, ""),
          }),
          major:
            item?.major &&
            (typeof item.major.id === "string" ||
              typeof item.major.en === "string") &&
            (item.major.id?.trim() || item.major.en?.trim())
              ? {
                  id: pickString(item.major.id, item.major.en ?? ""),
                  en: pickString(item.major.en, item.major.id ?? ""),
                }
              : undefined,
          focus: pickBilingual(item?.focus, {
            id: pickString(item?.institution, ""),
            en: pickString(item?.institution, ""),
          }),
          badge:
            typeof item?.badge === "string" && item.badge.trim()
              ? item.badge.trim()
              : undefined,
          details: {
            id: Array.isArray(item?.details?.id)
              ? item.details.id.filter((x: unknown) => typeof x === "string")
              : [],
            en: Array.isArray(item?.details?.en)
              ? item.details.en.filter((x: unknown) => typeof x === "string")
              : [],
          },
          courses: {
            id: Array.isArray(item?.courses?.id)
              ? item.courses.id.filter((x: unknown) => typeof x === "string")
              : [],
            en: Array.isArray(item?.courses?.en)
              ? item.courses.en.filter((x: unknown) => typeof x === "string")
              : [],
          },
        }));
  const cert = src.certifications_overview;
  const certDefaults = d.certifications_overview;
  const imageIds = (value: unknown) => Array.isArray(value)
    ? [...new Set(value.filter((id): id is string => typeof id === "string" && id.length > 0))]
    : null;
  const rawNonFormal = Array.isArray(src.non_formal_certs)
    ? src.non_formal_certs
    : DEFAULT_NON_FORMAL_CERTS;
  const non_formal_certs: NonFormalCertEntry[] =
    rawNonFormal.map((item: any, idx: number) => ({
          id: pickString(item?.id, `non-formal-${idx + 1}`),
          category: pickBilingual(item?.category, {
            id: "Sertifikasi & Pelatihan",
            en: "Certification & Training",
          }),
          title: pickBilingual(item?.title, {
            id: "Sertifikat Baru",
            en: "New Certificate",
          }),
          issuer: pickString(item?.issuer, "Issuer"),
          field: pickBilingual(item?.field, { id: "Kompetensi", en: "Field" }),
          date: pickString(item?.date, ""),
          location: pickString(item?.location, ""),
          credentialNo: pickString(item?.credentialNo, ""),
          details: {
            id: Array.isArray(item?.details?.id)
              ? item.details.id.map(String)
              : [],
            en: Array.isArray(item?.details?.en)
              ? item.details.en.map(String)
              : [],
          },
          competencies: {
            id: Array.isArray(item?.competencies?.id)
              ? item.competencies.id.map(String)
              : [],
            en: Array.isArray(item?.competencies?.en)
              ? item.competencies.en.map(String)
              : [],
          },
          shelfImage: pickString(
            item?.shelfImage,
            "/assets/creative-ledger/certificates/cert-bnsp.webp",
          ),
          fullImage: pickString(
            item?.fullImage,
            "/assets/creative-ledger/certificates/cert-bnsp-full.webp",
          ),
          stackedPos: {
            left: pickString(item?.stackedPos?.left, "22%"),
            top: pickString(item?.stackedPos?.top, "10%"),
            width: pickString(item?.stackedPos?.width, "12%"),
            zIndex:
              typeof item?.stackedPos?.zIndex === "number"
                ? item.stackedPos.zIndex
                : 27 + idx,
          },
          spreadPos: {
            left: pickString(item?.spreadPos?.left, `${42 + idx * 15}%`),
            top: pickString(item?.spreadPos?.top, "10%"),
            width: pickString(item?.spreadPos?.width, "13%"),
            zIndex:
              typeof item?.spreadPos?.zIndex === "number"
                ? item.spreadPos.zIndex
                : 27 + idx,
          },
        }));
  const non_formal_prompt_template = pickString(
    src.non_formal_prompt_template,
    DEFAULT_NON_FORMAL_PROMPT_TEMPLATE,
  );
  const footerSrc =
    src.footer && typeof src.footer === "object" && !Array.isArray(src.footer)
      ? ({ ...(src.footer as Record<string, unknown>) })
      : src.footer;
  if (footerSrc && typeof footerSrc === "object" && !Array.isArray(footerSrc)) {
    const textObj = (footerSrc as Record<string, unknown>).text;
    if (textObj && typeof textObj === "object" && !Array.isArray(textObj)) {
      const nextText = { ...(textObj as Record<string, unknown>) };
      const rawBio = nextText.bio;
      if (rawBio && typeof rawBio === "object" && !Array.isArray(rawBio)) {
        const cleanedBio = { ...(rawBio as Record<string, unknown>) };
        if (
          typeof cleanedBio.id === "string" &&
          (cleanedBio.id === LEGACY_BIO_ID || SEO_TAGLINE_BIOS_ID.has(cleanedBio.id))
        ) {
          delete cleanedBio.id;
        }
        if (
          typeof cleanedBio.en === "string" &&
          (cleanedBio.en === LEGACY_BIO_EN || SEO_TAGLINE_BIOS_EN.has(cleanedBio.en))
        ) {
          delete cleanedBio.en;
        }
        nextText.bio = cleanedBio;
        (footerSrc as Record<string, unknown>).text = nextText;
      }
    }
  }
  return {
    projects_overview: normalizeCopy(src.projects_overview, projectCopy),
    contact: normalizeContact(src.contact),
    footer: normalizeFooter(footerSrc, bio),
    hero: {
      intro: pickBilingual(h.intro, d.hero.intro),
      presents: pickBilingual(h.presents, d.hero.presents),
      title: pickBilingual(h.title, d.hero.title),
      mode_fat_label: pickBilingual(h.mode_fat_label, d.hero.mode_fat_label),
      mode_seni_label: pickBilingual(h.mode_seni_label, d.hero.mode_seni_label),
      scroll_hint: pickBilingual(h.scroll_hint, d.hero.scroll_hint),
      backdrop_url: typeof h.backdrop_url === "string" ? mediaFieldUrl(h.backdrop_url) : d.hero.backdrop_url,
    },
    showcase: {
      label: pickBilingual(s.label, d.showcase.label),
      quote: pickBilingual(s.quote, d.showcase.quote),
      cta_label: pickBilingual(s.cta_label, d.showcase.cta_label),
      cta_href: pickString(s.cta_href, d.showcase.cta_href),
      video_url: typeof s.video_url === "string" ? mediaFieldUrl(s.video_url) : d.showcase.video_url,
      cv_label: pickBilingual(s.cv_label, d.showcase.cv_label),
    },
    certifications_overview: {
      empty: pickBilingual(cert?.empty, certDefaults.empty),
      heading: pickBilingual(cert?.heading, certDefaults.heading),
      summary: pickBilingual(cert?.summary, certDefaults.summary),
      cta: pickBilingual(cert?.cta, certDefaults.cta),
      archiveHeading: pickBilingual(cert?.archiveHeading, certDefaults.archiveHeading),
      openCertificate: pickBilingual(cert?.openCertificate, certDefaults.openCertificate),
      openCredential: pickBilingual(cert?.openCredential, certDefaults.openCredential),
      featuredIds: imageIds(cert?.featuredIds)?.slice(0, 3) ?? null,
      trailIds: imageIds(cert?.trailIds),
    },
    skills_overview: {
      illustrations: {
        hard: mediaFieldUrl(pickString(sk.illustrations?.hard, d.skills_overview.illustrations.hard)),
        soft: mediaFieldUrl(pickString(sk.illustrations?.soft, d.skills_overview.illustrations.soft)),
        tools: mediaFieldUrl(pickString(sk.illustrations?.tools, d.skills_overview.illustrations.tools)),
      },
      empty: pickBilingual(sk.empty, d.skills_overview.empty),
      heading: pickBilingual(sk.heading, d.skills_overview.heading),
      description: pickBilingual(sk.description, d.skills_overview.description),
      groups: {
        hard: {
          title: pickBilingual(sk.groups?.hard?.title, d.skills_overview.groups.hard.title),
          label: pickBilingual(sk.groups?.hard?.label, d.skills_overview.groups.hard.label),
          example: pickBilingual(sk.groups?.hard?.example, d.skills_overview.groups.hard.example),
        },
        soft: {
          title: pickBilingual(sk.groups?.soft?.title, d.skills_overview.groups.soft.title),
          label: pickBilingual(sk.groups?.soft?.label, d.skills_overview.groups.soft.label),
          example: pickBilingual(sk.groups?.soft?.example, d.skills_overview.groups.soft.example),
        },
        tools: {
          title: pickBilingual(sk.groups?.tools?.title, d.skills_overview.groups.tools.title),
          label: pickBilingual(sk.groups?.tools?.label, d.skills_overview.groups.tools.label),
          example: pickBilingual(sk.groups?.tools?.example, d.skills_overview.groups.tools.example),
        },
      },
    },
    work_desk: normalizeWorkDeskContent(src.work_desk),
    work_approach: normalizeWorkApproach(src.work_approach),
    work_id_card_image_url: pickString(src.work_id_card_image_url, ""),
    work_id_card_holder_url: pickString(src.work_id_card_holder_url, ""),
    work_id_card_lanyard_url: lanyardImageUrl(src.work_id_card_lanyard_url),
    education_desk,
    non_formal_certs,
    non_formal_prompt_template,
  };
}

/** Deep-merges a (possibly partial / legacy) about_page_content payload with defaults. */
export function normalizeAboutPageContent(raw: unknown): AboutPageContent {
  const d = DEFAULT_ABOUT_PAGE_CONTENT;
  const src = (raw ?? {}) as Partial<AboutPageContent>;

  const chapters =
    Array.isArray(src.chapters)
      ? src.chapters.map((ch, idx) => ({
          id: typeof ch?.id === "string" && ch.id ? ch.id : `ch-${idx + 1}`,
          title: pickBilingual(ch?.title, { id: "Bab Baru", en: "New Chapter" }),
          story: pickBilingual(ch?.story, { id: "", en: "" }),
          year_range: pickString(ch?.year_range, ""),
        }))
      : d.chapters;

  const metrics = Array.isArray(src.metrics)
    ? src.metrics.map((m, idx) => ({
        id: typeof m?.id === "string" && m.id ? m.id : `metric-${idx + 1}`,
        value: pickString(m?.value, "0"),
        label: pickBilingual(m?.label, { id: "Metrik", en: "Metric" }),
      }))
    : d.metrics;

  const tags = Array.isArray(src.tags)
    ? src.tags.filter((t): t is string => typeof t === "string" && t.trim() !== "")
    : d.tags;

  return {
    chapters,
    profile_kicker: pickBilingual(src.profile_kicker, d.profile_kicker),
    profile_heading: pickBilingual(src.profile_heading, d.profile_heading),
    bio: pickBilingual(src.bio, d.bio),
    metrics,
    tags,
  };
}

/** Merges a raw DB/cache row with defaults so every field is always defined. */
export function normalizeSiteSettings(raw: unknown): SiteSettings {
  const row = (raw ?? {}) as Partial<SiteSettings> & Record<string, unknown>;
  const merged: SiteSettings = { ...DEFAULT_SITE_SETTINGS };
  (Object.keys(DEFAULT_SITE_SETTINGS) as (keyof SiteSettings)[]).forEach((key) => {
    if (key === "landing_content" || key === "about_page_content") return;
    const v = row[key];
    if (v !== null && v !== undefined) {
      if (key === "bio_id" && v === LEGACY_BIO_ID) return;
      if (key === "bio_en" && v === LEGACY_BIO_EN) return;
      (merged as any)[key] = v;
    }
  });
  // Only interpret the legacy schema's sample number while importing pre-editor records.
  if (!row.landing_content?.contact && merged.whatsapp_number.replace(/\D/g, "") === "6281234567890") {
    merged.whatsapp_number = DEFAULT_SITE_SETTINGS.whatsapp_number;
  }
  if (row.id) merged.id = row.id;
  if (row.updated_at) merged.updated_at = row.updated_at;
  const footerBio: Bilingual = {
    id:
      typeof row.bio_id === "string" &&
      row.bio_id.trim() &&
      row.bio_id !== LEGACY_BIO_ID &&
      !SEO_TAGLINE_BIOS_ID.has(row.bio_id)
        ? row.bio_id
        : defaultFooter.text.bio.id,
    en:
      typeof row.bio_en === "string" &&
      row.bio_en.trim() &&
      row.bio_en !== LEGACY_BIO_EN &&
      !SEO_TAGLINE_BIOS_EN.has(row.bio_en)
        ? row.bio_en
        : defaultFooter.text.bio.en,
  };
  merged.landing_content = normalizeLandingContent(row.landing_content, footerBio);
  merged.about_page_content = normalizeAboutPageContent(row.about_page_content);
  return merged;
}
