"use client";

import * as React from "react";
import { cn } from "@/shared/lib/cn";
import { getStaticImagePlaceholder } from "@/shared/lib/imagePlaceholders";

const loadedImageUrls = new Set<string>();

export function markImageLoaded(src: string | undefined | null) {
  if (src) {
    loadedImageUrls.add(src);
  }
}

export function isImageCachedLoaded(src: string | undefined | null): boolean {
  if (!src) return false;
  if (src.startsWith("data:")) return true;
  return loadedImageUrls.has(src);
}

/**
 * Low-priority idle prefetch for adjacent carousel/wizard images so switching
 * photos transitions with zero network wait.
 */
export function prefetchProgressiveImages(urls: readonly string[]): () => void {
  if (typeof window === "undefined") return () => {};

  const pending = urls.filter((url) => url && !isImageCachedLoaded(url));
  if (pending.length === 0) return () => {};

  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    for (const url of pending) {
      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => markImageLoaded(url);
      img.src = url;
    }
  };

  if (typeof window.requestIdleCallback === "function") {
    const idleId = window.requestIdleCallback(run, { timeout: 1500 });
    return () => {
      cancelled = true;
      window.cancelIdleCallback(idleId);
    };
  }

  const timerId = window.setTimeout(run, 180);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}

function derivePlaceholderFitClass(imgClassName?: string): string {
  const parts: string[] = [];
  if (imgClassName?.includes("object-contain")) {
    parts.push("object-contain");
  } else {
    parts.push("object-cover");
  }
  if (imgClassName?.includes("object-top")) {
    parts.push("object-top");
  } else if (imgClassName?.includes("object-center")) {
    parts.push("object-center");
  }
  return parts.join(" ");
}

export interface ProgressiveImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "placeholder"> {
  /** Optional explicit tiny placeholder URL/data-URI; defaults to auto-resolved static LQIP */
  placeholderSrc?: string;
  /** Classes applied to the outer relative wrapper */
  wrapperClassName?: string;
  /** Optional extra attributes applied to the outer wrapper (e.g. data-state, aria-hidden) */
  wrapperDataState?: string;
  wrapperAriaHidden?: boolean;
  /** Optional extra classes for the tiny LQIP placeholder image */
  placeholderClassName?: string;
}

export function ProgressiveImage({
  src,
  alt,
  className,
  wrapperClassName,
  wrapperDataState,
  wrapperAriaHidden,
  placeholderSrc,
  placeholderClassName,
  decoding = "async",
  onLoad,
  onError,
  ...rest
}: ProgressiveImageProps) {
  const srcString = typeof src === "string" ? src : undefined;
  const resolvedLqip = placeholderSrc ?? getStaticImagePlaceholder(srcString);
  const [loadedSrc, setLoadedSrc] = React.useState<string | null>(() =>
    isImageCachedLoaded(srcString) ? (srcString ?? null) : null
  );
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  const isLoaded = Boolean(
    srcString && (loadedSrc === srcString || isImageCachedLoaded(srcString))
  );

  React.useEffect(() => {
    if (!srcString) return;
    if (isImageCachedLoaded(srcString)) {
      setLoadedSrc(srcString);
      return;
    }
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      markImageLoaded(srcString);
      setLoadedSrc(srcString);
    }
  }, [srcString]);

  const handleLoad = React.useCallback(
    (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
      if (srcString) {
        markImageLoaded(srcString);
        setLoadedSrc(srcString);
      }
      onLoad?.(e);
    },
    [onLoad, srcString]
  );

  const handleError = React.useCallback(
    (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
      if (srcString) {
        setLoadedSrc(srcString);
      }
      onError?.(e);
    },
    [onError, srcString]
  );

  const fitClass = derivePlaceholderFitClass(className);

  return (
    <span
      className={cn("progressive-img-shell", wrapperClassName)}
      data-state={wrapperDataState}
      aria-hidden={wrapperAriaHidden}
    >
      {resolvedLqip ? (
        <img
          src={resolvedLqip}
          alt=""
          aria-hidden="true"
          decoding="sync"
          data-loaded={isLoaded ? "true" : "false"}
          className={cn("progressive-img-lqip", fitClass, placeholderClassName)}
        />
      ) : (
        <span
          aria-hidden="true"
          data-loaded={isLoaded ? "true" : "false"}
          className="progressive-img-shimmer"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        decoding={decoding}
        onLoad={handleLoad}
        onError={handleError}
        data-loaded={isLoaded ? "true" : "false"}
        className={cn("progressive-img-main", className)}
        {...rest}
      />
    </span>
  );
}
