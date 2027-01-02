import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  Copy,
  ExternalLink,
  Mail,
  MessageSquareText,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Message } from "@/src/types/message";
import { PageHeader } from "@/src/components/shared/page-header";
import { StatusBadge } from "@/src/components/shared/status-badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Tooltip } from "@/src/components/ui/Tooltip";

interface MessageDetailProps {
  selectedMessage: Message;
  onDelete: (id: string) => void;
  onReply: () => void;
}

/** Detail view for an inbox message using equal-height Executive CMS cards. */
export default function MessageDetail({
  selectedMessage,
  onDelete,
  onReply,
}: MessageDetailProps) {
  const prefersReducedMotion = useReducedMotion();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const senderName =
    [selectedMessage.name, selectedMessage.lastname]
      .filter(Boolean)
      .join(" ")
      .trim() || "Pengirim";
  const senderInitial = senderName.charAt(0).toUpperCase();
  const subjectTitle = selectedMessage.subject?.trim() || "Pesan Tanpa Subjek";

  const formattedDate = useMemo(() => {
    const parsed = new Date(selectedMessage.created_at);
    if (Number.isNaN(parsed.getTime())) return selectedMessage.created_at;
    return `${new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(parsed)} WIB`;
  }, [selectedMessage.created_at]);

  const wordCount = useMemo(() => {
    const words = selectedMessage.message.trim().split(/\s+/).filter(Boolean);
    return words.length;
  }, [selectedMessage.message]);

  const mailtoHref = useMemo(() => {
    const subjectParam = encodeURIComponent(`Re: ${subjectTitle}`);
    return `mailto:${selectedMessage.email}?subject=${subjectParam}`;
  }, [selectedMessage.email, subjectTitle]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(selectedMessage.email);
      setCopiedEmail(true);
      toast.success("Alamat email disalin ke papan klip.");
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      toast.error("Gagal menyalin alamat email.");
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(selectedMessage.message);
      setCopiedMessage(true);
      toast.success("Isi pesan disalin ke papan klip.");
      window.setTimeout(() => setCopiedMessage(false), 1800);
    } catch {
      toast.error("Gagal menyalin isi pesan.");
    }
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
      className="flex flex-col gap-6"
    >
      <PageHeader
        title={subjectTitle}
        description={`Dari ${senderName} · ${formattedDate}`}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => onDelete(selectedMessage.id)}
              className="border-status-danger-border/70 bg-status-danger-bg/30 text-status-danger-fg hover:border-status-danger-border hover:bg-status-danger-bg hover:text-status-danger-fg"
            >
              <Trash2 className="size-4" />
              <span>Hapus</span>
            </Button>
            <Button type="button" onClick={onReply}>
              <Send className="size-4" />
              <span>Balas Pesan</span>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Message Reading Card */}
        <Card className="flex min-w-0 flex-col overflow-hidden lg:col-span-2">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border/70 px-6 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary"
              >
                <MessageSquareText className="size-4" />
              </div>
              <div className="min-w-0">
                <CardTitle className="truncate text-base">Isi Pesan</CardTitle>
                <CardDescription className="wrap-anywhere">
                  Pesan masuk melalui formulir kontak
                </CardDescription>
              </div>
            </div>
            <StatusBadge
              tone={selectedMessage.is_read ? "success" : "info"}
              label={selectedMessage.is_read ? "Sudah Dibaca" : "Belum Dibaca"}
            />
          </CardHeader>

          <CardContent className="flex-1 p-6 pt-6">
            <div className="max-w-[68ch] whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground sm:text-[15px] sm:leading-7">
              {selectedMessage.message}
            </div>
          </CardContent>

          <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/15 px-6 py-3.5 pt-3.5">
            <span className="text-xs text-muted-foreground tabular-nums">
              {wordCount} kata
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyMessage}
            >
              {copiedMessage ? (
                <Check className="size-3.5 text-status-success-fg" />
              ) : (
                <Copy className="size-3.5 text-primary" />
              )}
              <span>{copiedMessage ? "Teks Tersalin" : "Salin Isi Pesan"}</span>
            </Button>
          </CardFooter>
        </Card>

        {/* Sender & Metadata Inspector Card */}
        <Card className="flex min-w-0 flex-col overflow-hidden lg:col-span-1">
          <CardHeader className="border-b border-border/70 px-6 py-4">
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 font-display text-base font-bold text-primary"
              >
                {senderInitial}
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle className="wrap-anywhere text-base">{senderName}</CardTitle>
                <CardDescription className="wrap-anywhere">
                  Pengirim Formulir Kontak
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex-1 divide-y divide-border/70 p-0 pt-0">
            <div className="px-6 py-3.5">
              <p className="text-[11px] font-medium text-muted-foreground">
                Email
              </p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <a
                  href={`mailto:${selectedMessage.email}`}
                  className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  <Mail className="size-3.5 shrink-0" />
                  <span className="min-w-0 wrap-anywhere">{selectedMessage.email}</span>
                </a>
                <Tooltip
                  label={copiedEmail ? "Email tersalin" : "Salin email"}
                  side="top"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="table-action"
                    onClick={handleCopyEmail}
                    aria-label="Salin alamat email pengirim"
                    className="size-7 text-muted-foreground hover:text-foreground"
                  >
                    {copiedEmail ? (
                      <Check className="size-3.5 text-status-success-fg" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </Button>
                </Tooltip>
              </div>
            </div>

            <div className="px-6 py-3.5">
              <p className="text-[11px] font-medium text-muted-foreground">
                Subjek
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {subjectTitle}
              </p>
            </div>

            <div className="px-6 py-3.5">
              <p className="text-[11px] font-medium text-muted-foreground">
                Waktu Diterima
              </p>
              <p className="mt-1 text-sm text-foreground tabular-nums">
                {formattedDate}
              </p>
            </div>
          </CardContent>

          <CardFooter className="border-t border-border/70 bg-muted/15 px-6 py-3.5 pt-3.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              asChild
              className="w-full justify-between"
            >
              <a href={mailtoHref}>
                <span className="inline-flex items-center gap-2">
                  <Mail className="size-4 text-primary" />
                  <span>Buka di Aplikasi Email</span>
                </span>
                <ExternalLink className="size-3.5 text-muted-foreground" />
              </a>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </motion.div>
  );
}
