import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { z } from "zod";
import { applyCors, contactSchema, escapeHtml } from "./api/_security";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3001;

  app.use(express.json({ limit: "64kb" }));

  app.post("/api/contact", async (req, res) => {
    if (!applyCors(req, res)) return;

    try {
      const validated = contactSchema.parse(req.body);
      const safeName = escapeHtml(validated.name);
      const safeLastName = escapeHtml(validated.lastName);
      const safeEmail = escapeHtml(validated.email);
      const safeMessage = escapeHtml(validated.message).replace(/\n/g, "<br>");

      if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        return res.status(500).json({
          error: "Layanan kontak sedang tidak tersedia.",
        });
      }

      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: parseInt(process.env.SMTP_PORT || "587", 10),
        secure: process.env.SMTP_SECURE === "true",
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
        replyTo: validated.email,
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
                        <p>${safeMessage}</p>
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
      console.error("Error sending email:", error);
      return res.status(500).json({
        error: "Gagal mengirim pesan. Silakan coba lagi nanti.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
