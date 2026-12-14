const LANDING_EXACT_ROUTES = new Set([
  "/",
  "/daas-indonesia",
  "/fde-indonesia",
  "/kalkulator-biaya-software",
  "/blog",
  "/cara-kerja",
  "/industry",
  "/studi-kasus",
  "/about-us",
  "/pricing",
  "/mahasiswa",
  "/linktree",
  "/terms",
  "/privacy",
  "/checkout",
]);

export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return "/";
  const withoutHash = pathname.split("#")[0] ?? "/";
  const withoutQuery = withoutHash.split("?")[0] ?? "/";
  if (withoutQuery.length > 1 && withoutQuery.endsWith("/")) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery || "/";
}

export function isLandingRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const normalized = normalizePathname(pathname);
  if (LANDING_EXACT_ROUTES.has(normalized)) {
    return true;
  }
  return (
    normalized.startsWith("/industry/") ||
    normalized.startsWith("/studi-kasus/") ||
    normalized.startsWith("/blog/")
  );
}

export interface LandingTransitionDecision {
  animate: boolean;
  targetPath: string;
  resolvedHref: string;
}

export function shouldAnimateLandingTransition(
  currentPathname: string | null | undefined,
  rawHref: string
): LandingTransitionDecision {
  const trimmed = rawHref.trim();
  if (
    !trimmed ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("javascript:")
  ) {
    return { animate: false, targetPath: "", resolvedHref: trimmed };
  }

  let resolvedHref = trimmed;
  let targetPath = "";

  if (/^https?:\/\//i.test(trimmed)) {
    if (typeof window === "undefined") {
      return { animate: false, targetPath: "", resolvedHref: trimmed };
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.origin !== window.location.origin) {
        return { animate: false, targetPath: "", resolvedHref: trimmed };
      }
      targetPath = normalizePathname(parsed.pathname);
      resolvedHref = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return { animate: false, targetPath: "", resolvedHref: trimmed };
    }
  } else if (trimmed.startsWith("/")) {
    targetPath = normalizePathname(trimmed);
  } else {
    return { animate: false, targetPath: "", resolvedHref: trimmed };
  }

  const currentPath = normalizePathname(currentPathname);
  if (targetPath === currentPath) {
    return { animate: false, targetPath, resolvedHref };
  }

  const animate = isLandingRoute(currentPath) || isLandingRoute(targetPath);
  return { animate, targetPath, resolvedHref };
}

/**
 * Captures a lightweight visual freeze-frame of the current page into the provided scroll host
 * so the original page remains visibly intact (zero black screen) while the next route renders
 * and opens directly over it via triangle clip-path.
 */
export function capturePageVisualSnapshot(
  sourceRoot: HTMLElement | null,
  scrollerHost: HTMLElement | null
): boolean {
  if (!sourceRoot || !scrollerHost || typeof document === "undefined") {
    return false;
  }

  const liveVideos = Array.from(sourceRoot.querySelectorAll("video"));
  const clone = sourceRoot.cloneNode(true) as HTMLElement;

  // Strip IDs to avoid duplicate DOM IDs while snapshot is mounted
  if (clone.hasAttribute("id")) clone.removeAttribute("id");
  const withIds = clone.querySelectorAll("[id]");
  for (let i = 0; i < withIds.length; i++) {
    withIds[i].removeAttribute("id");
  }

  // Remove overlay canvases so stale hero rings don't double-render
  const canvases = clone.querySelectorAll("canvas");
  for (let i = 0; i < canvases.length; i++) {
    canvases[i].remove();
  }

  // Replace cloned <video> elements with a crisp current-frame canvas grab (or remove to show poster <img>)
  const clonedVideos = Array.from(clone.querySelectorAll("video"));
  for (let i = 0; i < clonedVideos.length; i++) {
    const clonedVideo = clonedVideos[i];
    const liveVideo = liveVideos[i];
    if (liveVideo && liveVideo.readyState >= 2 && liveVideo.videoWidth > 0 && liveVideo.videoHeight > 0) {
      try {
        const frameCanvas = document.createElement("canvas");
        frameCanvas.width = liveVideo.videoWidth;
        frameCanvas.height = liveVideo.videoHeight;
        frameCanvas.className = clonedVideo.className;
        const ctx = frameCanvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(liveVideo, 0, 0, frameCanvas.width, frameCanvas.height);
          clonedVideo.replaceWith(frameCanvas);
          continue;
        }
      } catch {
        // Cross-origin tainted video canvas: fall through to poster <img> underneath
      }
    }
    clonedVideo.remove();
  }

  const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
  scrollerHost.replaceChildren(clone);
  scrollerHost.scrollTop = scrollY;
  return true;
}

export function clearPageVisualSnapshot(scrollerHost: HTMLElement | null): void {
  if (!scrollerHost) return;
  scrollerHost.replaceChildren();
  scrollerHost.scrollTop = 0;
}
