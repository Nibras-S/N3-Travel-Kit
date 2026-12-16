import html2canvas from "html2canvas";
import { toBlob } from "html-to-image";

function extractBackgroundUrls(node: HTMLElement): string[] {
  const urls: string[] = [];
  const elements = [node, ...Array.from(node.querySelectorAll<HTMLElement>("*"))];
  for (const el of elements) {
    const bg = el.style.backgroundImage || window.getComputedStyle(el).backgroundImage;
    if (!bg || bg === "none") continue;
    const matches = bg.matchAll(/url\(["']?([^"')]+)["']?\)/g);
    for (const match of matches) {
      if (match[1] && !match[1].startsWith("data:")) {
        urls.push(match[1]);
      }
    }
  }
  return urls;
}

async function waitForImages(node: HTMLElement): Promise<void> {
  const images = Array.from(node.querySelectorAll("img"));
  const bgUrls = extractBackgroundUrls(node);

  await Promise.all([
    ...images.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
        });
      }
      if (typeof img.decode === "function") {
        await img.decode().catch(() => {});
      }
    }),
    ...bgUrls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const probe = new Image();
          probe.crossOrigin = "anonymous";
          probe.onload = () => resolve();
          probe.onerror = () => resolve();
          probe.src = url;
        }),
    ),
  ]);
}

async function renderWebKitBlob(
  node: HTMLElement,
  options: { quality: number; pixelRatio: number; backgroundColor: string },
): Promise<Blob | null> {
  const width = node.offsetWidth;
  const height = node.offsetHeight;
  if (!width || !height) {
    throw new Error("Poster preview is not ready yet.");
  }

  node.setAttribute("data-poster-capture", "1");
  try {
    const canvas = await html2canvas(node, {
      useCORS: true,
      allowTaint: false,
      backgroundColor: options.backgroundColor,
      scale: options.pixelRatio,
      width,
      height,
      scrollX: 0,
      scrollY: 0,
      logging: false,
      onclone: (clonedDoc) => {
        const clonedTarget = clonedDoc.querySelector<HTMLElement>('[data-poster-capture="1"]');
        if (!clonedTarget) return;

        // Reset ancestor transforms/clipping (e.g. ScaledPosterPreview or off-screen Edit tab).
        let parent = clonedTarget.parentElement;
        while (parent && parent !== clonedDoc.body) {
          parent.style.transform = "none";
          parent.style.width = "auto";
          parent.style.height = "auto";
          parent.style.overflow = "visible";
          parent.style.opacity = "1";
          if (parent.style.position === "fixed") {
            parent.style.position = "static";
            parent.style.left = "0";
          }
          parent = parent.parentElement;
        }

        // Emulate object-fit: cover for html2canvas using background-image.
        for (const img of Array.from(clonedTarget.querySelectorAll<HTMLImageElement>("img"))) {
          const fit = img.style.objectFit || clonedDoc.defaultView?.getComputedStyle(img).objectFit;
          if (fit === "cover" && img.src) {
            const box = clonedDoc.createElement("div");
            box.style.cssText = img.style.cssText;
            box.style.backgroundImage = `url("${img.src}")`;
            box.style.backgroundSize = "cover";
            box.style.backgroundPosition = img.style.objectPosition || "center";
            box.style.backgroundRepeat = "no-repeat";
            img.replaceWith(box);
          }
        }
      },
    });

    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png", options.quality);
    });
  } finally {
    node.removeAttribute("data-poster-capture");
  }
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function renderPosterBlob(
  node: HTMLElement,
  pixelRatio = 2,
): Promise<Blob> {
  await document.fonts.ready;
  await waitForImages(node);

  const isMobile =
    typeof navigator !== "undefined" &&
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const isWebKit =
    typeof navigator !== "undefined" &&
    /iPhone|iPad|iPod|Safari/i.test(navigator.userAgent) &&
    !/Android/i.test(navigator.userAgent);

  const effectiveRatio = isMobile ? Math.min(pixelRatio, 1.25) : pixelRatio;
  const options = {
    quality: 1,
    pixelRatio: effectiveRatio,
    backgroundColor: "#ffffff",
  };

  const blob = isWebKit
    ? await renderWebKitBlob(node, options)
    : await toBlob(node, options);

  if (!blob) {
    throw new Error("Unable to render poster image.");
  }
  return blob;
}

export async function downloadPosterPng(
  node: HTMLElement,
  filename: string,
  pixelRatio = 2,
): Promise<void> {
  const blob = await renderPosterBlob(node, pixelRatio);
  triggerBlobDownload(blob, filename);
}

export function canSharePosterFiles(): boolean {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function"
  ) {
    return false;
  }
  try {
    const probe = new File([""], "poster.png", { type: "image/png" });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export async function sharePosterPng(
  node: HTMLElement,
  filename: string,
  title: string,
  pixelRatio = 2,
): Promise<File | null> {
  const blob = await renderPosterBlob(node, pixelRatio);
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return null;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return null;
      if (err instanceof Error && err.name === "NotAllowedError") {
        // iOS Safari expires user activation if rendering took >1s; let user tap once more with the ready file.
        return file;
      }
      throw err;
    }
  } else {
    triggerBlobDownload(blob, filename);
    return null;
  }
}

export async function shareReadyFile(file: File, title: string): Promise<void> {
  try {
    await navigator.share({ files: [file], title });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") return;
    throw err;
  }
}
