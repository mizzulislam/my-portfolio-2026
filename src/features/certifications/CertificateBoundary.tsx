import { CertificateButton, GlowStroke } from "./CertificateControls";
import { Component, type ReactNode } from "react";

export class CertificateBoundary extends Component<{
  children: ReactNode;
  lang: "id" | "en";
  returnHome?: string;
}, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    const id = this.props.lang === "id";
    return (
      <div role="alert" className="showcase-gutter py-16 text-center">
        <p>{id ? "Arsip sertifikat gagal dimuat." : "Could not load the archive."}</p>
        <CertificateButton className="mr-6 min-h-11 rounded-full px-3 underline" onClick={() => window.location.reload()}>{id ? "Coba lagi" : "Retry"}</CertificateButton>
        {this.props.returnHome && <a className="glow-border-control inline-block rounded-full p-3 underline" href={this.props.returnHome}>
          {id ? "Kembali ke beranda" : "Back to home"}<GlowStroke />
        </a>}
      </div>
    );
  }
}
