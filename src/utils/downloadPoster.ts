import { toBlob, toSvg } from "html-to-image";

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
  const svgUrl = await toSvg(node, options);
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load SVG preview."));
    img.src = svgUrl;
  });
  if (typeof img.decode === "function") {
    await img.decode().catch(() => {});
  }
  // WebKit paints nested data: URLs inside <foreignObject> asynchronously after onload.
  await new Promise((resolve) => window.setTimeout(resolve, 180));

  const width = node.offsetWidth;
  const height = node.offsetHeight;
  if (!width || !height) {
    throw new Error("Poster preview is not ready yet.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * options.pixelRatio);
  canvas.height = Math.round(height * options.pixelRatio);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = options.backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", options.quality);
  });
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

  const effectiveRatio = isMobile ? Math.min(pixelRatio, 1.5) : pixelRatio;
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
): Promise<void> {
  const blob = await renderPosterBlob(node, pixelRatio);
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      throw err;
    }
  } else {
    triggerBlobDownload(blob, filename);
  }
}
