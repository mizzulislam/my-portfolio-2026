export interface HomeReturnSnapshot {
  scrollY: number;
  sectionId: string;
  sectionOffset: number;
  slide: "education" | "work";
  mode: "analyst" | "creator";
  updatedAt: number;
}

const SNAPSHOT_KEY = "portfolio_home_return_snapshot_v1";
const SUBPAGE_ACTIVE_KEY = "portfolio_subpage_active_v1";

// Tracks in-memory SPA route history so real F5 reloads on "/" reset to Hero,
// while SPA navigation back from any subpage restores the last position on "/".
let lastPublicPathInTab: string | null = null;
let pendingReturnFlagInMemory = false;
let cachedConsumeInRender: { value: HomeReturnSnapshot | null } | null = null;

export function isPublicSubpagePath(pathname: string): boolean {
  return (
    pathname !== "/" &&
    !pathname.startsWith("/admin") &&
    !pathname.startsWith("/login")
  );
}

export function trackPublicRouteVisit(pathname: string): void {
  if (typeof window === "undefined") return;
  if (isPublicSubpagePath(pathname)) {
    lastPublicPathInTab = pathname;
    try {
      window.sessionStorage.setItem(SUBPAGE_ACTIVE_KEY, "1");
    } catch {
      // Ignore storage failures in strict private browsing modes.
    }
    return;
  }
  if (pathname === "/" && lastPublicPathInTab === null) {
    // Fresh document load or browser reload directly on "/": start from Hero.
    clearSubpageReturnState();
    lastPublicPathInTab = "/";
  }
}

export function markReturningToHome(): void {
  pendingReturnFlagInMemory = true;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SUBPAGE_ACTIVE_KEY, "1");
  } catch {
    // Ignore storage errors.
  }
}

export function clearSubpageReturnState(): void {
  pendingReturnFlagInMemory = false;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SUBPAGE_ACTIVE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function writeHomeReturnSnapshot(snapshot: HomeReturnSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota or storage errors.
  }
}

export function readHomeReturnSnapshot(): HomeReturnSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HomeReturnSnapshot> | null;
    if (
      !parsed ||
      typeof parsed.scrollY !== "number" ||
      typeof parsed.sectionId !== "string" ||
      typeof parsed.sectionOffset !== "number"
    ) {
      return null;
    }
    return {
      scrollY: parsed.scrollY,
      sectionId: parsed.sectionId,
      sectionOffset: parsed.sectionOffset,
      slide: parsed.slide === "work" ? "work" : "education",
      mode: parsed.mode === "creator" ? "creator" : "analyst",
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function consumeHomeReturnSnapshot(routeState: unknown): HomeReturnSnapshot | null {
  if (typeof window === "undefined") return null;
  if (cachedConsumeInRender !== null) return cachedConsumeInRender.value;

  const st = (routeState && typeof routeState === "object"
    ? routeState
    : null) as { explicitSectionTarget?: boolean } | null;

  let result: HomeReturnSnapshot | null;
  if (st?.explicitSectionTarget) {
    clearSubpageReturnState();
    lastPublicPathInTab = "/";
    result = null;
  } else {
    let subpageFlag = false;
    try {
      subpageFlag = window.sessionStorage.getItem(SUBPAGE_ACTIVE_KEY) === "1";
    } catch {
      subpageFlag = false;
    }

    const cameFromSubpageInSpa =
      pendingReturnFlagInMemory ||
      (lastPublicPathInTab !== null && isPublicSubpagePath(lastPublicPathInTab)) ||
      subpageFlag;

    clearSubpageReturnState();
    lastPublicPathInTab = "/";

    result = cameFromSubpageInSpa ? readHomeReturnSnapshot() : null;
  }

  cachedConsumeInRender = { value: result };
  const clearCache = () => {
    cachedConsumeInRender = null;
  };
  if (typeof queueMicrotask === "function") {
    queueMicrotask(clearCache);
  } else {
    Promise.resolve().then(clearCache);
  }
  return result;
}

export function getSubpageReturnTarget(
  fallbackTo: string,
  extraState?: Record<string, unknown>,
): { to: string; state: Record<string, unknown> } {
  const snapshot = readHomeReturnSnapshot();
  if (!snapshot) {
    return {
      to: fallbackTo,
      state: { ...extraState, returnFromSubpage: true },
    };
  }
  const modeSearch = snapshot.mode === "creator" ? "?mode=seni" : "";
  // A direct link can share a tab with a previous visit to a different mode or section.
  const [home, section] = fallbackTo.split("#");
  if (home !== `/${modeSearch}` || (section && section !== snapshot.sectionId)) {
    return {
      to: fallbackTo,
      state: { ...extraState, explicitSectionTarget: true },
    };
  }
  const keepProjectHash =
    Boolean(extraState?.projectId) && snapshot.sectionId === "my-projects";
  return {
    to: `/${modeSearch}${keepProjectHash ? "#my-projects" : ""}`,
    state: {
      ...extraState,
      returnFromSubpage: true,
      focusCertificateLink:
        snapshot.sectionId === "certifications"
          ? Boolean(extraState?.focusCertificateLink)
          : false,
    },
  };
}
