import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SubpageBreadcrumb, SubpageHeader } from "@/src/components/layout/SubpageBreadcrumb";
import { ArrowUpRight, Check, ChevronRight } from "lucide-react";
import { SmartEdgePanel } from "../../components/layout/SmartEdgePanel";
import { SubpageFooter } from "../../components/layout/SubpageFooter";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import { DEFAULT_SITE_SETTINGS } from "../../types/siteSettings";
import { readStoragePreferences, saveStoragePreferences, type StoragePreferences } from "../../lib/storagePreferences";
import {
  clearSubpageReturnState,
  getSubpageReturnTarget,
  markReturningToHome,
} from "../../lib/homeReturnState";
import { useDocumentSeo, buildBreadcrumbSchema, SITE_NAME } from "../../lib/seo";
import { documents } from "./content";
import { policyPages, type PolicyPath } from "./pages";
import "./policies.css";

function CookieSettings({ lang }: { lang: "id" | "en" }) {
  const id = lang === "id";
  const [options, setOptions] = useState(readStoragePreferences);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const save = (choice: StoragePreferences) => {
    if (saveStoragePreferences(choice)) {
      setOptions(choice);
      setStatus("saved");
    } else {
      setOptions(readStoragePreferences());
      setStatus("error");
    }
  };
  const labels = {
    cache: id ? "Cache profil dan pengaturan situs" : "Profile and site settings cache",
    tours: id ? "Ingat panduan yang sudah dilihat" : "Remember completed guides",
  };
  const hints = {
    cache: id
      ? "Simpan salinan data publik agar profil bisa tampil saat situs mengambil pembaruan."
      : "Display a saved copy of the public profile while the site checks for updates.",
    tours: id
      ? "Lewati panduan Pendidikan dan Pengalaman pada kunjungan berikutnya jika Anda sudah melihatnya."
      : "Skip the Education and Experience walkthroughs on later visits if you have already seen them.",
  };

  return (
    <form className="storage-settings" onSubmit={event => { event.preventDefault(); save(options); }}>
      <p className="policy-intro">{id
        ? "Pilih data yang boleh disimpan situs ini di browser Anda. Pilihan ini menggunakan penyimpanan lokal di perangkat ini."
        : "Choose what this site can remember in your browser. These preferences use local storage on this device."}</p>
      <div className="storage-row">
        <div>
          <h2>{id ? "Fungsi dasar" : "Essential functions"}</h2>
          <p>{id ? "Menyimpan pilihan di halaman ini agar berlaku saat Anda kembali." : "Remember the choices you save here for future visits."}</p>
        </div>
        <span className="storage-required">{id ? "Selalu aktif" : "Always on"}</span>
      </div>
      {(["cache", "tours"] as const).map(key => (
        <label key={key} className="storage-row">
          <span>
            <strong>{labels[key]}</strong>
            <span id={key + "-hint"}>{hints[key]}</span>
          </span>
          <input type="checkbox" role="switch" aria-label={labels[key]} aria-describedby={key + "-hint"}
            checked={options[key]} onChange={event => {
              setOptions({ ...options, [key]: event.target.checked });
              setStatus("idle");
            }} />
        </label>
      ))}
      <p className="storage-note">{id
        ? "Menonaktifkan pilihan akan menghapus salinan terkait saat disimpan. Pengaturan ini tidak mengubah cookie yang dikelola layanan lain, misalnya YouTube."
        : "Saving a disabled option removes its local data. These controls do not manage third-party cookies, such as those set by YouTube."}</p>
      <div className="storage-actions">
        <button type="button" onClick={() => save({ cache: false, tours: false })}>
          {id ? "Hanya yang diperlukan" : "Essentials only"}
        </button>
        <button type="submit">{id ? "Simpan pilihan" : "Save choices"}<Check size={17} aria-hidden="true" /></button>
      </div>
      <p role="status" data-result={status}>
        {status === "saved" && (id ? "Pilihan tersimpan di browser ini." : "Choices saved in this browser.")}
        {status === "error" && (id ? "Gagal menyimpan. Periksa izin penyimpanan browser Anda." : "Could not save. Please check your browser’s storage permissions.")}
      </p>
    </form>
  );
}

type PolicyProps = ComponentProps<typeof SmartEdgePanel> & { path: PolicyPath; modeQuery: string };

export default function PolicyPage({ path, modeQuery, ...panel }: PolicyProps) {
  const { lang, isDark } = panel;
  const id = lang === "id";
  const navigate = useNavigate();
  const settings = useSiteSettings();
  const email = settings.email?.trim() || DEFAULT_SITE_SETTINGS.email;
  const heading = useRef<HTMLHeadingElement>(null);
  const title = policyPages.find(page => page.path === path)!.label;
  const copy = path === "/cookie-settings" ? null : documents[lang][path];
  const home = "/" + modeQuery;
  const identityMode = modeQuery === "?mode=seni" ? "creator" : "analyst";
  useDocumentSeo({
    title: `${title} · ${SITE_NAME}`,
    description: `${title} — ${SITE_NAME} (mizzulislam.site).`,
    path,
    lang,
    jsonLd: {
      "@context": "https://schema.org",
      ...buildBreadcrumbSchema([
        { name: SITE_NAME, path: "/" },
        { name: title, path },
      ]),
    },
  });
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [title]);

  const homeReturn = getSubpageReturnTarget(home);

  return (
    <>
      <main className="policy-page" lang={lang}>
        <SmartEdgePanel
          {...panel}
          contactHref={home + "#contact"}
          onContactClick={() => {
            clearSubpageReturnState();
            navigate(home + "#contact", { state: { explicitSectionTarget: true } });
          }}
        />
        <SubpageHeader className="sticky top-0 z-40">
          <div className="policy-top showcase-gutter">
            <SubpageBreadcrumb
              lang={lang}
              current={title}
              currentLang="en"
            />
            <Link to={homeReturn.to} state={homeReturn.state} onClick={markReturningToHome} aria-label={id ? "Beranda" : "Home"}>
              <img alt="" width="48" height="25" src={`/assets/creative-ledger/brand/${isDark ? "dark" : "light"}-mode-logo.svg`} />
            </Link>
          </div>
        </SubpageHeader>
        <div className="showcase-gutter">
          <div className="policy-grid">
            <nav aria-label={id ? "Kebijakan situs" : "Site policies"} lang="en">
              {policyPages.map(page => (
                <Link to={page.path + modeQuery} key={page.path} aria-current={page.path === path ? "page" : undefined}>
                  {page.label} <ChevronRight size={16} aria-hidden="true" />
                </Link>
              ))}
            </nav>
            <article>
              <h1 lang="en" ref={heading} tabIndex={-1}>{title}</h1>
              {copy ? <>
                <p className="policy-intro">{copy.intro}</p>
                {copy.sections.map(([label, body]) => (
                  <section key={label}>
                    <h2>{label}</h2>
                    <p>{body}</p>
                  </section>
                ))}
              </> : <CookieSettings lang={lang} />}
              <div className="policy-contact">
                <h2>{id ? "Ada pertanyaan?" : "Any questions?"}</h2>
                <a href={"mailto:" + email}>{email}<ArrowUpRight size={18} aria-hidden="true" /></a>
              </div>
            </article>
          </div>
        </div>
      </main>
      <SubpageFooter isDark={isDark} lang={lang} identityMode={identityMode} />
    </>
  );
}
