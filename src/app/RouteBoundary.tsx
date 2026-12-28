import { Component, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { SITE_NAME, useDocumentSeo } from "../lib/seo";

type Props = { lang: "id" | "en"; home: string };

export function RouteFallback({ lang, home, failed }: Props & { failed?: boolean }) {
  const { pathname } = useLocation();
  const id = lang === "id";
  const title = failed
    ? (id ? "Halaman gagal dimuat" : "Could not load this page")
    : (id ? "Halaman tidak ditemukan" : "Page not found");
  useDocumentSeo({ title: title + " — " + SITE_NAME, description: title, path: pathname, noindex: true, lang });
  return (
    <main className="grid min-h-dvh place-content-center gap-5 bg-background p-6 text-center text-foreground">
      <h1 role="alert" className="text-2xl font-semibold">{title}</h1>
      {failed && <button className="min-h-11 underline" onClick={() => window.location.reload()}>{id ? "Coba lagi" : "Retry"}</button>}
      <Link reloadDocument={failed} className="p-3 underline" to={home}>{id ? "Kembali ke beranda" : "Back to home"}</Link>
    </main>
  );
}

export class RouteBoundary extends Component<Props & { children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <RouteFallback failed lang={this.props.lang} home={this.props.home} /> : this.props.children;
  }
}
