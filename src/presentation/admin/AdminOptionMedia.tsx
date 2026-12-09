import { useEffect, useState } from "react"
import type { OptionMedia } from "../../domain/catalog/variants.ts"
import { emptyOptionMedia } from "../../domain/catalog/variants.ts"
import { variantOptionKey } from "../../domain/catalog/variants.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { isSupportedImageFile, sanitizeFileName } from "../../infrastructure/media/compress-image.ts"
import { showAdminError } from "./admin-alerts.ts"

const MAX_IMAGE_MB = 20
const MAX_VIDEO_MB = 80

function comboKey(color: string | null, size: string | null) {
  return variantOptionKey([
    ...(color ? [{ name: "Color", title: color }] : []),
    ...(size ? [{ name: "Tamaño", title: size }] : []),
  ])
}

export function AdminOptionMedia({
  colors,
  sizes,
  media,
  productId,
  onChange,
  onBusy,
}: {
  colors: string[]
  sizes: string[]
  media: Record<string, OptionMedia>
  productId: string
  onChange: (key: string, next: OptionMedia) => void
  onBusy: (busy: boolean) => void
}) {
  const [color, setColor] = useState(colors[0] ?? "")
  const [progress, setProgress] = useState<string | null>(null)
  const activeColor = colors.includes(color) ? color : (colors[0] ?? "")
  const rows = sizes.length ? sizes : [null]

  useEffect(() => {
    if (color && !colors.includes(color)) setColor(colors[0] ?? "")
  }, [color, colors])

  async function uploadImages(key: string, files: File[], presentation: boolean) {
    if (!files.length) return
    const images = files.filter(isSupportedImageFile)
    if (!images.length) {
      await showAdminError("Archivo inválido", "Sube imágenes JPG, PNG, WEBP o HEIC.")
      return
    }
    if (images.some((file) => file.size > MAX_IMAGE_MB * 1024 * 1024)) {
      await showAdminError("Imagen muy pesada", `Cada foto debe pesar ${MAX_IMAGE_MB} MB o menos.`)
      return
    }
    const draft = media[key] ?? emptyOptionMedia()
    onBusy(true)
    setProgress(presentation ? "Subiendo presentación…" : `Subiendo ${images.length} fotos…`)
    try {
      const stamp = Date.now()
      const urls = await Promise.all(
        images.map((file, index) => {
          const safe = sanitizeFileName(file.name, "foto.jpg")
          return container.storage.uploadImage(file, `products/${productId}/variantes/${stamp}-${index}-${safe}`)
        }),
      )
      if (presentation) onChange(key, { ...draft, image: urls[0] ?? draft.image })
      else {
        onChange(key, {
          ...draft,
          gallery: [...draft.gallery, ...urls],
          image: draft.image ?? urls[0] ?? null,
        })
      }
    } catch {
      await showAdminError("No se pudieron subir las imágenes", "Revisa Storage e inténtalo de nuevo.")
    } finally {
      setProgress(null)
      onBusy(false)
    }
  }

  async function uploadVideo(key: string, file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith("video/")) {
      await showAdminError("Archivo inválido", "Sube un video MP4, WebM o MOV.")
      return
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      await showAdminError("Video muy pesado", `Usa un archivo de ${MAX_VIDEO_MB} MB o menos.`)
      return
    }
    const draft = media[key] ?? emptyOptionMedia()
    onBusy(true)
    setProgress("Subiendo video…")
    try {
      const safeName = file.name.replace(/[^\w.-]+/g, "_").slice(0, 80) || "video.mp4"
      const url = await container.storage.uploadFileWithProgress(
        file,
        `products/${productId}/variantes/video-${Date.now()}-${safeName}`,
        (percent) => setProgress(`Subiendo video ${percent}%`),
      )
      onChange(key, { ...draft, video: url })
    } catch {
      await showAdminError("No se pudo subir el video", "Revisa Storage y el formato del archivo.")
    } finally {
      setProgress(null)
      onBusy(false)
    }
  }

  return (
    <section className="admin-option-media">
      <header>
        <h2>Fotos y video por color</h2>
        <p className="admin-form__hint">
          Elige un color y carga la presentación, las fotos y el video de cada talla disponible.
        </p>
      </header>
      {colors.length === 0 && sizes.length === 0 ? (
        <p className="admin-form__hint">Escribe un color y sus tallas en la tabla para cargar las fotos.</p>
      ) : (
        <>
          {colors.length > 0 ? (
            <div className="admin-option-media__chips" role="tablist" aria-label="Colores">
              {colors.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={item === activeColor}
                  className={item === activeColor ? "is-active" : ""}
                  onClick={() => setColor(item)}
                >
                  <small>Color</small>
                  {item}
                </button>
              ))}
            </div>
          ) : null}
          <div className="admin-option-media__sizes">
            {rows.map((size) => {
              const key = comboKey(activeColor || null, size)
              const draft = media[key] ?? emptyOptionMedia()
              return (
                <article key={key || "general"} className="admin-option-media__size">
                  <h3>{size ? `Talla ${size}` : activeColor || "Fotos"}</h3>
                  <MediaFields
                    draft={draft}
                    onChange={(next) => onChange(key, next)}
                    onImages={(files, presentation) => uploadImages(key, files, presentation)}
                    onVideo={(file) => uploadVideo(key, file)}
                  />
                </article>
              )
            })}
          </div>
          {progress ? <p className="admin-form__hint">{progress}</p> : null}
        </>
      )}
    </section>
  )
}

function MediaFields({
  draft,
  onChange,
  onImages,
  onVideo,
}: {
  draft: OptionMedia
  onChange: (next: OptionMedia) => void
  onImages: (files: File[], presentation: boolean) => void
  onVideo: (file: File | undefined) => void
}) {
  return (
    <div className="admin-option-media__panel">
      <div className="admin-option-media__cover">
        {draft.image ? <img src={draft.image} alt="" /> : <span>Sin presentación</span>}
        <div>
          <strong>Imagen de presentación</strong>
          <label className="btn btn--outline">
            Subir presentación
            <input
              type="file"
              accept="image/*,.heic,.heif"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) onImages([file], true)
                event.target.value = ""
              }}
            />
          </label>
        </div>
      </div>
      <div>
        <strong>Conjunto de imágenes</strong>
        <label className="btn btn--outline">
          Agregar fotos
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              event.target.value = ""
              onImages(files, false)
            }}
          />
        </label>
        {draft.gallery.length > 0 ? (
          <ul className="admin-gallery__list">
            {draft.gallery.map((image) => (
              <li key={image}>
                <img src={image} alt="" />
                {draft.image === image ? <em>Presentación</em> : null}
                <div>
                  {draft.image !== image ? (
                    <button type="button" onClick={() => onChange({ ...draft, image })}>
                      Presentación
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="is-danger"
                    onClick={() =>
                      onChange({
                        ...draft,
                        gallery: draft.gallery.filter((item) => item !== image),
                        image: draft.image === image ? (draft.gallery.find((item) => item !== image) ?? null) : draft.image,
                      })
                    }
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="admin-form__hint">Todavía no hay fotos para esta talla.</p>
        )}
      </div>
      <div>
        <strong>Video</strong>
        <div className="admin-gallery__pick">
          <label className="btn btn--outline">
            {draft.video ? "Cambiar video" : "Subir video"}
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ""
                onVideo(file)
              }}
            />
          </label>
          {draft.video ? (
            <button type="button" className="btn btn--outline" onClick={() => onChange({ ...draft, video: null })}>
              Quitar video
            </button>
          ) : null}
        </div>
        {draft.video ? <video className="admin-product-video" src={draft.video} controls playsInline preload="metadata" /> : null}
      </div>
    </div>
  )
}
