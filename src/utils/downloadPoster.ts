import { toBlob, toPng } from "html-to-image";

async function waitForImages(node: HTMLElement): Promise<void> {
  const images = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    images.map(async (img) => {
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
  );
}

export async function downloadPosterPng(
  node: HTMLElement,
  filename: string,
  pixelRatio = 2,
): Promise<void> {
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

  // WebKit/iOS Safari often omits <img> inside SVG <foreignObject> on the first pass.
  // A tiny low-res warm-up pass primes the resource cache without exceeding iOS memory/gesture limits.
  if (isWebKit) {
    await toPng(node, { ...options, pixelRatio: 0.25 }).catch(() => {});
  }

  const blob = await toBlob(node, options);
  if (!blob) {
    throw new Error("Unable to render poster image.");
  }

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
