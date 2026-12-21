import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { animate, useReducedMotion } from "motion/react";
import type { PortfolioSkills } from "../../hooks/usePortfolioSkills";
import { MOTION_DURATIONS, SHOWCASE_REVEAL } from "../../lib/motion-tokens";
import type { Translation } from "../../types";
import type { SkillsOverviewContent } from "../../types/siteSettings";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import "./skillsOverview.css";

type OverviewProps = {
  sectionRef: RefObject<HTMLElement | null>;
  data: PortfolioSkills;
  t: Translation;
  lang: "id" | "en";
  content: SkillsOverviewContent;
};

type GroupId = keyof Translation["skillsOverview"]["groups"];

const illustrations: Record<GroupId, string> = {
  hard: "/assets/creative-ledger/hero/props/ledger-calc.webp",
  soft: "/assets/creative-ledger/work/avatars/Business Mentorship Handshake.webp",
  tools: "/assets/creative-ledger/work/laptop-open.webp",
};

const motionStyle = {
  "--skill-ease": `cubic-bezier(${SHOWCASE_REVEAL.ease.join(",")})`,
  "--skill-fast": `${MOTION_DURATIONS.fast}s`,
  "--skill-normal": `${MOTION_DURATIONS.normal}s`,
  "--skill-open": `${SHOWCASE_REVEAL.group}s`,
} as CSSProperties;

function useSkillEntrance(sectionRef: OverviewProps["sectionRef"]) {
  const reduced = useReducedMotion();
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reduced || typeof IntersectionObserver === "undefined") return;
    const { distance, ease, headline, group, stagger } = SHOWCASE_REVEAL;
    const animations = new Map<Element, ReturnType<typeof animate>>();
    const entrance = new IntersectionObserver(entries => {
      let index = 0;
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.2) continue;
        const block = entry.target;
        entrance.unobserve(block);
        if (block.contains(document.activeElement) || window.location.hash === "#skills") continue;
        const isIntro = block.hasAttribute("data-skill-intro");
        const delay = isIntro ? 0 : index++ * stagger;
        animations.set(block, animate(block, { opacity: [0, 1], y: [distance, 0] }, {
          duration: isIntro ? headline : group, ease, delay,
        }));
        const divider = block.querySelector(".skill-divider");
        if (divider) {
          animations.set(divider, animate(divider, { scaleX: [0, 1] }, {
            duration: MOTION_DURATIONS.slow, ease, delay,
          }));
        }
      }
    }, { threshold: 0.2 });

    const selector = "[data-skill-intro], [data-skill-group] h3";
    const showFocused = (event: FocusEvent) => {
      const block = event.target instanceof Element && event.target.closest(selector);
      if (block) animations.get(block)?.complete();
    };
    section.querySelectorAll(selector).forEach(block => entrance.observe(block));
    section.addEventListener("focusin", showFocused);
    return () => {
      section.removeEventListener("focusin", showFocused);
      entrance.disconnect();
      animations.forEach(controls => controls.complete());
    };
  }, [sectionRef, reduced]);
}

// Collapsing a long list above the new selection can move its button off screen.
function useKeepTriggerVisible(openId: GroupId | null) {
  const previous = useRef<GroupId | null>(null);
  useEffect(() => {
    const oldId = previous.current;
    previous.current = openId;
    if (!oldId || !openId) return;
    const panel = document.getElementById(`skills-panel-${oldId}`);
    const button = document.getElementById(`skills-trigger-${openId}`);
    if (!panel || !button || !(panel.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING)) return;

    const events = new AbortController();
    const cancel = () => events.abort();
    for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) {
      window.addEventListener(event, cancel, { passive: true, signal: events.signal });
    }
    // With reduced motion there are no transitions to wait for.
    Promise.allSettled(panel.getAnimations().map(animation => animation.finished)).then(() => {
      if (events.signal.aborted) return;
      cancel();
      if (document.activeElement !== button) return;
      const navbar = document.querySelector("nav.fixed");
      const top = button.getBoundingClientRect().top;
      if (top < Math.max(0, navbar?.getBoundingClientRect().bottom ?? 0)) {
        button.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
    return cancel;
  }, [openId]);
}

function SkillFace({ id, number, title, items }: {
  id: GroupId; number: number; title: string; items: { name: string }[];
}) {
  const split = title.lastIndexOf(" ");
  // Keep the full names in the accordion. Only short CMS labels fit around the preview.
  const hints = items.filter(item => item.name.length <= 18).slice(0, 5);
  return (
    <span aria-hidden="true" className="skill-face showcase-gutter">
      <span className="skill-number">{String(number).padStart(2, "0")}</span>
      <span className="skill-name">
        <span className="skill-name-full">{title}</span>
        <span className="skill-name-part">{split < 0 ? title : title.slice(0, split)}</span>
        <span className="skill-art">
          <AssetImage defer src={illustrations[id]} alt="" width={88} height={88} />
        </span>
        {split >= 0 && <span className="skill-name-part">{title.slice(split + 1)}</span>}
      </span>
      <span className="skill-sign" />
      <span className="skill-hints">
        {hints.map((item, i) => <span key={i}>{item.name}</span>)}
      </span>
    </span>
  );
}

function ToolList({ items, loading }: { items: PortfolioSkills["techTools"]; loading: boolean }) {
  return (
    <div className="@container min-w-0">
      <ul role="list" className="grid grid-cols-1 gap-x-3 gap-y-4 pt-1 @[16rem]:grid-cols-2 @[32rem]:grid-cols-3 @[40rem]:grid-cols-4 sm:gap-x-4 sm:gap-y-5">
        {items.map(tool => (
          <li key={tool.id} className="flex min-w-0 items-center gap-2 text-sm leading-snug font-medium">
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white p-1 text-xs text-slate-900 sm:size-9">
              {!loading && <AssetImage defer src={tool.logo} alt="" className="size-full min-h-0 min-w-0 object-contain"
                fallback={tool.name.slice(0, 1).toUpperCase()} />}
            </span>
            <span className="min-w-0 wrap-anywhere">{tool.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SkillsOverview({ sectionRef, data, t, lang, content }: OverviewProps) {
  const { hardSkills, softSkills, techTools, loading } = data;
  const copy = {
    heading: content.heading[lang],
    description: content.description[lang],
    empty: t.skillsOverview.empty,
    groups: {
      hard: {
        title: content.groups.hard.title[lang],
        label: content.groups.hard.label[lang],
        example: content.groups.hard.example[lang],
      },
      soft: {
        title: content.groups.soft.title[lang],
        label: content.groups.soft.label[lang],
        example: content.groups.soft.example[lang],
      },
      tools: {
        title: content.groups.tools.title[lang],
        label: content.groups.tools.label[lang],
        example: content.groups.tools.example[lang],
      },
    },
  };
  const [openId, setOpenId] = useState<GroupId | null>(null);
  const [hoveredId, setHoveredId] = useState<GroupId | null>(null);
  const [focusedId, setFocusedId] = useState<GroupId | null>(null);
  const previewId = hoveredId ?? focusedId;
  const highlightedId = previewId ?? openId;
  useSkillEntrance(sectionRef);
  useKeepTriggerVisible(openId);
  const groups = [
    { id: "hard", items: hardSkills },
    { id: "soft", items: softSkills },
    { id: "tools", items: techTools },
  ] as const;
  const visible = groups.filter(({ items }) => items.length > 0);

  return (
    <section id="skills" ref={sectionRef} tabIndex={-1} aria-labelledby="skills-heading"
      className="skills-overview bg-card pt-10 pb-14 text-foreground outline-none transition-colors sm:pt-12 dark:bg-background">
      <div className="showcase-gutter">
        <h2 id="skills-heading" className="showcase-title-text max-w-full text-black dark:text-white">
          {copy.heading}
        </h2>
      </div>
      <div className="my-auto flex w-full flex-col pt-8 sm:pt-10">
        <div className="showcase-gutter">
          <div data-skill-intro className="grid items-center justify-items-center gap-y-4 pb-5 sm:pb-6 lg:grid-cols-[1fr_60%_1fr]">
            <p className="text-center text-xs leading-relaxed text-balance text-muted-foreground sm:text-sm lg:col-start-2">
              {copy.description}
            </p>
          </div>
        </div>
        <div className="skill-accordion" data-previewing={previewId !== null} style={motionStyle} aria-busy={loading}
          onKeyDown={event => {
            if (event.key !== "Escape" || !openId) return;
            event.preventDefault();
            document.getElementById(`skills-trigger-${openId}`)?.focus();
            setOpenId(null);
          }}>
        {visible.map(({ id, items }, index) => {
            const { title, label, example } = copy.groups[id];
          const expanded = openId === id;
          const triggerId = `skills-trigger-${id}`;
          const panelId = `skills-panel-${id}`;
          return (
            <div key={id} data-skill-group={id}>
              <h3>
                <button type="button" id={triggerId} aria-label={title} aria-controls={panelId}
                  aria-expanded={expanded} data-highlighted={highlightedId === id}
                  className="skill-trigger relative block w-full cursor-pointer scroll-mt-24 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  onPointerEnter={event => {
                    if (event.pointerType === "mouse") setHoveredId(id);
                  }}
                  onPointerLeave={() => setHoveredId(null)}
                  onFocus={event => {
                    if (event.currentTarget.matches(":focus-visible")) {
                      setHoveredId(null);
                      setFocusedId(id);
                    }
                  }}
                  onBlur={() => setFocusedId(null)}
                  onClick={event => {
                    event.currentTarget.focus({ preventScroll: true });
                    if (event.detail > 0) setFocusedId(null);
                    setOpenId(current => current === id ? null : id);
                  }}>
                  <SkillFace id={id} title={title} number={index + 1} items={items} />
                  <span className="skill-divider" aria-hidden="true" />
                </button>
              </h3>
              <div id={panelId} className="skill-panel" role="region" aria-labelledby={triggerId}
                aria-hidden={!expanded} inert={!expanded}>
                <div className="min-h-0 overflow-hidden">
                  <div className="skill-content showcase-gutter grid gap-5 pt-6 pb-8 sm:gap-6 sm:pt-8 sm:pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12 lg:pt-9 lg:pb-11">
                    <div>
                      <p className="mb-2 text-[13px] font-semibold text-accent-foreground">{label}</p>
                      <p className="max-w-[48ch] text-sm leading-[1.6] text-pretty text-muted-foreground sm:text-base">{example}</p>
                    </div>
                    <div aria-hidden={loading || undefined} className={loading ? "min-w-0 [&_li]:text-transparent [&_li]:before:bg-muted [&_li]:relative [&_li]:before:absolute [&_li]:before:inset-y-1/4 [&_li]:before:w-3/4 [&_li]:before:rounded-sm" : "min-w-0"}>
                      {id === "tools" ? <ToolList items={techTools} loading={loading} /> : (
                        <ul role="list" className="grid content-start gap-x-6 text-sm leading-[1.6] font-medium sm:grid-cols-2 sm:text-base">
                          {items.map(item => (
                            <li key={item.id} className="min-w-0 border-t border-border py-2 wrap-anywhere lg:nth-[-n+2]:border-t-0 lg:nth-[-n+2]:pt-0.5">
                              {item.name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {!loading && !visible.length && <p role="status" className="showcase-gutter pb-6 text-muted-foreground">{copy.empty}</p>}
        </div>
      </div>
    </section>
  );
}
