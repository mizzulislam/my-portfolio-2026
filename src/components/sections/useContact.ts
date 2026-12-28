import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { whatsappNumber, type ContactContent, type Localized } from "../../types/portfolioContent";
import type { SiteSettings } from "../../types/siteSettings";
import { contactEmail, contactLimits, contactMinimum, normalizeContact, type ContactField } from "../../lib/contactContract";

type Language = "id" | "en";
type FieldName = ContactField;

export const MESSAGE_MAX_LENGTH = contactLimits.message;
export type ContactText = Localized<ContactContent["text"]>;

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

  const emailAddress = site.email.trim();
  const number = whatsappNumber(site.whatsapp_number);
  const whatsapp = {
    href: number ? "https://wa.me/" + number : "",
    display: site.whatsapp_number.trim().startsWith("+") ? site.whatsapp_number.trim() : "+" + number,
  };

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

export function useContactForm(lang: Language, content: ContactContent) {
  const [formData, setFormData] = useState({
    name: "",
    lastname: "",
    email: "",
    subject: "",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [honeypot, setHoneypot] = useState("");
  const submission = useRef<{ body: string; id: string } | null>(null);
  const sending = useRef(false);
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
  const topicOptions = [...new Set(content.topics.map(topic => topic.label[lang].trim()).filter(Boolean))];

  const getFieldError = (field: FieldName, value: string): string => {
    const trimmed = value.trim();
    if (trimmed.length > contactLimits[field]) return lang === "id" ? "Isian terlalu panjang." : "This field is too long.";
    const tooShort = Array.from(trimmed).length < contactMinimum[field];
    if (field === "name" && tooShort) {
      return lang === "id" ? "Tulis nama depan minimal 2 karakter." : "Enter at least 2 characters for your first name.";
    }
    if (field === "lastname" && tooShort) {
      return lang === "id" ? "Masukkan nama belakang Anda." : "Enter your last name.";
    }
    if (field === "email") {
      if (trimmed === "") {
        return lang === "id"
          ? "Masukkan alamat email agar saya dapat membalas."
          : "Enter an email address so I can reply.";
      }
      if (!contactEmail.test(trimmed)) {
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
      if (tooShort) {
        return lang === "id"
          ? "Subjek minimal terdiri dari 3 karakter."
          : "Subject must be at least 3 characters.";
      }
    }
    if (field === "message" && tooShort) {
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
    if (sending.current || status === "loading" || status === "success") return;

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

    sending.current = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const fields = normalizeContact(formData);
      const body = JSON.stringify(fields);
      if (submission.current?.body !== body) submission.current = { body, id: crypto.randomUUID() };
      const requestId = submission.current.id;
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, requestId, website: honeypot }),
        signal: controller.signal,
      });
      if (response.status === 429) {
        setStatus("error");
        setSubmitError(lang === "id" ? "Batas pengiriman tercapai. Coba lagi dalam 10 menit." : "Submission limit reached. Try again in 10 minutes.");
        return;
      }
      if (!response.ok || (await response.json())?.id !== requestId) throw new Error("Unconfirmed submission");
      submission.current = null;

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
      const fallbackMsg = content.text.failure[lang].trim() ||
        (lang === "id" ? "Pesan gagal terkirim." : "Message could not be sent.");
      setStatus("error");
      setSubmitError(fallbackMsg);
    } finally {
      window.clearTimeout(timeout);
      sending.current = false;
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
