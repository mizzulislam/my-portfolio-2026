import { auditLogger } from "../lib/auditLogger";
import React, { useState } from "react";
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
  const [replyText, setReplyText] = useState("");
  const [subjectText, setSubjectText] = useState(subject);
  const [isSending, setIsSending] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setSubjectText(subject);
    }
  }, [isOpen, subject]);

  const handleSend = async () => {
    if (!replyText.trim()) {
      toast.error("Pesan balasan tidak boleh kosong.");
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
          subject: subjectText,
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
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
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
                id="reply-subject"
                value={subjectText}
                onChange={(e) => setSubjectText(e.target.value)}
                placeholder="Subjek balasan..."
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="reply-body" required>
              Isi Balasan
            </FieldLabel>
            <Textarea
              id="reply-body"
              rows={6}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Tulis balasan Anda di sini..."
              className="min-h-[150px]"
            />
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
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
