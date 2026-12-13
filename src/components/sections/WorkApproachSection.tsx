import { useRef, type MouseEvent } from "react";
import { ArrowDownRight } from "lucide-react";
import { useLenis } from "lenis/react";
import { motion, useInView, useReducedMotion, type Variants } from "motion/react";
import { AssetImage } from "../ui/creative-ledger/AssetImage";

const content = {
  id: {
    label: "Cara Saya Bekerja",
    projects: "Lihat Proyek",
    analyst: {
      title: "Dari data ke keputusan.",
      description: "Saya merapikan data, memeriksa sumber angkanya, lalu menyajikan hasilnya agar mudah dipakai untuk mengambil keputusan.",
      photoAlt: "Izzul meninjau dokumen sambil bekerja di depan laptop.",
      steps: [
        ["Rapikan data", "Samakan format dan telusuri sumber angka."],
        ["Cek silang", "Cocokkan transaksi dengan dokumen pendukung dan tandai selisih."],
        ["Sajikan hasil", "Buat ringkasan atau alat bantu yang mudah dipahami dan bisa digunakan kembali."],
      ],
    },
    creator: {
      title: "Dari ide ke karya.",
      description: "Saya mulai dengan mengamati, menyusun ide menjadi draf, lalu menguji apakah hasilnya menyampaikan pesan yang saya tuju.",
      photoAlt: "Izzul mendokumentasikan acara dari balik kamera.",
      steps: [
        ["Amati", "Kenali audiens dan tentukan satu pesan yang ingin disampaikan."],
        ["Susun", "Olah referensi menjadi draf visual atau alur cerita."],
        ["Uji", "Tinjau hasilnya dan perbaiki bagian yang pesannya belum jelas."],
      ],
    },
  },
  en: {
    label: "How I Work",
    projects: "View Projects",
    analyst: {
      title: "From data to decisions.",
      description: "I organize data, verify where the numbers come from, and present the results so they can inform decisions.",
      photoAlt: "Izzul reviewing a document while working on a laptop.",
      steps: [
        ["Organize the data", "Standardize formats and trace each figure to its source."],
        ["Cross-check", "Match transactions to supporting documents and flag discrepancies."],
        ["Present the results", "Make a clear summary or a tool others can use again."],
      ],
    },
    creator: {
      title: "From idea to creation.",
      description: "I observe, shape ideas into a draft, and check whether the result conveys what I set out to say.",
      photoAlt: "Izzul documenting an event from behind the camera.",
      steps: [
        ["Observe", "Get to know the audience and choose the message to convey."],
        ["Draft", "Turn references into a visual draft or a story outline."],
        ["Test", "Review the result and refine the parts that need more clarity."],
      ],
    },
  },
} as const;

const photos = {
  analyst: { asset: "izzul-2", height: 595 },
  creator: { asset: "izzul-1", height: 599 },
};

const sequence: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const rise: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.36, ease: "easeOut" } },
};

const fade: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.4, ease: "easeOut" } },
};

interface WorkApproachSectionProps {
  lang: keyof typeof content;
  mode: keyof typeof photos;
  isDark: boolean;
}

export function WorkApproachSection({ lang, mode, isDark }: WorkApproachSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.25 });
  const reduceMotion = useReducedMotion();
  const lenis = useLenis();
  const labels = content[lang];
  const copy = labels[mode];
  const photo = photos[mode];
  const photoPath = `/assets/portfolio/${photo.asset}`;

  const goToProjects = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!lenis || reduceMotion || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const projects = document.getElementById("projects");
    if (!projects) return;

    event.preventDefault();
    if (window.location.hash !== "#projects") {
      window.history.pushState(window.history.state, "", "#projects");
    }
    lenis.scrollTo(projects, {
      duration: 1,
      easing: (progress) => 1 - (1 - progress) ** 4,
      onComplete: () => projects.focus({ preventScroll: true }),
    });
  };

  return (
    <section
      id="work-approach"
      ref={sectionRef}
      aria-labelledby="work-approach-title"
      className={`relative grid min-h-svh content-center pt-20 pb-16 sm:pt-24 sm:pb-20 lg:py-24 ${isDark ? "bg-neutral-950 text-white" : "bg-white text-neutral-950"}`}
    >
      <div className="showcase-title-position">
        <h2 id="work-approach-title" className="showcase-title-text opacity-85">{labels.label}</h2>
      </div>
      <motion.div
        className="mx-auto grid w-full max-w-7xl items-start gap-y-7 px-6 sm:gap-y-9 sm:px-10 md:px-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-14 xl:gap-x-20"
        variants={sequence}
        initial={reduceMotion ? false : "hidden"}
        animate={inView || reduceMotion ? "visible" : "hidden"}
      >
        <motion.div variants={rise} className="motion-reduce:transform-none! motion-reduce:opacity-100!">
          <p
            className="max-w-[13ch] text-balance font-display text-[clamp(1.875rem,8.5vw,2.375rem)] leading-[1.08] font-bold tracking-[-0.05em] lg:text-[clamp(3rem,4.5vw,4rem)]"
          >
            {copy.title}
          </p>
          <p className="mt-4 max-w-[42ch] text-sm leading-relaxed opacity-75 sm:text-base">{copy.description}</p>
        </motion.div>

        <motion.figure
          variants={fade}
          className={`aspect-[16/10] overflow-hidden rounded-lg motion-reduce:opacity-100! lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:aspect-[4/3] lg:self-center ${isDark ? "bg-black" : "bg-neutral-100"}`}
        >
          <AssetImage
            src={`${photoPath}.webp`}
            srcSet={`${photoPath}-approach-540.webp 540w, ${photoPath}.webp 892w`}
            sizes="(min-width: 1280px) 635px, (min-width: 1024px) 54vw, (min-width: 768px) calc(100vw - 112px), (min-width: 640px) calc(100vw - 80px), calc(100vw - 48px)"
            width={892}
            height={photo.height}
            alt={copy.photoAlt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
        </motion.figure>

        <motion.ol variants={sequence} className="divide-y divide-current/15 border-y border-current/15 lg:col-start-1">
          {copy.steps.map(([title, description], index) => (
            <motion.li
              key={title}
              variants={rise}
              className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-2 py-3.5 motion-reduce:transform-none! motion-reduce:opacity-100! sm:py-4"
            >
              <span aria-hidden="true" className="text-xs font-medium tabular-nums opacity-65">0{index + 1}</span>
              <div>
                <h3 className="font-display text-base font-bold">{title}</h3>
                <p className="mt-0.5 text-sm leading-relaxed opacity-75">{description}</p>
              </div>
            </motion.li>
          ))}
        </motion.ol>

        <motion.div variants={rise} className="justify-self-end motion-reduce:transform-none! motion-reduce:opacity-100! lg:col-span-2">
          <a
            href="#projects"
            onClick={goToProjects}
            className={`group inline-flex min-h-11 items-center gap-4 rounded-full border px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 ${isDark ? "border-white/35 hover:bg-white hover:text-neutral-950" : "border-black/35 hover:bg-neutral-950 hover:text-white"}`}
          >
            {labels.projects}
            <ArrowDownRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:translate-y-0.5" />
          </a>
        </motion.div>
      </motion.div>
    </section>
  );
}
