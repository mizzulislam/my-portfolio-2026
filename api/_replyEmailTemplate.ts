import { escapeHtml } from "./_security.js";

export interface ReplyEmailTemplateInput {
  recipientEmail: string;
  subject: string;
  replyText: string;
  timestamp: string;
  year?: number;
}

const SITE_ORIGIN = "https://mizzulislam.site";

function formatWibTimestamp(timestamp: string): string {
  const trimmed = timestamp.trim();
  return /\bWIB$/i.test(trimmed) ? trimmed : `${trimmed} WIB`;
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
  const safeReplyHtml = escapeHtml(replyText).replace(/\n/g, "<br />");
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
      @media only screen and (max-width: 580px) {
        .email-shell { padding: 20px 10px !important; }
        .sheet-pad { padding: 22px 18px !important; }
        .header-pad { padding: 18px 18px !important; }
        .header-badge-wrap { display: none !important; }
        .stack-cell { display: block !important; width: 100% !important; text-align: left !important; padding-left: 0 !important; }
        .stack-top-gap { padding-top: 10px !important; }
        .footer-split { display: block !important; width: 100% !important; padding-right: 0 !important; }
        .footer-links-wrap { padding-top: 22px !important; }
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
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 620px; width: 100%; margin: 0 auto;">

            <!-- Unified Correspondence Sheet -->
            <tr>
              <td style="background-color: #FFFFFF; border: 1px solid #D8DCE3; border-radius: 20px; overflow: hidden;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">

                  <!-- 1. Executive Midnight Header -->
                  <tr>
                    <td
                      class="header-pad"
                      style="background-color: #061229; background-image: linear-gradient(135deg, #040B1B 0%, #0A1D3D 58%, #102D5E 100%); padding: 20px 28px;"
                    >
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td valign="middle" align="left">
                            <a href="${SITE_ORIGIN}" target="_blank" rel="noopener noreferrer" style="text-decoration: none; display: inline-block;">
                              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                  <td valign="middle">
                                    <img
                                      src="${SITE_ORIGIN}/assets/email-logo.png"
                                      alt="Portofolionya Izzul"
                                      width="51"
                                      height="27"
                                      style="display: block; width: 51px; height: 27px;"
                                    />
                                  </td>
                                  <td valign="middle" style="padding-left: 12px;">
                                    <p style="margin: 0; font-size: 15px; font-weight: 700; letter-spacing: -0.02em; color: #FFFFFF; line-height: 1.2;">
                                      Portofolionya Izzul
                                    </p>
                                    <p style="margin: 2px 0 0; font-size: 11px; font-weight: 500; color: #93C5FD; line-height: 1.2;">
                                      Korespondensi Resmi · mizzulislam.site
                                    </p>
                                  </td>
                                </tr>
                              </table>
                            </a>
                          </td>
                          <td class="header-badge-wrap" valign="middle" align="right">
                            <span style="display: inline-block; padding: 6px 13px; border-radius: 9999px; background-color: #0F294D; border: 1px solid #2563EB; color: #E0F2FE; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; white-space: nowrap;">
                              <span style="display: inline-block; width: 6px; height: 6px; border-radius: 9999px; background-color: #34D399; vertical-align: middle; margin-right: 6px;"></span>Balasan Pesan
                            </span>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- Signature Cobalt Accent Seam -->
                  <tr>
                    <td style="height: 3px; font-size: 0; line-height: 0; background-color: #2563EB; background-image: linear-gradient(90deg, #2563EB 0%, #60A5FA 55%, #1D4ED8 100%);">
                      &nbsp;
                    </td>
                  </tr>

                  <!-- 2. Editorial Letter Body -->
                  <tr>
                    <td class="sheet-pad" style="background-color: #FFFFFF; padding: 30px 30px 26px;">
                      <p style="margin: 0 0 6px; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #2563EB;">
                        Balasan Pesan Kontak
                      </p>
                      <h1 style="margin: 0 0 12px; font-size: 22px; font-weight: 700; line-height: 1.3; letter-spacing: -0.02em; color: #0F172A;">
                        ${safeSubject}
                      </h1>
                      <p style="margin: 0 0 22px; font-size: 14px; line-height: 1.65; color: #475569;">
                        Halo, terima kasih sudah menghubungi melalui formulir kontak web portofolio. Berikut tanggapan langsung dari <strong style="color: #0F172A; font-weight: 600;">Muhammad Izzul Islam</strong> untuk pesan Anda:
                      </p>

                      <!-- Structured Message Note Card (aligned with Admin CMS field tokens) -->
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 22px; border: 1px solid #D1D8E3; border-radius: 14px; border-collapse: separate; overflow: hidden; background-color: #F4F6F9;">
                        <tr>
                          <td style="background-color: #EBF1FD; border-bottom: 1px solid #D1D8E3; padding: 10px 18px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                              <tr>
                                <td class="stack-cell" align="left" valign="middle" style="font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #1D4ED8;">
                                  Isi Tanggapan
                                </td>
                                <td class="stack-cell stack-top-gap" align="right" valign="middle" style="font-size: 11.5px; font-weight: 500; color: #475569; font-variant-numeric: tabular-nums;">
                                  ${safeTimestamp}
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                        <tr>
                          <td style="background-color: #F8FAFC; padding: 20px 20px 22px;">
                            <p style="margin: 0; font-size: 15px; line-height: 1.72; color: #0F172A;">
                              ${safeReplyHtml}
                            </p>
                          </td>
                        </tr>
                      </table>

                      <!-- Action Button Row -->
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 26px;">
                        <tr>
                          <td class="stack-cell" valign="middle" style="width: 1%; white-space: nowrap; padding-right: 14px;">
                            <a
                              href="${SITE_ORIGIN}/#contact"
                              target="_blank"
                              rel="noopener noreferrer"
                              style="display: inline-block; padding: 10px 18px; border-radius: 10px; background-color: #2563EB; color: #FFFFFF; font-size: 13px; font-weight: 600; text-decoration: none; white-space: nowrap;"
                            >
                              Kunjungi Portofolio &rarr;
                            </a>
                          </td>
                          <td class="stack-cell stack-top-gap" valign="middle" style="font-size: 12.5px; line-height: 1.5; color: #64748B;">
                            Anda dapat membalas langsung email ini untuk melanjutkan percakapan.
                          </td>
                        </tr>
                      </table>

                      <!-- Two-column Executive Signature Block -->
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td style="border-top: 1px solid #E4E7EC; padding-top: 20px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                              <tr>
                                <td class="stack-cell" align="left" valign="bottom">
                                  <p style="margin: 0 0 4px; font-size: 12.5px; color: #64748B;">Hormat saya,</p>
                                  <p style="margin: 0 0 2px; font-size: 15.5px; font-weight: 700; color: #0F172A; letter-spacing: -0.01em;">
                                    Muhammad Izzul Islam
                                  </p>
                                  <p style="margin: 0; font-size: 12px; color: #64748B;">
                                    Finance, Accounting &amp; Tax · AI &amp; Web Engineering
                                  </p>
                                </td>
                                <td class="stack-cell stack-top-gap" align="right" valign="bottom">
                                  <a
                                    href="${SITE_ORIGIN}/#contact-form"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style="display: inline-block; padding: 6px 11px; border-radius: 8px; border: 1px solid #D8DCE3; background-color: #F4F6F9; color: #334155; font-size: 11.5px; font-weight: 600; text-decoration: none; margin: 0 6px 4px 0; white-space: nowrap;"
                                  >
                                    Formulir Kontak
                                  </a>
                                  <a
                                    href="https://wa.me/6287802568095"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style="display: inline-block; padding: 6px 11px; border-radius: 8px; border: 1px solid #D8DCE3; background-color: #F4F6F9; color: #334155; font-size: 11.5px; font-weight: 600; text-decoration: none; margin-bottom: 4px; white-space: nowrap;"
                                  >
                                    WhatsApp
                                  </a>
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- 3. Midnight Portfolio Footer Dock (modeled after website footer) -->
                  <tr>
                    <td
                      class="sheet-pad"
                      style="background-color: #050E21; background-image: linear-gradient(160deg, #06132B 0%, #020617 100%); padding: 26px 30px 22px;"
                    >
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td class="footer-split" valign="top" width="54%" style="padding-right: 24px;">
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                              <tr>
                                <td valign="middle">
                                  <img
                                    src="${SITE_ORIGIN}/assets/email-logo.png"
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
    "Berikut tanggapan langsung dari Muhammad Izzul Islam:",
    "",
    replyText.trim(),
    "",
    `Dikirim pada ${formatWibTimestamp(timestamp)}`,
    "Hormat saya,",
    "Muhammad Izzul Islam — Finance, Accounting & Tax · AI & Web Engineering",
    SITE_ORIGIN,
  ].join("\n");
}
