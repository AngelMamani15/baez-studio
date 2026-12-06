const SKIP_TYPES = new Set(["image/svg+xml", "image/gif"])
const ALREADY_SMALL_WEBP_BYTES = 250 * 1024

export async function compressImageToWebp(
  file: File,
  options: { maxDimension?: number; quality?: number } = {},
): Promise<File> {
  if (!file.type.startsWith("image/") || SKIP_TYPES.has(file.type)) {
    return file
  }
  if (file.type === "image/webp" && file.size <= ALREADY_SMALL_WEBP_BYTES) {
    return file
  }

  const maxDimension = options.maxDimension ?? 1600
  const quality = options.quality ?? 0.84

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

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((result) => resolve(result), "image/webp", quality)
      })
      if (!blob || blob.type !== "image/webp") return file
      if (scale === 1 && blob.size >= file.size) return file

      const baseName = file.name.replace(/\.[^.]+$/, "") || "imagen"
      return new File([blob], `${baseName}.webp`, { type: "image/webp" })
    } finally {
      release()
    }
  } catch {
    return file
  }
}

export function normalizeUploadPath(path: string, file: File): string {
  if (file.type !== "image/webp") return path
  if (/\.(png|jpe?g|bmp|tiff?)$/i.test(path)) {
    return path.replace(/\.(png|jpe?g|bmp|tiff?)$/i, ".webp")
  }
  return path
}

async function loadDrawableImage(file: File): Promise<{
  width: number
  height: number
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  release: () => void
}> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file)
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      release: () => bitmap.close(),
    }
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("read failed")))
    reader.onerror = () => reject(reader.error ?? new Error("read failed"))
    reader.readAsDataURL(file)
  })

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image()
    element.onload = () => resolve(element)
    element.onerror = () => reject(new Error("image load failed"))
    element.src = dataUrl
  })

  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    release: () => undefined,
  }
}
