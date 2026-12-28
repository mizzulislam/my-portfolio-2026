import { escapeHtml } from "./_security.js";

export interface ReplyEmailTemplateInput {
  recipientEmail: string;
  subject: string;
  replyText: string;
  timestamp: string;
  year?: number;
}

const SITE_ORIGIN = "https://mizzulislam.site";
const LOGO_URL = `${SITE_ORIGIN}/assets/email-logo-2z.png`;

function formatWibTimestamp(timestamp: string): string {
  const trimmed = timestamp.trim();
  return /\bWIB$/i.test(trimmed) ? trimmed : `${trimmed} WIB`;
}

function renderReplyParagraphsHtml(replyText: string): string {
  const blocks = replyText
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0) {
    return `<p style="margin: 0; font-size: 15px; line-height: 1.7; color: #0F172A;">-</p>`;
  }

  return blocks
    .map((block, index) => {
      const marginBottom = index === blocks.length - 1 ? "0" : "12px";
      const safeHtml = escapeHtml(block).replace(/\r?\n/g, "<br />");
      return `<p style="margin: 0 0 ${marginBottom}; font-size: 15px; line-height: 1.7; color: #0F172A;">${safeHtml}</p>`;
    })
    .join("");
}

const SOCIAL_LINKS = [
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/mizzulislam",
    icon: `${SITE_ORIGIN}/assets/email-icons/linkedin.png`,
  },
  {
    label: "GitHub",
    href: "https://github.com/mizzulislam",
    icon: `${SITE_ORIGIN}/assets/email-icons/github.png`,
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/m.izulislm/",
    icon: `${SITE_ORIGIN}/assets/email-icons/instagram.png`,
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@izzulzul8749",
    icon: `${SITE_ORIGIN}/assets/email-icons/youtube.png`,
  },
  {
    label: "Portofolio",
    href: SITE_ORIGIN,
    icon: `${SITE_ORIGIN}/assets/email-icons/globe.png`,
  },
] as const;

const FOOTER_LINK_GROUPS = [
  {
    heading: "LAMAN",
    links: [
      { label: "Tentang", href: `${SITE_ORIGIN}/#mode-showcase` },
      { label: "Proyek", href: `${SITE_ORIGIN}/#my-projects` },
      { label: "Sertifikasi", href: `${SITE_ORIGIN}/#certifications` },
      { label: "Profil Lengkap", href: `${SITE_ORIGIN}/about-me` },
    ],
  },
  {
    heading: "KONTAK & ARSIP",
    links: [
      { label: "Arsip Sertifikat", href: `${SITE_ORIGIN}/certifications` },
      { label: "Unduh CV (PDF)", href: `${SITE_ORIGIN}/CV-Muhammad-Izzul-Islam.pdf` },
      { label: "WhatsApp", href: "https://wa.me/6287802568095" },
      { label: "Email", href: "mailto:mizzulislam.id@gmail.com" },
    ],
  },
] as const;

export function renderReplyEmailHtml({
  recipientEmail,
  subject,
  replyText,
  timestamp,
  year = new Date().getFullYear(),
}: ReplyEmailTemplateInput): string {
  const safeSubject = escapeHtml(subject);
  const replyParagraphsHtml = renderReplyParagraphsHtml(replyText);
  const safeTimestamp = escapeHtml(formatWibTimestamp(timestamp));
  const safeRecipient = escapeHtml(recipientEmail);
  const previewText = escapeHtml(replyText.replace(/\s+/g, " ").trim().slice(0, 120));

  const socialButtonsHtml = SOCIAL_LINKS.map(
    (item) => `
      <td align="center" valign="middle" style="padding-right: 8px;">
        <a
          href="${item.href}"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="${item.label}"
          title="${item.label}"
          style="display: inline-block; width: 34px; height: 34px; line-height: 34px; text-align: center; border-radius: 9999px; background-color: rgba(255, 255, 255, 0.08); border: 1px solid rgba(148, 163, 184, 0.28); text-decoration: none;"
        >
          <img
            src="${item.icon}"
            alt="${item.label}"
            width="16"
            height="16"
            style="display: inline-block; vertical-align: middle; width: 16px; height: 16px; border: 0;"
          />
        </a>
      </td>
    `,
  ).join("");

  const footerLinkGroupsHtml = FOOTER_LINK_GROUPS.map(
    (group) => `
      <td valign="top" width="50%" style="padding: 0 10px 0 0;">
        <p style="margin: 0 0 10px; font-size: 10.5px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #60A5FA;">
          ${group.heading}
        </p>
        ${group.links
          .map(
            (link) => `
          <p style="margin: 0 0 7px; font-size: 12.5px; line-height: 1.4;">
            <a href="${link.href}" target="_blank" rel="noopener noreferrer" style="color: #E2E8F0; text-decoration: none; font-weight: 500;">
              ${link.label}
            </a>
          </p>
        `,
          )
          .join("")}
      </td>
    `,
  ).join("");

  return `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${safeSubject}</title>
    <style>
      body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
      table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
      img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
      @media only screen and (max-width: 620px) {
        .email-shell { padding: 20px 12px !important; }
        .card-pad { padding: 24px 20px !important; }
        .header-pad { padding: 18px 20px !important; }
        .header-badge-wrap { display: none !important; }
        .footer-pad { padding: 24px 20px 20px !important; }
        .footer-split { display: block !important; width: 100% !important; padding-right: 0 !important; }
        .footer-links-wrap { padding-top: 22px !important; }
        .stack-cell { display: block !important; width: 100% !important; text-align: left !important; }
        .stack-top-gap { padding-top: 8px !important; }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: #F0F1F3; font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0F172A;">
    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0; max-width: 0; opacity: 0; overflow: hidden; mso-hide: all;">
      ${previewText}
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F0F1F3;">
      <tr>
        <td align="center" class="email-shell" style="padding: 36px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; width: 100%; margin: 0 auto;">

            <!-- 1. Floating Brand Header Card (from Gambar 2) -->
            <tr>
              <td
                class="header-pad"
                style="border-radius: 16px; background-color: #1D4ED8; background-image: linear-gradient(115deg, #091A31 0%, #1D4ED8 46%, #60A5FA 78%, #EFF6FF 100%); padding: 22px 26px;"
              >
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td valign="middle" align="left">
                      <a href="${SITE_ORIGIN}" target="_blank" rel="noopener noreferrer" style="text-decoration: none; display: inline-block;">
                        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                          <tr>
                            <td valign="middle">
                              <img
                                src="${LOGO_URL}"
                                alt="Portofolionya Izzul"
                                width="53"
                                height="28"
                                style="display: block; width: 53px; height: 28px;"
                              />
                            </td>
                            <td valign="middle" style="padding-left: 11px;">
                              <span style="font-size: 14px; font-weight: 700; letter-spacing: -0.02em; color: #FFFFFF; white-space: nowrap;">
                                Portofolionya Izzul
                              </span>
                            </td>
                          </tr>
                        </table>
                      </a>
                    </td>
                    <td class="header-badge-wrap" valign="middle" align="right">
                      <span style="display: inline-block; padding: 6px 14px; border-radius: 9999px; background-color: #1E293B; color: #F8FAFC; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; white-space: nowrap;">
                        Balasan Pesan
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr><td height="14" style="font-size: 0; line-height: 0;">&nbsp;</td></tr>

            <!-- 2. Main Editorial White Card (from Gambar 2) -->
            <tr>
              <td
                class="card-pad"
                style="background-color: #FFFFFF; border: 1px solid #D8DCE3; border-radius: 16px; padding: 32px 28px;"
              >
                <h1 style="margin: 0 0 12px; font-size: 22px; font-weight: 700; line-height: 1.3; letter-spacing: -0.02em; color: #0F172A;">
                  ${safeSubject}
                </h1>
                <p style="margin: 0 0 22px; font-size: 14px; line-height: 1.65; color: #475569;">
                  Halo, terima kasih sudah menghubungi melalui formulir kontak web portofolio. Berikut balasan dari <strong style="color: #0F172A; font-weight: 600;">Muhammad Izzul Islam</strong> terkait pesan Anda:
                </p>

                <!-- Reply Content Box -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 20px;">
                  <tr>
                    <td style="background-color: #F4F6F9; border: 1px solid #D8DCE3; border-left: 3px solid #2563EB; border-radius: 12px; padding: 18px 20px;">
                      ${replyParagraphsHtml}
                    </td>
                  </tr>
                </table>

                <p style="margin: 0 0 22px; font-size: 12px; line-height: 1.6; color: #64748B;">
                  Dikirim pada ${safeTimestamp} · Anda dapat membalas langsung email ini atau mengunjungi
                  <a href="${SITE_ORIGIN}/#contact" target="_blank" rel="noopener noreferrer" style="color: #2563EB; text-decoration: underline; font-weight: 500;">halaman kontak portofolio</a>.
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="border-top: 1px solid #E4E7EC; padding-top: 18px;">
                      <p style="margin: 0 0 4px; font-size: 13px; color: #475569;">Hormat saya,</p>
                      <p style="margin: 0 0 2px; font-size: 15px; font-weight: 700; color: #0F172A; letter-spacing: -0.01em;">
                        Muhammad Izzul Islam
                      </p>
                      <p style="margin: 0; font-size: 12px; color: #64748B;">
                        FAT &amp; AI Enthusiast · Web Engineering
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr><td height="14" style="font-size: 0; line-height: 0;">&nbsp;</td></tr>

            <!-- 3. Midnight Portfolio Footer Dock (from Gambar 1) -->
            <tr>
              <td
                class="footer-pad"
                style="border-radius: 16px; background-color: #050E21; background-image: linear-gradient(160deg, #06132B 0%, #020617 100%); padding: 26px 28px 22px;"
              >
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td class="footer-split" valign="top" width="54%" style="padding-right: 24px;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td valign="middle">
                            <img
                              src="${LOGO_URL}"
                              alt="Portofolionya Izzul"
                              width="42"
                              height="22"
                              style="display: block; width: 42px; height: 22px;"
                            />
                          </td>
                          <td valign="middle" style="padding-left: 10px;">
                            <span style="font-size: 13.5px; font-weight: 700; letter-spacing: -0.02em; color: #FFFFFF;">
                              Portofolionya Izzul
                            </span>
                          </td>
                        </tr>
                      </table>
                      <p style="margin: 10px 0 14px; font-size: 12px; line-height: 1.55; color: #94A3B8; max-width: 260px;">
                        Arsip kurasi karya, solusi keuangan yang presisi, dan sistem web modern.
                      </p>
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          ${socialButtonsHtml}
                        </tr>
                      </table>
                    </td>
                    <td class="footer-split footer-links-wrap" valign="top" width="46%">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          ${footerLinkGroupsHtml}
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="padding-top: 20px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td style="border-top: 1px solid rgba(148, 163, 184, 0.18); padding-top: 14px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                              <tr>
                                <td class="stack-cell" align="left" style="font-size: 11px; color: #94A3B8;">
                                  Bogor / Yogyakarta, Indonesia · admin@mizzulislam.site
                                </td>
                                <td class="stack-cell stack-top-gap" align="right" style="font-size: 11px; color: #64748B;">
                                  © ${year} Muhammad Izzul Islam.
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Quiet Recipient Disclosure Outside Card -->
            <tr>
              <td align="center" style="padding: 16px 12px 4px; text-align: center;">
                <p style="margin: 0; font-size: 11.5px; line-height: 1.55; color: #64748B;">
                  Email ini dikirim ke <a href="mailto:${safeRecipient}" style="color: #2563EB; text-decoration: underline;">${safeRecipient}</a> sebagai balasan resmi dari <a href="${SITE_ORIGIN}" target="_blank" rel="noopener noreferrer" style="color: #2563EB; text-decoration: underline;">mizzulislam.site</a>.
                </p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderReplyEmailText({
  subject,
  replyText,
  timestamp,
}: Omit<ReplyEmailTemplateInput, "recipientEmail" | "year">): string {
  return [
    subject,
    "",
    "Halo, terima kasih sudah menghubungi melalui formulir kontak web portofolio.",
    "Berikut balasan dari Muhammad Izzul Islam terkait pesan Anda:",
    "",
    replyText.trim(),
    "",
    `Dikirim pada ${formatWibTimestamp(timestamp)}`,
    "Hormat saya,",
    "Muhammad Izzul Islam — FAT & AI Enthusiast · Web Engineering",
    SITE_ORIGIN,
  ].join("\n");
}
