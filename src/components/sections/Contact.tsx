import React, { useState } from "react";
import { motion } from "motion/react";
import { Mail, MessageCircle, Send, Stamp } from "lucide-react";
import { toast } from "sonner";
import { SectionHeader } from "../ui";
import { SectionProps } from "../../types";
import { supabase } from "../../lib/supabase";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { Alert } from "../ui/alert";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { MOTION_SPRINGS } from "../../lib/motion-tokens";

interface ContactProps extends SectionProps {
  lang: "en" | "id";
}

export function Contact({ isDark, t, lang }: ContactProps) {
  // 1. Gabungkan semua data input ke dalam satu state agar rapi
  const [formData, setFormData] = useState({
    name: "",
    lastname: "",
    email: "",
    subject: "",
    message: "",
  });

  // 2. State untuk mengelola status pengiriman dan error
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [honeypot, setHoneypot] = useState(""); // Cukup pakai satu ini untuk jebakan bot
  const [errorMessage, setErrorMessage] = useState("");
  // State untuk melacak field mana yang sudah pernah disentuh user
  // Validasi hanya tampil setelah user menyentuh field tersebut
  const [touched, setTouched] = useState({
    name: false,
    lastname: false,
    email: false,
    subject: false,
    message: false,
  });
  // Fungsi validasi — mengembalikan pesan error per field
  const getFieldError = (field: string, value: string): string => {
    const msg = {
      name: {
        en: "Name is required.",
        id: "Nama tidak boleh kosong.",
      },
      lastname: {
        en: "Last name is required.",
        id: "Nama belakang tidak boleh kosong.",
      },
      emailRequired: {
        en: "Email is required.",
        id: "Email tidak boleh kosong.",
      },
      emailInvalid: {
        en: "Invalid email format.",
        id: "Format email tidak valid.",
      },
      subjectRequired: {
        en: "Subject is required.",
        id: "Subjek tidak boleh kosong.",
      },
      subjectShort: {
        en: "Subject must be at least 3 characters.",
        id: "Subjek minimal 3 karakter.",
      },
      message: {
        en: "Message must be at least 10 characters.",
        id: "Pesan minimal 10 karakter.",
      },
    };

    if (field === "name" && value.trim() === "") return msg.name[lang];
    if (field === "lastname" && value.trim() === "") return msg.lastname[lang];
    if (field === "email") {
      if (value.trim() === "") return msg.emailRequired[lang];
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        return msg.emailInvalid[lang];
    }
    if (field === "subject") {
      if (value.trim() === "") return msg.subjectRequired[lang];
      if (value.trim().length < 3) return msg.subjectShort[lang];
    }
    if (field === "message" && value.length < 10) return msg.message[lang];
    return "";
  };
  // Dipanggil saat user keluar dari sebuah field (on-blur)
  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. CEK BOT (Honeypot) DULU
    // Jika honeypot terisi, berarti yang mengisi adalah bot. Kita hentikan proses.
    if (honeypot !== "") {
      console.log("Bot Detected!");
      setStatus("success"); // Pura-pura sukses agar bot tertipu dan berhenti
      return;
    }

    // 2. VALIDASI FORM (Frontend)
    // Tampilkan error jika input kosong atau format salah SEBELUM dikirim ke database
    setTouched({ name: true, lastname: true, email: true, subject: true, message: true });
    const nameError = getFieldError("name", formData.name);
    const lastnameError = getFieldError("lastname", formData.lastname);
    const emailError = getFieldError("email", formData.email);
    const subjectError = getFieldError("subject", formData.subject);
    const messageError = getFieldError("message", formData.message);

    if (nameError || lastnameError || emailError || subjectError || messageError) {
      setStatus("error");
      setErrorMessage(nameError || lastnameError || emailError || subjectError || messageError);
      return; // Berhenti di sini, jangan lanjut ke database
    }

    // 3. KIRIM DATA KE SUPABASE
    // Jika lolos cek bot dan validasi form, baru kita proses ke database
    setStatus("loading");
    setErrorMessage("");
    try {
      const { error } = await supabase.from("messages").insert([
        {
          name: formData.name.trim(),
          lastname: formData.lastname.trim(),
          email: formData.email.trim(),
          subject: formData.subject.trim(),
          message: formData.message.trim(),
        },
      ]);

      if (error) throw error; // Lempar ke catch jika Supabase menolak

      // Jika berhasil:
      setStatus("success");
      setFormData({ name: "", lastname: "", email: "", subject: "", message: "" }); // Kosongkan form
      setTouched({ name: false, lastname: false, email: false, subject: false, message: false }); // Reset status sentuhan

      // Kembalikan ke tombol normal setelah 3 detik
      setTimeout(() => setStatus("idle"), 3000);
    } catch (error: any) {
      console.error("Gagal mengirim:", error.message);
      toast.error(
        lang === "id"
          ? "Gagal mengirim pesan, coba lagi nanti."
          : "Failed to send message.",
      );
      setStatus("error");
      setErrorMessage(
        lang === "id"
          ? "Gagal mengirim pesan, coba lagi nanti."
          : "Failed to send message.",
      );
    }
  };

  return (
    <section id="contact" tabIndex={-1} className="py-20 px-4 sm:px-6 transition-colors bg-background">
      <SectionHeader
        title={t.contactHeader}
        subTitle={t.contactSub}
        icon={Mail}
        isDark={isDark}
      />

      <div className="max-w-5xl mx-auto relative rounded-3xl border border-border/80 bg-card shadow-xl overflow-hidden">
        {/* Postcard Top Airmail Accent Strip */}
        <div
          aria-hidden="true"
          className="h-2 w-full bg-[repeating-linear-gradient(135deg,#2563EB_0px,#2563EB_16px,transparent_16px,transparent_24px,#10B981_24px,#10B981_40px,transparent_40px,transparent_48px)] opacity-80"
        />

        <div className="p-6 sm:p-10 md:p-14 flex flex-col md:flex-row gap-10 md:gap-12 relative">
          {/* Info Kontak Kiri (Postcard Left Side) */}
          <div className="md:w-1/2 flex flex-col justify-between gap-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                Airmail - Yogyakarta, ID
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1 mb-6">
                {t.contactDetailsTitle}
              </h2>

              <div className="flex flex-col gap-4 text-left">
                <div className="flex items-center gap-4 group">
                  <div className="size-11 rounded-xl border border-border/80 bg-muted/40 flex items-center justify-center shrink-0 group-hover:border-primary/40 transition-colors">
                    <Mail className="size-5 text-primary" />
                  </div>
                  <span className="text-sm sm:text-base font-semibold tracking-tight text-foreground">
                    mizzulislam.id@gmail.com
                  </span>
                </div>

                <a
                  href="https://wa.me/6287802568095"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-4 group"
                >
                  <div className="size-11 rounded-xl border border-border/80 bg-muted/40 flex items-center justify-center shrink-0 group-hover:border-emerald-500/40 transition-colors">
                    <MessageCircle className="size-5 text-emerald-500" />
                  </div>
                  <span className="text-sm sm:text-base font-semibold tracking-tight text-foreground tabular-nums">
                    +62 878-0256-8095
                  </span>
                </a>
              </div>
            </div>

            {/* Decorative Postage Stamp Preview */}
            <div className="hidden md:flex items-center gap-4 pt-4 border-t border-dashed border-border">
              <div className="w-20 h-24 rounded-xl border border-border bg-muted/30 p-1.5 flex items-center justify-center rotate-[-3deg] shadow-2xs shrink-0 overflow-hidden">
                <AssetImage
                  defer
                  src="/assets/creative-ledger/contact/postage-stamp.webp"
                  alt="Yogyakarta 2026 Stamp"
                  loading="lazy"
                  className="w-full h-full object-contain"
                  fallback={<Stamp className="size-8 text-primary/70" />}
                />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Terbuka untuk kolaborasi Finance, Accounting & Tax (FAT), pengembangan sistem web, maupun proyek kreatif.
              </p>
            </div>
          </div>

          {/* Form Kanan (Postcard Message Side) */}
          <form className="md:w-1/2 flex flex-col gap-3.5" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1">
                <Input
                  name="name"
                  maxLength={100}
                  value={formData.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder={t.formName}
                  required
                  aria-invalid={Boolean(
                    touched.name && getFieldError("name", formData.name),
                  )}
                />
                {touched.name && getFieldError("name", formData.name) && (
                  <span className="text-destructive text-xs px-1">
                    {getFieldError("name", formData.name)}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <Input
                  name="lastname"
                  maxLength={100}
                  value={formData.lastname}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder={t.formLastName}
                  required
                  aria-invalid={Boolean(
                    touched.lastname &&
                      getFieldError("lastname", formData.lastname),
                  )}
                />
                {touched.lastname &&
                  getFieldError("lastname", formData.lastname) && (
                    <span className="text-destructive text-xs px-1">
                      {getFieldError("lastname", formData.lastname)}
                    </span>
                  )}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <Input
                name="email"
                maxLength={254}
                type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={t.formEmail}
                required
                aria-invalid={Boolean(
                  touched.email && getFieldError("email", formData.email),
                )}
              />
              {touched.email && getFieldError("email", formData.email) && (
                <span className="text-destructive text-xs px-1">
                  {getFieldError("email", formData.email)}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <Input
                name="subject"
                maxLength={180}
                value={formData.subject}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={t.formSubject}
                required
                aria-invalid={Boolean(
                  touched.subject && getFieldError("subject", formData.subject),
                )}
              />
              {touched.subject &&
                getFieldError("subject", formData.subject) && (
                  <span className="text-destructive text-xs px-1">
                    {getFieldError("subject", formData.subject)}
                  </span>
                )}
            </div>

            <div className="flex flex-col gap-1">
              <Textarea
                name="message"
                maxLength={5000}
                value={formData.message}
                onChange={handleChange}
                onBlur={handleBlur}
                rows={4}
                placeholder={t.formMsg}
                required
                aria-invalid={Boolean(
                  touched.message && getFieldError("message", formData.message),
                )}
                className="min-h-[110px] resize-none"
              />
              {touched.message &&
                getFieldError("message", formData.message) && (
                  <span className="text-destructive text-xs px-1">
                    {getFieldError("message", formData.message)}
                  </span>
                )}
            </div>

            <div
              className={`text-right text-xs tabular-nums ${
                formData.message.length > 500
                  ? "text-destructive"
                  : "text-muted-foreground"
              }`}
            >
              {formData.message.length} / 500{" "}
              {lang === "id" ? "karakter" : "characters"}
            </div>

            <input
              type="text"
              name="subject_id"
              style={{ display: "none" }}
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />

            <Button
              type="submit"
              size="lg"
              loading={status === "loading"}
              disabled={status === "loading" || status === "success"}
              className="w-full"
            >
              <Send className="size-4" />
              <span>{status === "loading" ? "Mengirim..." : t.formBtn}</span>
            </Button>

            {status === "success" && (
              <motion.div
                initial={{ scale: 1.35, opacity: 0, rotate: -8 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={MOTION_SPRINGS.snappy}
              >
                <Alert variant="success" className="font-semibold">
                  <Stamp className="size-4 shrink-0" />
                  <span>SENT / VERIFIED - Pesan Anda telah diterima!</span>
                </Alert>
              </motion.div>
            )}
            {status === "error" && (
              <Alert variant="destructive" className="font-semibold">
                <span>{errorMessage}</span>
              </Alert>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
