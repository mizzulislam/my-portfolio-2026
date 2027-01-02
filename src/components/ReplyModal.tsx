import { auditLogger } from "../lib/auditLogger";
import { useDialogFocus } from "./shared/useDialogFocus";
import { confirmDiscard, useDraftWarning } from "./admin/useDraftGuard";
import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Field, FieldGroup, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

interface ReplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipientEmail: string;
  subject: string;
  onSuccess: () => void;
}

export const ReplyModal = ({
  isOpen,
  onClose,
  recipientEmail,
  subject,
  onSuccess,
}: ReplyModalProps) => {
  const focus = useDialogFocus();
  const [replyText, setReplyText] = useState("");
  const [subjectText, setSubjectText] = useState(subject);
  const [isSending, setIsSending] = useState(false);

  const [invalid, setInvalid] = useState<"subject" | "body" | null>(null);
  const dirty = replyText !== "" || subjectText !== subject;
  useDraftWarning(isOpen && (dirty || isSending));
  const requestClose = () => {
    if (!isSending && confirmDiscard(dirty)) onClose();
  };

  const handleSend = async () => {
    if (isSending) return;
    const missing = !subjectText.trim() ? "subject" : !replyText.trim() ? "body" : null;
    setInvalid(missing);
    if (missing) {
      document.getElementById("reply-" + missing)?.focus();
      return;
    }
    setIsSending(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        toast.error("Sesi admin tidak ditemukan. Silakan login ulang.");
        return;
      }

      const response = await fetch("/api/reply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          to: recipientEmail,
          subject: subjectText.trim(),
          replyText,
        }),
      });

      const responseData = await response.json();

      if (response.ok && responseData.data?.id) {
        auditLogger.log("Reply Accepted", "messages", `Balasan diterima penyedia email. ID ${responseData.data.id}`);
        toast.success("Balasan diterima penyedia email.");
        setReplyText("");
        onSuccess();
        onClose();
      } else {
        auditLogger.log("Reply Unconfirmed", "messages", `Balasan belum terkonfirmasi. HTTP ${response.status}`, "error");
        toast.error(responseData.error || "Gagal mengirim email balasan.");
      }
    } catch {
      auditLogger.log("Reply Unconfirmed", "messages", "Koneksi gagal. Periksa status sebelum mengirim ulang.", "warning");
      toast.error("Terjadi kesalahan koneksi ke server.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && requestClose()}>
      <DialogContent {...focus} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Balas Pesan</DialogTitle>
        </DialogHeader>

        <FieldGroup>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="reply-to">Penerima</FieldLabel>
              <Input id="reply-to" value={recipientEmail} disabled />
            </Field>
            <Field>
              <FieldLabel htmlFor="reply-subject" required>
                Subjek
              </FieldLabel>
              <Input
                id="reply-subject" required disabled={isSending}
                aria-invalid={invalid === "subject"} aria-describedby={invalid === "subject" ? "reply-subject-error" : undefined}
                value={subjectText}
                onChange={(e) => { setSubjectText(e.target.value); if (invalid === "subject") setInvalid(null); }}
                placeholder="Subjek balasan..."
              />
              {invalid === "subject" && <p id="reply-subject-error" role="alert" className="text-sm text-destructive">Masukkan subjek balasan.</p>}
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="reply-body" required>
              Isi Balasan
            </FieldLabel>
            <Textarea
              id="reply-body" required disabled={isSending}
                aria-invalid={invalid === "body"} aria-describedby={invalid === "body" ? "reply-body-error" : undefined}
              rows={6}
              value={replyText}
              onChange={(e) => { setReplyText(e.target.value); if (invalid === "body") setInvalid(null); }}
              placeholder="Tulis balasan Anda di sini..."
              className="min-h-[150px]"
            />
              {invalid === "body" && <p id="reply-body-error" role="alert" className="text-sm text-destructive">Tulis isi balasan.</p>}
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={requestClose}
            disabled={isSending}
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={handleSend}
            loading={isSending}
            disabled={isSending}
          >
            <Send className="size-4" />
            Kirim Balasan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
