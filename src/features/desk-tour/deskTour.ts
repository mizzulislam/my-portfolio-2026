import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import "./deskTour.css";

type TourLanguage = "id" | "en";
type StepCopy = Record<TourLanguage, [title: string, description: string]> & {
  target: string;
  desktopDescription?: Record<TourLanguage, string>;
};

const tourCopy: Record<"education" | "work", StepCopy[]> = {
  education: [
    {
      target: "education-tabs",
      id: ["Jenjang pendidikan", "Klik salah satu tab untuk menampilkan sekolah atau universitas yang ingin Anda lihat."],
      en: ["Education levels", "Click a tab to select the school or university you want to explore."],
    },
    {
      target: "diploma",
      id: ["Ijazah", "Geser ijazah ke kiri atau kanan untuk melihat jenjang lain jika tersedia. Ketuk dua kali untuk membuka laci."],
      en: ["Diploma", "Swipe the diploma left or right to explore other education levels, when available. Tap twice to open the drawer."],
      desktopDescription: {
        id: "Klik ijazah untuk membuka laci. Anda juga bisa menyeretnya ke kiri atau kanan jika ada beberapa jenjang.",
        en: "Click the diploma to open the drawer. If multiple education levels are available, you can also drag it left or right.",
      },
    },
    {
      target: "drawer",
      id: ["Laci detail", "Ketuk untuk melihat petunjuk, lalu ketuk lagi untuk membuka laci. Lakukan hal yang sama pada kertas di dalamnya untuk membaca detail."],
      en: ["Details drawer", "Tap for a hint, then tap again to open the drawer. Use the same two taps on the paper inside to read the details."],
      desktopDescription: {
        id: "Arahkan kursor ke laci untuk melihat petunjuk. Klik untuk membukanya, lalu klik kertas untuk membaca detail pendidikan.",
        en: "Hover over the drawer for a hint. Click to open it, then click the paper to read the education details.",
      },
    },
    {
      target: "album",
      id: ["Album sertifikat", "Ketuk album dua kali untuk membuka koleksi. Ketuk sertifikat sekali untuk melihat detailnya."],
      en: ["Certificate album", "Tap the album twice to open the collection. Tap a certificate once to view its details."],
      desktopDescription: {
        id: "Klik album untuk membuka koleksi, lalu pilih sertifikat untuk melihat detailnya.",
        en: "Click the album to open the collection, then select a certificate to view its details.",
      },
    },
    {
      target: "switch-section",
      id: ["Ke Pengalaman", "Tutup panduan, lalu gunakan tombol panah untuk berpindah ke Pengalaman Kerja & Organisasi."],
      en: ["Go to Experience", "Close the guide, then use the arrows to switch to Work & Organization Experience."],
    },
  ],
  work: [
    {
      target: "guide",
      id: ["Jelajahi meja", "Geser meja untuk menemukan benda lain. Ketuk objek untuk melihat petunjuk, lalu ketuk lagi untuk membukanya. Panah berpindah section."],
      en: ["Explore the desk", "Swipe the desk to find more objects. Tap an object for a hint, then tap again to open it. The arrows switch sections."],
      desktopDescription: {
        id: "Arahkan kursor ke benda di meja untuk melihat petunjuk, lalu klik untuk membukanya.",
        en: "Hover over an object on the desk for a hint, then click it to open.",
      },
    },
    {
      target: "laptop",
      id: ["Laptop", "Pilih laptop untuk membuka daftar pengalaman kerja."],
      en: ["Laptop", "Select the laptop to open the work experience list."],
    },
    {
      target: "notes",
      id: ["Catatan di partisi", "Pilih sticky notes untuk membaca catatan dan aktivitas."],
      en: ["Notes on the divider", "Select the sticky notes to read notes and activities."],
    },
    {
      target: "id-card",
      id: ["Kartu identitas", "Pilih kartu di meja untuk melihat profil dan status kerja."],
      en: ["ID card", "Select the card on the desk to view the profile and work status."],
    },
    {
      target: "stickers",
      id: ["Stiker organisasi", "Pilih kumpulan stiker di partisi untuk membuka pengalaman organisasi."],
      en: ["Organization stickers", "Select the stickers on the divider to open the organization experience list."],
    },
    {
      target: "switch-section",
      id: ["Kembali ke Pendidikan", "Tutup panduan, lalu gunakan tombol panah untuk kembali ke Pendidikan."],
      en: ["Back to Education", "Close the guide, then use the arrows to return to Education."],
    },
  ],
};

interface DeskTourOptions {
  trigger: HTMLButtonElement;
  kind: keyof typeof tourCopy;
  lang: TourLanguage;
  mobileLayout: MediaQueryList;
}

export function startDeskTour({ trigger, kind, lang, mobileLayout }: DeskTourOptions) {
  const section = trigger.closest("section");
  if (!section || !trigger.getClientRects().length) return null;

  const isMobile = mobileLayout.matches;
  const steps = tourCopy[kind].flatMap<DriveStep>(({ target, desktopDescription, ...copy }) => {
    const element = target === "guide" ? trigger : Array.from(
      section.querySelectorAll(`[data-desk-tour="${target}"]`),
    ).find((item) => item.getClientRects().length > 0);
    if (!element) return [];
    const [title, description] = copy[lang];
    return [{
      element,
      popover: {
        title,
        description: isMobile ? description : desktopDescription?.[lang] ?? description,
        side: target === "guide" || target === "education-tabs" ? "bottom" : "top",
        align: "center",
      },
    }];
  });
  if (!steps.length) return null;

  const scroller = isMobile ? section.querySelector<HTMLElement>("[data-desk-tour-scroller]") : null;
  const initialScrollLeft = scroller?.scrollLeft ?? 0;
  const isIndonesian = lang === "id";
  const tour = driver({
    steps,
    animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    smoothScroll: false,
    scrollIntoView: { block: "nearest", inline: "center" },
    stagePadding: 5,
    stageRadius: 10,
    overlayColor: "#020617",
    overlayOpacity: 0.72,
    popoverClass: "desk-tour-popover",
    disableActiveInteraction: true,
    showProgress: true,
    progressText: "{{current}} / {{total}}",
    nextBtnText: isIndonesian ? "Lanjut" : "Next",
    prevBtnText: isIndonesian ? "Kembali" : "Back",
    doneBtnText: isIndonesian ? "Selesai" : "Done",
    closeBtnLabel: isIndonesian ? "Tutup panduan" : "Close guide",
    onDestroyed: () => {
      mobileLayout.removeEventListener("change", onLayoutChange);
      scroller?.scrollTo({ left: initialScrollLeft, behavior: "instant" });
      if (trigger.getClientRects().length) trigger.focus({ preventScroll: true });
    },
  });
  const onLayoutChange = () => tour.destroy();

  mobileLayout.addEventListener("change", onLayoutChange);
  tour.drive();
  return () => tour.destroy();
}
