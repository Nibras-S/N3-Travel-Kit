import { toPng } from "html-to-image";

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

  const options = {
    quality: 1,
    pixelRatio,
    backgroundColor: "#ffffff",
  };

  // WebKit/iOS Safari often omits <img> inside SVG <foreignObject> on the first pass.
  const isWebKit =
    typeof navigator !== "undefined" &&
    /iPhone|iPad|iPod|Safari/i.test(navigator.userAgent) &&
    !/Android/i.test(navigator.userAgent);

  if (isWebKit) {
    await toPng(node, options).catch(() => {});
  }

  const dataUrl = await toPng(node, options);
  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  link.click();
}
