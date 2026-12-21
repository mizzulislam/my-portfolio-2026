import { translations } from "../../constants";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { MESSAGE_MAX_LENGTH, type useContactForm } from "./useContact";

interface ContactFieldsProps {
  lang: "id" | "en";
  form: ReturnType<typeof useContactForm>;
}

export function ContactFields({ lang, form }: ContactFieldsProps) {
  const t = translations[lang];
  const id = lang === "id";
  const { formData, handleBlur, handleChange, messageError } = form;
  const shared = { required: true, onChange: handleChange, onBlur: handleBlur };
  const messageId = "postcard-message";
  const counterId = "postcard-count";

  function textField(
    name: "name" | "lastname" | "email" | "subject",
    label: string,
    autoComplete: string,
    placeholder: string,
    maxLength: number,
  ) {
    const fieldId = `postcard-${name}`;
    const error = form[`${name}Error`];
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        <label htmlFor={fieldId} className="text-xs font-medium text-foreground">{label}</label>
        <Input
          {...shared}
          id={fieldId}
          ref={form[`${name}Ref`]}
          type={name === "email" ? "email" : "text"}
          name={name}
          spellCheck={name === "email" ? false : undefined}
          autoComplete={autoComplete}
          maxLength={maxLength}
          value={formData[name]}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          className="h-11 scroll-mt-24 bg-card text-base sm:text-sm dark:bg-field-bg"
        />
        {error && (
          <p id={`${fieldId}-error`} role="alert" className="px-1 text-xs text-destructive">{error}</p>
        )}
        {name === "subject" && (
          <div className="postcard-topics" role="group" aria-label={id ? "Pilih topik cepat (opsional)" : "Quick topics (optional)"}>
            {form.topicOptions.map(topic => (
              <button
                key={topic}
                type="button"
                aria-pressed={formData.subject === topic}
                onClick={() => form.selectTopic(topic)}
              >
                {topic}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="contact-names grid grid-cols-1 gap-4 sm:grid-cols-2">
        {textField("name", t.formName, "given-name", id ? "contoh: Budi…" : "e.g. Alex…", 100)}
        {textField("lastname", t.formLastName, "family-name", id ? "contoh: Santoso…" : "e.g. Morgan…", 100)}
      </div>
      {textField("email", t.formEmail, "email", id ? "nama@perusahaan.com…" : "name@company.com…", 254)}
      {textField("subject", t.formSubject, "off", id
        ? "contoh: Konsultasi audit pajak / proyek web…"
        : "e.g. Tax compliance support / web build…", 180)}
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={messageId} className="text-xs font-medium text-foreground">
            {id ? "Pesan" : "Message"}
          </label>
          <span id={counterId} className="text-xs font-medium tabular-nums text-muted-foreground">
            {formData.message.length} / {MESSAGE_MAX_LENGTH}
          </span>
        </div>
        <Textarea
          {...shared}
          id={messageId}
          ref={form.messageRef}
          name="message"
          autoComplete="off"
          rows={4}
          maxLength={MESSAGE_MAX_LENGTH}
          value={formData.message}
          placeholder={id
            ? "Ceritakan kebutuhan, linimasa, atau konteks kolaborasi Anda…"
            : "Share your goals, timeline, or collaboration context…"}
          aria-invalid={!!messageError}
          aria-describedby={messageError ? `${counterId} ${messageId}-error` : counterId}
          className="min-h-[120px] scroll-mt-24 resize-y bg-card text-base sm:text-sm dark:bg-field-bg"
        />
        {messageError && (
          <p id={`${messageId}-error`} role="alert" className="px-1 text-xs text-destructive">{messageError}</p>
        )}
      </div>
      <input hidden name="subject_id" tabIndex={-1} autoComplete="off" value={form.honeypot}
        onChange={event => form.setHoneypot(event.target.value)} />
    </>
  );
}
