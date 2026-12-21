import type { PromptItem, UploadItem } from "@/types/journal";

/**
 * Compresses and resizes a user-selected image file to WebP (max 1200px)
 * for fast mobile loading and efficient Supabase Storage usage.
 */
export async function compressImageToWebP(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<{ blob: Blob; dataUrl: string }> {
  const imageBitmap = await createImageBitmap(file);
  const { width, height } = imageBitmap;

  let targetWidth = width;
  let targetHeight = height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      targetWidth = maxDimension;
      targetHeight = Math.round((height / width) * maxDimension);
    } else {
      targetHeight = maxDimension;
      targetWidth = Math.round((width / height) * maxDimension);
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("Failed to encode WebP image"));
      },
      "image/webp",
      quality
    );
  });

  const dataUrl = canvas.toDataURL("image/webp", quality);
  return { blob, dataUrl };
}

/**
 * Generates and downloads a 1080x1920 Story Card PNG on HTML5 Canvas.
 */
export async function downloadStoryCardPng(
  item: UploadItem,
  prompt: PromptItem
): Promise<void> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Crisp white background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Cobalt outer border
  ctx.strokeStyle = "#0000FF";
  ctx.lineWidth = 20;
  ctx.strokeRect(56, 56, canvas.width - 112, canvas.height - 112);

  // Header text
  ctx.fillStyle = "#0000FF";
  ctx.font = 'bold 92px "Micro 5", monospace';
  ctx.fillText("27 NEWTON", 110, 195);
  ctx.font = 'bold 34px "Space Mono", monospace';
  ctx.fillText(`FIELD JOURNAL  •  ${prompt.code}`, 110, 260);

  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      // Framed square photo
      ctx.strokeStyle = "#0000FF";
      ctx.lineWidth = 10;
      ctx.drawImage(img, 110, 340, 860, 860);
      ctx.strokeRect(110, 340, 860, 860);

      // Caption & metadata
      ctx.fillStyle = "#0000FF";
      ctx.font = 'bold 46px "Cal Sans", sans-serif';
      ctx.fillText(item.caption.slice(0, 34), 110, 1320);
      if (item.caption.length > 34) {
        ctx.fillText(item.caption.slice(34, 68), 110, 1385);
      }

      ctx.font = '32px "Space Mono", monospace';
      ctx.fillText(`◎ ${item.location || "Outdoors"}  •  ${item.author}`, 110, 1480);
      ctx.fillText(
        `${item.timeTag || "Golden Hour"}  •  ${item.weatherTag || "Cloudy"}`,
        110,
        1540
      );
      ctx.fillText("27newton.com", 110, 1780);

      const link = document.createElement("a");
      link.download = `27newton-${prompt.code.replace("#", "")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      resolve();
    };
    img.onerror = () => reject(new Error("Failed to load image for Story Card"));
    img.src = item.image;
  });
}
