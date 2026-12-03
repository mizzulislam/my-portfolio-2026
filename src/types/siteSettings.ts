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
  resume_url: string;
  updated_at?: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  full_name: "Muhamad Izzul Islam",
  title_en: "Tax & Financial Analyst | Web Developer",
  title_id: "Analis Perpajakan & Keuangan | Pengembang Web",
  greeting_en: "Hello, I am",
  greeting_id: "Halo, saya",
  bio_en: "Bridging financial precision with modern web technologies, building performant, compliant, and intuitive digital experiences.",
  bio_id: "Menjembatani ketepatan finansial dengan teknologi web modern, membangun pengalaman digital yang cepat, patuh aturan, dan intuitif.",
  availability_status: "available",
  availability_badge_text: "Available for Opportunities",
  email: "mizzulislam.id@gmail.com",
  whatsapp_number: "+6281234567890",
  linkedin_url: "https://linkedin.com/in/muhamad-izzul-islam",
  github_url: "https://github.com/mizzul",
  instagram_url: "https://instagram.com/mizzulislam",
  resume_url: "/CV-Muhammad-Izzul-Islam.pdf",
};
