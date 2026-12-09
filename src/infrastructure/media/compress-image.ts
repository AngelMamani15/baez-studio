const SKIP_TYPES = new Set(["image/svg+xml", "image/gif"])
const ALREADY_SMALL_WEBP_BYTES = 250 * 1024
const IMAGE_EXT_PATTERN = /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i

export function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith("image/")) return true
  return IMAGE_EXT_PATTERN.test(file.name)
}

export function sanitizeFileName(name: string, fallback = "archivo") {
  const cleaned = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w.-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80)
  return cleaned || fallback
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((result) => resolve(result), mimeType, quality)
    } catch {
      resolve(null)
    }
  })
}

export async function compressImageToWebp(
  file: File,
  options: { maxDimension?: number; quality?: number } = {},
): Promise<File> {
  if (!isSupportedImageFile(file) || SKIP_TYPES.has(file.type)) {
    return file
  }
  if (file.type === "image/webp" && file.size <= ALREADY_SMALL_WEBP_BYTES) {
    return file
  }

  const maxDimension = options.maxDimension ?? 1600
  const quality = options.quality ?? 0.84
  const isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name)

  try {
    const { width, height, draw, release } = await loadDrawableImage(file)
    try {
      const longest = Math.max(width, height)
      const scale = longest > maxDimension ? maxDimension / longest : 1
      const targetWidth = Math.max(1, Math.round(width * scale))
      const targetHeight = Math.max(1, Math.round(height * scale))

      const canvas = document.createElement("canvas")
      canvas.width = targetWidth
      canvas.height = targetHeight
      const ctx = canvas.getContext("2d")
      if (!ctx) return file

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = "high"
      draw(ctx, targetWidth, targetHeight)

      // Prefer WebP; on iOS Safari (where canvas.toBlob('image/webp') falls back to PNG), encode as JPEG
      let blob = await canvasToBlob(canvas, "image/webp", quality)
      let targetMime = "image/webp"
      let targetExt = "webp"

      if (!blob || blob.type !== "image/webp") {
        // Fill white background before JPEG encoding in case source had transparency
        const jpegCanvas = document.createElement("canvas")
        jpegCanvas.width = targetWidth
        jpegCanvas.height = targetHeight
        const jpegCtx = jpegCanvas.getContext("2d")
        if (jpegCtx) {
          jpegCtx.fillStyle = "#ffffff"
          jpegCtx.fillRect(0, 0, targetWidth, targetHeight)
          jpegCtx.drawImage(canvas, 0, 0)
          blob = await canvasToBlob(jpegCanvas, "image/jpeg", 0.86)
        } else {
          blob = await canvasToBlob(canvas, "image/jpeg", 0.86)
        }
        targetMime = "image/jpeg"
        targetExt = "jpg"
      }

      if (!blob) return file
      if (!isHeic && scale === 1 && blob.size >= file.size) return file

      const baseName = sanitizeFileName(file.name.replace(/\.[^.]+$/, ""), "imagen")
      return new File([blob], `${baseName}.${targetExt}`, { type: targetMime })
    } finally {
      release()
    }
  } catch {
    return file
  }
}

export function normalizeUploadPath(path: string, file: File): string {
  const parts = path.split("/")
  const rawName = parts.pop() ?? "archivo"
  let safe = sanitizeFileName(rawName, "archivo")
  if (file.type === "image/webp" && /\.(png|jpe?g|bmp|tiff?|heic|heif)$/i.test(safe)) {
    safe = safe.replace(/\.(png|jpe?g|bmp|tiff?|heic|heif)$/i, ".webp")
  } else if (file.type === "image/jpeg" && /\.(png|bmp|tiff?|heic|heif)$/i.test(safe)) {
    safe = safe.replace(/\.(png|bmp|tiff?|heic|heif)$/i, ".jpg")
  }
  return [...parts, safe].join("/")
}

async function loadDrawableImage(file: File): Promise<{
  width: number
  height: number
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  release: () => void
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        release: () => bitmap.close(),
      }
    } catch {
      // Fallback to HTMLImageElement (handles iOS Safari edge cases with HEIC/EXIF)
    }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error("image load failed"))
      element.src = objectUrl
    })
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      release: () => URL.revokeObjectURL(objectUrl),
    }
  } catch (err) {
    URL.revokeObjectURL(objectUrl)
    throw err
  }
}
