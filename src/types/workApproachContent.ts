import type { Bilingual } from "./siteSettings";

export interface WorkApproachStep {
  id: string;
  title: Bilingual;
  description: Bilingual;
}

export interface WorkApproachModeContent {
  title: Bilingual;
  description: Bilingual;
  photoUrl: string;
  photoAlt: Bilingual;
  steps: WorkApproachStep[];
}

export interface WorkApproachContent {
  label: Bilingual;
  projects: Bilingual;
  analyst: WorkApproachModeContent;
  creator: WorkApproachModeContent;
}

export function getWorkApproachSteps(steps: WorkApproachStep[], language: keyof Bilingual) {
  const otherLanguage = language === "id" ? "en" : "id";
  return steps.flatMap(({ id, title, description }) => {
    const heading = title[language].trim() || title[otherLanguage].trim();
    const text = description[language].trim() || description[otherLanguage].trim();
    return heading || text ? [{ id, title: heading, description: text }] : [];
  });
}

export const DEFAULT_WORK_APPROACH: WorkApproachContent = {
  label: { id: "Cara Saya Bekerja", en: "How I Work" },
  projects: { id: "Lihat Proyek", en: "View Projects" },
  analyst: {
    title: { id: "Dari data ke keputusan.", en: "From data to decisions." },
    description: {
      id: "Saya merapikan data, memeriksa sumber angkanya, lalu menyajikan hasilnya agar mudah dipakai untuk mengambil keputusan.",
      en: "I organize data, verify where the numbers come from, and present the results so they can inform decisions.",
    },
    photoUrl: "/assets/portfolio/izzul-2.webp",
    photoAlt: {
      id: "Izzul meninjau dokumen sambil bekerja di depan laptop.",
      en: "Izzul reviewing a document while working on a laptop.",
    },
    steps: [
      {
        id: "organize",
        title: { id: "Rapikan data", en: "Organize the data" },
        description: { id: "Samakan format dan telusuri sumber angka.", en: "Standardize formats and trace each figure to its source." },
      },
      {
        id: "cross-check",
        title: { id: "Cek silang", en: "Cross-check" },
        description: { id: "Cocokkan transaksi dengan dokumen pendukung dan tandai selisih.", en: "Match transactions to supporting documents and flag discrepancies." },
      },
      {
        id: "present",
        title: { id: "Sajikan hasil", en: "Present the results" },
        description: { id: "Buat ringkasan atau alat bantu yang mudah dipahami dan bisa digunakan kembali.", en: "Make a clear summary or a tool others can use again." },
      },
    ],
  },
  creator: {
    title: { id: "Dari ide ke karya.", en: "From idea to creation." },
    description: {
      id: "Saya mulai dengan mengamati, menyusun ide menjadi draf, lalu menguji apakah hasilnya menyampaikan pesan yang saya tuju.",
      en: "I observe, shape ideas into a draft, and check whether the result conveys what I set out to say.",
    },
    photoUrl: "/assets/portfolio/izzul-1.webp",
    photoAlt: {
      id: "Izzul mendokumentasikan acara dari balik kamera.",
      en: "Izzul documenting an event from behind the camera.",
    },
    steps: [
      {
        id: "observe",
        title: { id: "Amati", en: "Observe" },
        description: { id: "Kenali audiens dan tentukan satu pesan yang ingin disampaikan.", en: "Get to know the audience and choose the message to convey." },
      },
      {
        id: "draft",
        title: { id: "Susun", en: "Draft" },
        description: { id: "Olah referensi menjadi draf visual atau alur cerita.", en: "Turn references into a visual draft or a story outline." },
      },
      {
        id: "test",
        title: { id: "Uji", en: "Test" },
        description: { id: "Tinjau hasilnya dan perbaiki bagian yang pesannya belum jelas.", en: "Review the result and refine the parts that need more clarity." },
      },
    ],
  },
};
