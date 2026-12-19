import type { ComponentProps } from "react";

// Use the same theme-aware animated stroke as the Section 2 CTA and social links.
export function GlowStroke() {
  return <span aria-hidden="true" className="glow-border-stroke" />;
}

export function CertificateButton({ children, className = "", disabled, ...props }: ComponentProps<"button">) {
  return <button type="button" {...props} disabled={disabled}
    className={disabled ? className : `glow-border-control ${className}`}>
    {children}
    {!disabled && <GlowStroke />}
  </button>;
}
