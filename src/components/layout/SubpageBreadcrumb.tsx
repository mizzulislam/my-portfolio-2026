import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { FolderOpen } from "lucide-react";
import { Link, type LinkProps } from "react-router-dom";
import "./subpageBreadcrumb.css";

type Destination = Pick<LinkProps, "to" | "state" | "onClick">;
type Crumb = Destination & { label: string };

interface BreadcrumbProps {
  lang: "id" | "en";
  parents?: Crumb[];
  current: string;
  shortCurrent?: string;
  currentLang?: "en" | "id";
  folder?: boolean;
}

export function SubpageBreadcrumb({
  lang, parents = [], current, shortCurrent, currentLang, folder,
}: BreadcrumbProps) {
  const id = lang === "id";
  if (!parents.length) {
    return <span className="subpage-trail" lang={currentLang ?? lang}>{current}</span>;
  }
  return (
    <nav className="subpage-trail" aria-label={id ? "Jejak navigasi" : "Breadcrumb"}>
      <ol>
        {parents.map(({ label, ...destination }, index) => (
          <li key={label}>
            <Link {...destination} aria-label={label} title={label}>
              {folder && index === 0 && <FolderOpen size={16} aria-hidden="true" />}
              <span>{label}</span>
            </Link>
            <span className="trail-divider" aria-hidden="true">/</span>
          </li>
        ))}
        <li aria-current="page" lang={currentLang} title={current}>
          <span className="trail-current">{current}</span>
          {shortCurrent && <span className="trail-short" aria-hidden="true">{shortCurrent}</span>}
        </li>
      </ol>
    </nav>
  );
}

type SubpageHeaderProps = ComponentPropsWithoutRef<"header"> & {
  backgroundVisible?: boolean;
};

export function SubpageHeader({ className, backgroundVisible, ...props }: SubpageHeaderProps) {
  const ref = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useLayoutEffect(() => {
    // The folder is a scrollable dialog independent of the page behind it.
    const reader = ref.current?.closest<HTMLElement>(".archive-reader");
    const target = reader ?? window;
    const update = () => setScrolled(backgroundVisible ?? ((reader?.scrollTop ?? window.scrollY) > 0));
    update();
    target.addEventListener("scroll", update, { passive: true });
    return () => target.removeEventListener("scroll", update);
  }, [backgroundVisible]);

  return (
    <header {...props} ref={ref} className={`subpage-header ${className ?? ""}`}
      data-scrolled={scrolled || undefined} />
  );
}
