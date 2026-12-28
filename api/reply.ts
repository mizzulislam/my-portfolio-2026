import { Resend } from "resend";
import { z } from "zod";
import {
  applyCors,
  escapeHtml,
  replySchema,
  verifySupabaseAdmin,
  type ApiRequest,
  type ApiResponse,
} from "./_security.js";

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

    const timestamp = new Intl.DateTimeFormat("en-US", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date());

    const safeSubject = escapeHtml(validated.subject);
    const safeReplyHtml = escapeHtml(validated.replyText).replace(/\n/g, "<br>");

    const { data, error } = await resend.emails.send({
      from: "Muhammad Izzul Islam <admin@mizzulislam.site>",
      to: [validated.to],
      subject: `${validated.subject} \u200B`,
      headers: {
        "Message-ID": `<${Date.now()}@mizzulislam.site>`,
        "In-Reply-To": "",
        References: "",
      },
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              .container { font-family: sans-serif; background-color: #d1d5db; padding: 40px 20px; color: #ffffff; }
              .card { max-width: 600px; margin: 0 auto; background-color: #1e293b; border-radius: 24px; overflow: hidden; border: 1px solid #334155; }
              .header { background: linear-gradient(to bottom, #3b82f6, #1d4ed8); padding: 40px; text-align: center; }
              .logo { width: 120px; margin-bottom: 20px; }
              .content { padding: 40px; }
              .info-grid { display: table; width: 100%; margin-bottom: 30px; }
              .info-box { display: table-cell; background: #0f172a; border: 1px solid #334155; border-radius: 16px; padding: 15px; width: 48%; }
              .label { font-size: 10px; text-transform: uppercase; color: #94a3b8; letter-spacing: 1px; margin-bottom: 5px; }
              .value { font-size: 14px; font-weight: bold; color: #f8fafc; }
              .message-body { background: #0f172a; border-radius: 16px; padding: 25px; border: 1px solid #334155; line-height: 1.6; color: #cbd5e1; }
              .footer { padding: 20px; text-align: center; font-size: 12px; color: #64748b; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="card">
                <div class="header">
                  <img src="https://mizzulislam.site/assets/email-logo.png" alt="Logo" class="logo" />
                  <h1 style="margin:0; font-size: 28px;">New Message Reply</h1>
                  <p style="margin:10px 0 0; opacity: 0.8;">Muhammad Izzul Islam has responded to you</p>
                </div>
                <div class="content">
                  <div class="info-grid">
                    <div class="info-box">
                      <div class="label">Sender Name</div>
                      <div class="value">Muhammad Izzul Islam</div>
                    </div>
                    <div style="display: table-cell; width: 4%;"></div>
                    <div class="info-box">
                      <div class="label">Subject</div>
                      <div class="value">${safeSubject}</div>
                    </div>
                  </div>
                  <p style="font-size: 12px; color: #94a3b8; margin-bottom: 16px;">Sent: ${escapeHtml(timestamp)} WIB</p>
                  <div style="margin-top: 20px;">
                    <div class="label" style="margin-bottom: 10px;">Message Content</div>
                    <div class="message-body">${safeReplyHtml}</div>
                  </div>
                </div>
                <div class="footer">
                  <p>© ${new Date().getFullYear()} Muhammad Izzul Islam. All Rights Reserved.</p>
                  <p>This is an automated notification from Izzul's Portfolio.</p>
                </div>
              </div>
            </div>
          </body>
        </html>
      `,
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
