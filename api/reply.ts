import { Resend } from "resend";
import { z } from "zod";
import {
  applyCors,
  replySchema,
  verifySupabaseAdmin,
  type ApiRequest,
  type ApiResponse,
} from "./_security.js";
import {
  renderReplyEmailHtml,
  renderReplyEmailText,
} from "./_replyEmailTemplate.js";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!applyCors(req, res)) return;

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Metode tidak diizinkan." });
  }

  const adminUser = await verifySupabaseAdmin(req);
  if (!adminUser) {
    return res.status(401).json({ error: "Autentikasi admin diperlukan." });
  }

  try {
    const validated = replySchema.parse(req.body);

    if (!process.env.RESEND_API_KEY) {
      return res.status(500).json({
        error: "Konfigurasi layanan email belum tersedia.",
      });
    }
    const resend = new Resend(process.env.RESEND_API_KEY);

    const timestamp = new Intl.DateTimeFormat("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date());

    const html = renderReplyEmailHtml({
      recipientEmail: validated.to,
      subject: validated.subject,
      replyText: validated.replyText,
      timestamp,
    });
    const text = renderReplyEmailText({
      subject: validated.subject,
      replyText: validated.replyText,
      timestamp,
    });

    const { data, error } = await resend.emails.send({
      from: "Muhammad Izzul Islam <admin@mizzulislam.site>",
      to: [validated.to],
      subject: `${validated.subject} \u200B`,
      headers: {
        "Message-ID": `<${Date.now()}@mizzulislam.site>`,
        "In-Reply-To": "",
        References: "",
      },
      html,
      text,
    });

    if (error || !data?.id) {
      console.error("admin_reply", { status: "unconfirmed" });
      return res.status(502).json({
        success: false,
        error: "Gagal mengirim email balasan melalui layanan mailer.",
      });
    }

    console.info("admin_reply", { status: "accepted", id: data.id });
    return res.status(200).json({ success: true, status: "accepted", data: { id: data.id } });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: error.issues[0]?.message || "Input balasan tidak valid.",
      });
    }

    console.error("admin_reply", { status: "unconfirmed" });
    return res.status(500).json({
      error: "Terjadi kesalahan saat mengirim balasan.",
    });
  }
}
