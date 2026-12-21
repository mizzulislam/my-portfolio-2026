import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "../../types/siteSettings";
import { supabase } from "../../lib/supabase";

type Language = "id" | "en";
type FieldName = "name" | "lastname" | "email" | "subject" | "message";

export const MESSAGE_MAX_LENGTH = 1000;
const FALLBACK_WHATSAPP_DISPLAY = "+62 878-0256-8095";
const FALLBACK_WHATSAPP_DIGITS = "6287802568095";

function formatWhatsappLink(raw?: string) {
  const cleaned = raw?.trim() || "";
  const digits = cleaned.replace(/\D/g, "");
  // Keep real portfolio contact when settings still hold the schema's dummy sample number.
  if (!digits || digits === "6281234567890") {
    return {
      display: FALLBACK_WHATSAPP_DISPLAY,
      href: `https://wa.me/${FALLBACK_WHATSAPP_DIGITS}`,
    };
  }
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return {
    display: cleaned.startsWith("+") ? cleaned : `+${normalized}`,
    href: `https://wa.me/${normalized}`,
  };
}

/**
 * Copies text to clipboard using Clipboard API with a hidden textarea fallback.
 */
async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback if Clipboard API is blocked.
    }
  }
  try {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    helper.style.pointerEvents = "none";
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(helper);
    return ok;
  } catch {
    return false;
  }
}

export function useContactChannels(lang: Language, site: SiteSettings) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const copyTimerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
  }, []);

  const emailAddress = site.email?.trim() || DEFAULT_SITE_SETTINGS.email;
  const whatsapp = formatWhatsappLink(site.whatsapp_number);

  const handleCopyEmail = async () => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    const copied = await copyTextToClipboard(emailAddress);
    if (copied) {
      setCopyStatus("copied");
      toast.success(
        lang === "id" ? "Alamat email berhasil disalin ke clipboard" : "Email address copied to clipboard",
        { description: emailAddress },
      );
      copyTimerRef.current = window.setTimeout(() => setCopyStatus("idle"), 2000);
    } else {
      setCopyStatus("error");
      toast.error(
        lang === "id" ? "Gagal menyalin email otomatis" : "Couldn't copy email automatically",
        { description: emailAddress },
      );
    }
  };

  return { emailAddress, whatsapp, copyStatus, handleCopyEmail };
}

export function useContactForm(lang: Language) {
  const [formData, setFormData] = useState({
    name: "",
    lastname: "",
    email: "",
    subject: "",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [honeypot, setHoneypot] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [touched, setTouched] = useState<Record<FieldName, boolean>>({
    name: false,
    lastname: false,
    email: false,
    subject: false,
    message: false,
  });

  const nameRef = useRef<HTMLInputElement>(null);
  const lastnameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const topicOptions =
    lang === "id"
      ? ["FAT & Perpajakan", "Sistem Web", "Proyek Kreatif", "Diskusi Umum"]
      : ["FAT & Taxation", "Web Engineering", "Creative Project", "General Inquiry"];

  const getFieldError = (field: FieldName, value: string): string => {
    const trimmed = value.trim();
    if (field === "name" && trimmed.length < 2) {
      return lang === "id" ? "Tulis nama depan minimal 2 karakter." : "Enter at least 2 characters for your first name.";
    }
    if (field === "lastname" && trimmed === "") {
      return lang === "id" ? "Masukkan nama belakang Anda." : "Enter your last name.";
    }
    if (field === "email") {
      if (trimmed === "") {
        return lang === "id"
          ? "Masukkan alamat email agar saya dapat membalas."
          : "Enter an email address so I can reply.";
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return lang === "id"
          ? "Gunakan format email valid (contoh: nama@domain.com)."
          : "Use a valid email format (example: name@domain.com).";
      }
    }
    if (field === "subject") {
      if (trimmed === "") {
        return lang === "id"
          ? "Tulis subjek pesan Anda."
          : "Enter a subject for your message.";
      }
      if (trimmed.length < 3) {
        return lang === "id"
          ? "Subjek minimal terdiri dari 3 karakter."
          : "Subject must be at least 3 characters.";
      }
    }
    if (field === "message" && trimmed.length < 10) {
      return lang === "id"
        ? "Tulis pesan minimal 10 karakter agar konteksnya jelas."
        : "Write at least 10 characters so I can understand your inquiry.";
    }
    return "";
  };

  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    if (!e.target.value || status === "loading" || status === "success") return;
    const field = e.target.name as FieldName;
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const updateField = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (status === "error") {
      setStatus("idle");
      setSubmitError("");
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateField(event.target.name, event.target.value);
  };

  const selectTopic = (topic: string) => {
    updateField("subject", formData.subject === topic ? "" : topic);
    setTouched(prev => ({ ...prev, subject: false }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "loading" || status === "success") return;

    if (honeypot !== "") {
      setStatus("success");
      return;
    }

    setTouched({
      name: true,
      lastname: true,
      email: true,
      subject: true,
      message: true,
    });

    const orderedChecks: Array<{
      field: FieldName;
      error: string;
      ref: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
    }> = [
      { field: "name", error: getFieldError("name", formData.name), ref: nameRef },
      {
        field: "lastname",
        error: getFieldError("lastname", formData.lastname),
        ref: lastnameRef,
      },
      { field: "email", error: getFieldError("email", formData.email), ref: emailRef },
      {
        field: "subject",
        error: getFieldError("subject", formData.subject),
        ref: subjectRef,
      },
      {
        field: "message",
        error: getFieldError("message", formData.message),
        ref: messageRef,
      },
    ];

    const firstInvalid = orderedChecks.find((item) => item.error !== "");
    if (firstInvalid) {
      firstInvalid.ref.current?.focus();
      return;
    }

    setStatus("loading");
    setSubmitError("");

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

      if (error) throw error;

      setStatus("success");
      setFormData({ name: "", lastname: "", email: "", subject: "", message: "" });
      setTouched({
        name: false,
        lastname: false,
        email: false,
        subject: false,
        message: false,
      });
    } catch {
      const fallbackMsg =
        lang === "id"
          ? "Pesan gagal terkirim. Periksa koneksi Anda lalu coba lagi, atau hubungi langsung lewat email/WhatsApp."
          : "Message could not be sent. Check your connection and try again, or reach out directly via email or WhatsApp.";
      setStatus("error");
      setSubmitError(fallbackMsg);
    }
  };

  const nameError = touched.name ? getFieldError("name", formData.name) : "";
  const lastnameError = touched.lastname ? getFieldError("lastname", formData.lastname) : "";
  const emailError = touched.email ? getFieldError("email", formData.email) : "";
  const subjectError = touched.subject ? getFieldError("subject", formData.subject) : "";
  const messageError = touched.message ? getFieldError("message", formData.message) : "";

  return {
    formData, status, setStatus, submitError, honeypot, setHoneypot, selectTopic,
    nameRef, lastnameRef, emailRef, subjectRef, messageRef, topicOptions,
    nameError, lastnameError, emailError, subjectError, messageError, handleBlur, handleChange, handleSubmit,
  };
}
