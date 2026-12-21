import type { PolicyPath } from "./pages";

type Section = [title: string, text: string];
type PolicyCopy = { intro: string; sections: Section[] };
type Documents = Record<Exclude<PolicyPath, "/cookie-settings">, PolicyCopy>;

export const documents: Record<"id" | "en", Documents> = {
  id: {
    "/terms-and-conditions": {
      intro: "Anda bisa menjelajahi karya saya, membagikan tautan, atau menghubungi saya untuk membahas peluang kerja dan kolaborasi.",
      sections: [
        ["Tentang situs ini", "Portofolio ini memuat profil, pengalaman, sertifikat, dan karya Muhammad Izzul Islam. Ketentuan ini berlaku untuk penggunaan situs. Ruang lingkup, biaya, dan hak penggunaan hasil kolaborasi dibahas dalam kesepakatan proyek tersendiri."],
        ["Penggunaan yang wajar", "Gunakan formulir untuk menyampaikan pertanyaan atau tawaran yang relevan. Jangan mengirim spam, mengganggu layanan, atau mencoba mengakses akun dan data yang bukan milik Anda."],
        ["Karya dan kredit", "Anda boleh membagikan tautan halaman dan mengunduh CV untuk meninjau profil saya. Untuk menerbitkan ulang foto, ilustrasi, desain, atau materi proyek, mintalah izin kepada pemegang haknya. Logo, merek, sertifikat, dan karya kolaboratif tetap terkait dengan pemilik dan kontributor masing-masing."],
        ["Pesan dan kerahasiaan", "Bagikan hanya informasi yang boleh Anda sampaikan. Untuk diskusi awal, gambaran singkat tentang kebutuhan Anda sudah cukup. Hindari mengirim kata sandi, dokumen pajak, atau data keuangan pribadi melalui formulir."],
        ["Informasi dan tautan luar", "Materi akuntansi dan perpajakan di sini menjelaskan pengalaman dan contoh pekerjaan saya. Untuk keputusan tertentu, mintalah penilaian profesional yang sesuai dengan situasi Anda. Situs penerbit sertifikat, platform video, dan jejaring sosial memiliki ketentuan masing-masing."],
        ["Pembaruan dan pertanyaan", "Isi portofolio dan ketentuan ini dapat berubah seiring perkembangan situs. Jika menemukan informasi keliru atau ingin membahas izin penggunaan karya, silakan hubungi saya."],
      ],
    },
    "/privacy-policy": {
      intro: "Berikut cara saya menerima, menggunakan, dan menyimpan informasi saat Anda mengunjungi portofolio atau mengirim pesan.",
      sections: [
        ["Informasi yang Anda kirim", "Formulir Tulis Pesan meminta nama depan, nama belakang, alamat email, subjek, dan isi pesan. Saya menggunakan informasi ini untuk memahami permintaan Anda, membalasnya, dan menindaklanjuti percakapan."],
        ["Penyimpanan pesan", "Pesan dari formulir tersimpan di database Supabase yang terhubung ke kotak masuk CMS portofolio. Menghapus data situs dari browser tidak menghapus pesan yang sudah dikirim. Untuk menanyakan masa simpan atau meminta penghapusan, silakan hubungi saya."],
        ["Data di perangkat Anda", "Situs dapat menyimpan salinan pengaturan tampilan dan penanda panduan yang sudah dilihat di penyimpanan lokal browser. Di Cookie Settings Anda dapat menonaktifkan penyimpanan tersebut. Pilihan berlaku untuk browser dan perangkat ini sampai diubah atau data situs dihapus."],
        ["Layanan pendukung", "Saat memuat halaman, font, atau media, perangkat Anda terhubung ke penyedia layanan seperti hosting, Google Fonts, atau pemutar video eksternal. Penyedia tersebut dapat menerima alamat IP dan informasi teknis browser yang diperlukan untuk melayani permintaan."],
        ["Tautan dan kontak langsung", "Saat Anda membuka kredensial, jejaring sosial, WhatsApp, atau aplikasi email, layanan yang Anda pilih menangani interaksi berikutnya sesuai kebijakan privasinya."],
        ["Akses, koreksi, dan penghapusan", "Untuk meminta salinan, koreksi, atau penghapusan pesan, tulis dari alamat email yang digunakan saat mengirimkannya. Cantumkan subjek atau tanggal perkiraan agar saya dapat menemukan pesan yang tepat."],
      ],
    },
  },
  en: {
    "/terms-and-conditions": {
      intro: "You’re welcome to explore my work, share links, or get in touch to discuss a role or collaboration.",
      sections: [
        ["About this portfolio", "This site presents Muhammad Izzul Islam’s profile, experience, certificates, and creative work. These terms cover website use. Project scope, fees, and usage rights are agreed separately for each collaboration."],
        ["Fair use of the site", "Please use the contact form for relevant questions and proposals. Do not send spam, disrupt the service, or attempt to access accounts or information without permission."],
        ["Work and credits", "You can share links and download my résumé to review my experience. Before republishing photos, artwork, designs, or project materials, ask the relevant rights holder. Brands, certificates, and collaborative works belong to their respective owners and contributors."],
        ["Messages and confidentiality", "Only send information you are authorised to share. A short project outline is enough for a first conversation. Keep passwords, tax documents, and personal financial records out of the form."],
        ["Information and external links", "Accounting and tax examples illustrate my experience. Seek professional advice tailored to your circumstances before making specific decisions. Certificate issuers, video hosts, and social platforms provide their own terms."],
        ["Updates and questions", "The portfolio and these terms may change as the site evolves. Please contact me to report an error or ask about using my work."],
      ],
    },
    "/privacy-policy": {
      intro: "Here’s how I receive, use, and store information when you browse my work or send a message.",
      sections: [
        ["What you send", "The message form collects your first and last names, email address, subject, and message. I use those details to understand your request, reply, and follow up on our conversation."],
        ["Message storage", "Form submissions are stored in the Supabase database connected to my portfolio’s CMS inbox. Clearing browser data leaves sent messages intact. Contact me to ask about retention or request deletion."],
        ["Data on your device", "The site can store a copy of public site settings and remember which guides you have seen in browser local storage. You can disable these features in Cookie Settings. Your choices apply to this browser on this device until you change them or clear site data."],
        ["Service providers", "Loading a page, typeface, or media file can connect your browser to services such as the web host, Google Fonts, or an external video player. They may receive your IP address and browser details to serve the request."],
        ["Links and direct contact", "When you visit credential pages, social networks, WhatsApp, or your email app, the chosen service handles your interaction under its own privacy policy."],
        ["Access, corrections, and deletion", "To request a copy, correction, or deletion of a message, write from the email address you used to send it. Please include the subject or approximate date so I can find it."],
      ],
    },
  },
};
