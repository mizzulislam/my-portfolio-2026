import { useRef, type CSSProperties } from "react";
import { useInView } from "motion/react";
import { Check, Mail, MessageCircle } from "lucide-react";
import { SHOWCASE_REVEAL } from "../../lib/motion-tokens";
import type { SiteSettings } from "../../types/siteSettings";
import { useReducedMotionPreference } from "../../hooks/useReducedMotionPreference";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { ContactMessageDialog } from "./ContactMessageDialog";
import { useContactChannels } from "./useContact";
import "./contactSection.css";
import "./contactPostcard.css";

type Language = "id" | "en";

const revealStyle = {
  "--entrance-ease": `cubic-bezier(${SHOWCASE_REVEAL.ease.join(",")})`,
  "--headline-time": SHOWCASE_REVEAL.headline + "s",
  "--group-time": SHOWCASE_REVEAL.group + "s",
  "--entrance-step": SHOWCASE_REVEAL.stagger + "s",
  "--entrance-y": SHOWCASE_REVEAL.distance + "px",
} as CSSProperties;

function PostcardArt({ id }: { id: boolean }) {
  return (
    <figure className="postcard-art" aria-hidden="true">
      <div className="postcard-desk">
        <div className="postcard-print">
          <div className="postcard-photo">
            <AssetImage defer alt="" className="postcard-land" src="/assets/creative-ledger/hero/backdrop.webp" />
            <AssetImage defer alt="" className="postcard-portrait" src="/assets/creative-ledger/hero/avatar-cutout.webp" />
          </div>
        </div>
        <svg className="postcard-flight" viewBox="0 0 205 153">
          <path d="M14 136C32 85 114 121 113 79C112 52 71 78 90 92C109 108 138 73 154 49" fill="none" stroke="#70acff" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="5 7"/>
          <g transform="translate(136 10) rotate(-12 30 20)">
            <path d="M0 16 61 1 32 43 23 28Z" fill="#60a5fa"/>
            <path d="M0 16 61 1 19 24Z" fill="#b6d9ff"/>
            <path d="M19 24 61 1 25 28 18 40Z" fill="#2867cc"/>
            <path d="m18 40 7-12 4 7Z" fill="#4786eb"/>
          </g>
        </svg>
        <div className="postcard-letter">
          <div className="postcard-paper">
            <span className="postcard-heading">{id ? "KARTU POS" : "POSTCARD"}</span><div className="postcard-airmail">{id ? "VIA UDARA" : "AIR MAIL"}</div>
            <AssetImage defer className="postcard-stamp" alt="" src="/assets/creative-ledger/contact/postage-stamp.webp" />
            <svg className="postcard-cancel" viewBox="0 0 148 78" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="108" cy="39" r="35"/><circle cx="108" cy="39" r="30"/>
              <path id="postcard-arc" d="M85 39a23 23 0 1 1 46 0" stroke="none"/>
              <text fill="currentColor" stroke="none" fontFamily="monospace" fontSize="9" letterSpacing=".8"><textPath href="#postcard-arc" startOffset="50%" textAnchor="middle">YOGYAKARTA</textPath></text>
              <path d="M79 32H137M79 47H137M94 55h28M100 59h16M1 20q16 -10 33 0t34 0M1 32q16 -10 33 0t34 0M1 44q16 -10 33 0t34 0M1 56q16 -10 33 0t34 0"/>
              <text x="108" y="43.5" fill="currentColor" stroke="none" fontFamily="monospace" fontSize="11.5" letterSpacing="2" textAnchor="middle">2026</text>
            </svg>
            <p className="postcard-written">{id ? "Salam hangat," : "Warm regards,"}</p>
            <svg className="postcard-signature" viewBox="0 0 132 47" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
              <path d="M6 13Q-2 7 49 5Q36 13 12 39Q10 40 14 34M6 40Q19 35 42 34M33 23Q41 19 51 19L35 33Q45 27 53 31M53 21Q62 19 69 19L54 31Q64 27 70 30M78 18Q63 38 87 19Q78 36 96 23C107 15 119 0 111 3S81 41 107 25Q114 21 116 22M30 43Q59 35 127 33"/>
            </svg>
            <div className="postcard-rules"></div>
          </div>
        </div>
        <div className="postcard-pen"><AssetImage defer original alt="" src="/assets/creative-ledger/hero/props/fountain-pen.webp" /></div>
      </div>
    </figure>
  );
}

interface ContactPostcardProps {
  lang: Language;
  settings: SiteSettings;
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
}

export function ContactPostcard({ lang, settings, formOpen, onFormOpenChange }: ContactPostcardProps) {
  const id = lang === "id";
  const { emailAddress, whatsapp, copyStatus, handleCopyEmail } = useContactChannels(lang, settings);
  const copiedEmail = copyStatus === "copied";
  const section = useRef<HTMLElement>(null);
  const inView = useInView(section, { once: true, amount: 0.12 });
  const reduced = useReducedMotionPreference();
  const title = id ? ["Mulai dari", "satu pesan"] : ["Start with", "a message"];

  return (
    <section
      id="contact"
      ref={section}
      lang={lang}
      tabIndex={-1}
      aria-labelledby="postcard-heading"
      className="contact-section postcard-section bg-card text-foreground outline-none dark:bg-background"
      data-ready={inView || reduced}
      style={revealStyle}
    >
      <div className="showcase-gutter postcard-inner">
        <h2 id="postcard-heading" className="showcase-title-text text-black dark:text-white">
          {id ? "Kontak" : "Contact"}
        </h2>
        <div className="postcard-scene">
          <div className="postcard-intro">
            <h3>{title[0]}<br />{title[1]}<span>.</span></h3>
            <p className="postcard-summary">
              {id
                ? "Punya tawaran kerja atau ide kolaborasi? Ceritakan rencana Anda dan bagaimana saya bisa membantu."
                : "Have a role or project in mind? Tell me what you’re working on and how I can help."}
            </p>
            <div className="postcard-actions">
              <ContactMessageDialog lang={lang} open={formOpen} onOpenChange={onFormOpenChange} />
              <a className="postcard-button glow-border-control" href={whatsapp.href}
                target="_blank" rel="noopener noreferrer" title={whatsapp.display} aria-label={`WhatsApp ${whatsapp.display}`}>
                <span>WhatsApp</span> <MessageCircle aria-hidden="true" />
                <span className="glow-border-stroke" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="postcard-button glow-border-control"
                title={emailAddress}
                aria-label={id ? `Salin alamat email ${emailAddress}` : `Copy email address ${emailAddress}`}
              >
                <span>{copiedEmail ? (id ? "Tersalin" : "Copied") : "Email"}</span>
                {copiedEmail ? <Check aria-hidden="true" /> : <Mail aria-hidden="true" />}
                <span className="glow-border-stroke" aria-hidden="true" />
              </button>
            </div>
            <p role="status" className="sr-only">
              {copiedEmail && (id ? `Alamat email ${emailAddress} tersalin ke clipboard.` : `Email address ${emailAddress} copied to clipboard.`)}
              {copyStatus === "error" && (id ? `Gagal menyalin email otomatis (${emailAddress}).` : `Couldn't copy automatically (${emailAddress}).`)}
            </p>
          </div>
          <PostcardArt id={id} />
        </div>
      </div>
    </section>
  );
}
