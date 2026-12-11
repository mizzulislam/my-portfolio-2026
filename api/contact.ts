import nodemailer from "nodemailer";
import { z } from "zod";
import { applyCors, contactSchema, escapeHtml, type ApiRequest, type ApiResponse } from "./_security";

export default async function handler(
  req: ApiRequest,
  res: ApiResponse,
) {
  if (!applyCors(req, res)) return;

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const validatedData = contactSchema.parse(req.body);
    const safeName = escapeHtml(validatedData.name);
    const safeLastName = escapeHtml(validatedData.lastName);
    const safeEmail = escapeHtml(validatedData.email);
    const safeMessage = escapeHtml(validatedData.message);

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(500).json({
        error: "Layanan kontak sedang tidak tersedia.",
      });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587", 10),
      secure: process.env.SMTP_SECURE === "true",
      disableFileAccess: true,
      disableUrlAccess: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const syncTimeStr = new Date().toLocaleString("en-US", {
      timeZone: "Asia/Jakarta",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    const mailOptions = {
      from: `"Izzul's Portfolio" <${process.env.SMTP_USER}>`,
      replyTo: validatedData.email,
      to: process.env.CONTACT_RECIPIENT_EMAIL || "mizzulislam.id@gmail.com",
      subject: `New Connection: Message from ${safeName} ${safeLastName}`.trim(),
      html: `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="utf-8">
          <style>
            body { margin: 0; padding: 0; background-color: #020617; font-family: sans-serif; }
          </style>
        </head>
        <body>
          <table width="100%" style="background-color: #e6e7f0; padding: 20px;">
            <tr>
              <td align="center">
                <table width="100%" style="max-width: 600px; background-color: #0f172a; border-radius: 20px; overflow: hidden; color: #ffffff;">
                  <tr>
                    <td style="padding: 40px; background: linear-gradient(135deg, #1e3a8a, #3b82f6);">
                      <h1 style="margin: 0;">New Message</h1>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 30px;">
                      <p><strong>From:</strong> ${safeName} ${safeLastName}</p>
                      <p><strong>Email:</strong> ${safeEmail}</p>
                      <p><strong>Time:</strong> ${escapeHtml(syncTimeStr)}</p>
                      <hr style="border: 0; border-top: 1px solid #1e293b; margin: 20px 0;">
                      <p style="white-space: pre-wrap;">${safeMessage}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    };

    await transporter.sendMail(mailOptions);
    return res.status(200).json({ message: "Email sent successfully!" });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: error.issues[0]?.message || "Input tidak valid.",
      });
    }

    console.error("Contact API Error:", error);
    return res.status(500).json({
      error: "Gagal mengirim pesan. Silakan coba lagi nanti.",
    });
  }
}
