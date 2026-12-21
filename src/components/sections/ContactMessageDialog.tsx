import { useEffect, useRef } from "react";
import { CircleCheck, Loader2, MailOpen, Send, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../ui/dialog";
import { ContactFields } from "./ContactFields";
import type { ContactContent } from "../../types/portfolioContent";
import { useContactForm, type ContactText } from "./useContact";

interface ContactMessageDialogProps {
  lang: "id" | "en";
  content: ContactContent;
  copy: ContactText;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ContactMessageDialog({ lang, open, onOpenChange, content, copy }: ContactMessageDialogProps) {
  const id = lang === "id";
  const title = copy.formTitle || (id ? "Tulis pesan" : "Write a message");
  const form = useContactForm(lang, content);
  const { nameRef, status, setStatus, submitError, handleSubmit } = form;
  const sending = status === "loading";
  const sent = status === "success";
  const composingAgain = useRef(false);
  const done = useRef<HTMLButtonElement>(null);
  const failure = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (sent) done.current?.focus();
    if (composingAgain.current && !sent) {
      composingAgain.current = false;
      nameRef.current?.focus();
    }
    if (submitError) failure.current?.scrollIntoView({ block: "nearest" });
  }, [sent, submitError, nameRef]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {copy.write && <DialogTrigger className="postcard-button glow-border-control" data-primary>
        <span>{copy.write}</span> <Send aria-hidden="true" />
        <span className="glow-border-stroke" aria-hidden="true" />
      </DialogTrigger>}
      <DialogContent
        lang={lang}
        data-lenis-prevent
        overlayClassName="z-[1000]"
        className="postcard-compose z-[1001] max-w-[39rem] gap-0 overflow-hidden bg-card p-0 sm:p-0"
        onCloseAutoFocus={() => { if (sent) setStatus("idle"); }}
        onOpenAutoFocus={event => {
          if (sent || !nameRef.current) return;
          event.preventDefault();
          nameRef.current.focus({ preventScroll: true });
        }}
      >
        <header className="postcard-compose-header">
          <div aria-hidden="true" className="contact-airmail-trim" />
          <DialogTitle className="flex items-center gap-3 font-display font-semibold tracking-tight">
            <MailOpen aria-hidden="true" className="text-accent-foreground" size={23} strokeWidth={1.7} />
            {title}
          </DialogTitle>
          <DialogClose className="postcard-close" aria-label={id ? "Tutup formulir" : "Close form"}>
            <X aria-hidden="true" size={20} />
          </DialogClose>
          <DialogDescription className="sr-only">
            {id ? "Isi nama depan, nama belakang, email, subjek, dan pesan Anda."
              : "Enter your first name, last name, email, subject and message."}
          </DialogDescription>
        </header>

        {sent ? (
          <>
            <p role="status" className="flex items-center gap-3 px-6 py-8 text-emerald-700 dark:text-emerald-300">
              <CircleCheck aria-hidden="true" className="shrink-0" />
              {copy.success || (id ? "Pesan terkirim." : "Message sent.")}
            </p>
            <footer className="postcard-compose-footer">
              {copy.again && <button type="button" className="postcard-button glow-border-control"
                onClick={() => {
                  composingAgain.current = true;
                  setStatus("idle");
                }}>
                {copy.again}
                <span className="glow-border-stroke" aria-hidden="true" />
              </button>}
              <DialogClose ref={done} className="postcard-button" data-primary>
                {copy.done || (id ? "Selesai" : "Done")}
              </DialogClose>
            </footer>
          </>
        ) : (
          <form noValidate onSubmit={handleSubmit}>
            <div className="postcard-compose-body">
              <fieldset disabled={sending}>
                <ContactFields lang={lang} form={form} copy={copy} />
              </fieldset>
              {submitError && <p className="mt-3" role="alert" ref={failure}>{submitError}</p>}
            </div>
            <footer className="postcard-compose-footer">
              <span className="mr-auto hidden text-xs text-muted-foreground sm:block">
                {copy.required}
              </span>
              {copy.cancel && <DialogClose type="button" className="postcard-button glow-border-control">
                {copy.cancel}
                <span className="glow-border-stroke" aria-hidden="true" />
              </DialogClose>}
              <button type="submit" className="postcard-button glow-border-control" data-primary
                disabled={sending} aria-busy={sending}>
                {sending ? copy.sending : copy.submit || (id ? "Kirim pesan" : "Send message")}
                {sending ? <Loader2 aria-hidden="true" className="motion-safe:animate-spin" /> : <Send aria-hidden="true" />}
                <span className="glow-border-stroke" aria-hidden="true" />
              </button>
            </footer>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
