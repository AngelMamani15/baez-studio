import { useEffect, useRef, useState, type PointerEvent } from "react"

export const BRAND_CROP_WIDTH = 800
export const BRAND_CROP_HEIGHT = 600
const FRAME_RATIO = BRAND_CROP_WIDTH / BRAND_CROP_HEIGHT

export type BrandCropResult =
  | { kind: "file"; file: File }
  | { kind: "frame"; focusX: number; focusY: number; zoom: number }

type BrandCropModalProps = {
  title: string
  file?: File | null
  src?: string
  initialFocusX?: number
  initialFocusY?: number
  initialZoom?: number
  onCancel: () => void
  onConfirm: (result: BrandCropResult) => Promise<void> | void
}

export function BrandCropModal({
  title,
  file,
  src,
  initialFocusX = 50,
  initialFocusY = 50,
  initialZoom = 1,
  onCancel,
  onConfirm,
}: BrandCropModalProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [focusX, setFocusX] = useState(initialFocusX)
  const [focusY, setFocusY] = useState(initialFocusY)
  const [zoom, setZoom] = useState(initialZoom)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const dragRef = useRef<{ x: number; y: number; startFocusX: number; startFocusY: number } | null>(null)

  useEffect(() => {
    if (!file) return
    let cancelled = false
    const reader = new FileReader()
    reader.onload = () => {
      if (!cancelled && typeof reader.result === "string") {
        setDataUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
    return () => {
      cancelled = true
      reader.abort()
    }
  }, [file])

  const previewUrl = file ? dataUrl : (src ?? null)

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      startFocusX: focusX,
      startFocusY: focusY,
    }
    setDragging(true)
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = dragRef.current
    const box = stageRef.current?.getBoundingClientRect()
    if (!start || !box || !box.width || !box.height) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    const nextX = Math.min(100, Math.max(0, start.startFocusX - (dx / box.width) * (100 / zoom)))
    const nextY = Math.min(100, Math.max(0, start.startFocusY - (dy / box.height) * (100 / zoom)))
    setFocusX(Math.round(nextX * 10) / 10)
    setFocusY(Math.round(nextY * 10) / 10)
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (dragRef.current) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId)
      } catch {
        /* ignore */
      }
    }
    dragRef.current = null
    setDragging(false)
  }

  async function handleConfirm() {
    setBusy(true)
    try {
      if (file && imgRef.current) {
        const cropped = await renderCroppedBrandFile(imgRef.current, file.name, focusX, focusY, zoom)
        await onConfirm({ kind: "file", file: cropped })
      } else {
        await onConfirm({
          kind: "frame",
          focusX: Math.round(focusX),
          focusY: Math.round(focusY),
          zoom: Math.round(zoom * 100) / 100,
        })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-crop-modal" role="dialog" aria-modal="true" aria-label={title} onClick={onCancel}>
      <div className="admin-crop-modal__dialog" onClick={(event) => event.stopPropagation()}>
        <header className="admin-crop-modal__head">
          <div>
            <h3>{title}</h3>
            <p>Arrastra la imagen y ajusta el zoom para elegir qué parte se verá en el carrusel (4:3).</p>
          </div>
          <button type="button" className="admin-crop-modal__close" onClick={onCancel} aria-label="Cerrar">
            ×
          </button>
        </header>

        <div
          ref={stageRef}
          className={`admin-crop-modal__stage ${dragging ? "is-dragging" : ""}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {previewUrl ? (
            <img
              ref={imgRef}
              src={previewUrl}
              alt=""
              draggable={false}
              style={{
                objectPosition: `${focusX}% ${focusY}%`,
                transform: `scale(${zoom})`,
                transformOrigin: `${focusX}% ${focusY}%`,
              }}
            />
          ) : null}
          <div className="admin-crop-modal__grid" aria-hidden="true" />
        </div>

        <div className="admin-crop-modal__controls">
          <label>
            <span>Zoom: {Math.round(zoom * 100)}%</span>
            <input
              type="range"
              min="1"
              max="2.5"
              step="0.05"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
            />
          </label>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => {
              setFocusX(50)
              setFocusY(50)
              setZoom(1)
            }}
          >
            Centrar
          </button>
        </div>

        <footer className="admin-crop-modal__foot">
          <button type="button" className="btn btn--outline" disabled={busy} onClick={onCancel}>
            Cancelar
          </button>
          <button type="button" className="btn" disabled={busy || !previewUrl} onClick={() => void handleConfirm()}>
            {busy ? "Aplicando…" : file ? "Recortar y subir" : "Guardar encuadre"}
          </button>
        </footer>
      </div>
    </div>
  )
}

async function renderCroppedBrandFile(
  image: HTMLImageElement,
  originalName: string,
  focusX: number,
  focusY: number,
  zoom: number,
): Promise<File> {
  const natW = image.naturalWidth || BRAND_CROP_WIDTH
  const natH = image.naturalHeight || BRAND_CROP_HEIGHT
  const imgRatio = natW / natH

  // Base cover crop matching CSS object-fit: cover at object-position (focusX%, focusY%)
  let baseCropW = natW
  let baseCropH = natH
  if (imgRatio > FRAME_RATIO) {
    baseCropW = natH * FRAME_RATIO
  } else {
    baseCropH = natW / FRAME_RATIO
  }

  // Apply zoom around the focal point (focusX%, focusY%)
  const cropW = baseCropW / zoom
  const cropH = baseCropH / zoom

  const baseX = (natW - baseCropW) * (focusX / 100)
  const baseY = (natH - baseCropH) * (focusY / 100)

  const focusNatX = baseX + baseCropW * (focusX / 100)
  const focusNatY = baseY + baseCropH * (focusY / 100)

  const sx = Math.min(natW - cropW, Math.max(0, focusNatX - cropW * (focusX / 100)))
  const sy = Math.min(natH - cropH, Math.max(0, focusNatY - cropH * (focusY / 100)))

  const canvas = document.createElement("canvas")
  canvas.width = BRAND_CROP_WIDTH
  canvas.height = BRAND_CROP_HEIGHT
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("No se pudo crear el lienzo de recorte.")

  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, BRAND_CROP_WIDTH, BRAND_CROP_HEIGHT)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(image, sx, sy, cropW, cropH, 0, 0, BRAND_CROP_WIDTH, BRAND_CROP_HEIGHT)

  let blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), "image/webp", 0.9)
  })
  let mime = "image/webp"
  let ext = "webp"

  if (!blob || blob.type !== "image/webp") {
    blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), "image/jpeg", 0.9)
    })
    mime = "image/jpeg"
    ext = "jpg"
  }

  if (!blob) throw new Error("Error al exportar imagen.")

  const baseName = originalName.replace(/\.[^.]+$/, "") || "marca"
  return new File([blob], `${baseName}.${ext}`, { type: mime })
}
