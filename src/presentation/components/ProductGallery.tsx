import { useEffect, useRef, useState, type PointerEvent } from "react"
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react"

type ProductGalleryProps = {
  productName: string
  activePhoto: string | null
  photos: string[]
  video: string | null
  showingVideo: boolean
  onSelectPhoto: (photo: string) => void
  onSelectVideo: () => void
}

export function ProductGallery({
  productName,
  activePhoto,
  photos,
  video,
  showingVideo,
  onSelectPhoto,
  onSelectVideo,
}: ProductGalleryProps) {
  const stageRef = useRef<HTMLButtonElement>(null)
  const lightboxStageRef = useRef<HTMLDivElement>(null)
  const [hoverZoom, setHoverZoom] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxZoomed, setLightboxZoomed] = useState(false)

  const currentIndex = activePhoto ? photos.indexOf(activePhoto) : -1
  const hasMultiplePhotos = photos.length > 1

  function stepPhoto(delta: number) {
    if (!hasMultiplePhotos) return
    const base = currentIndex >= 0 ? currentIndex : 0
    const next = (base + delta + photos.length) % photos.length
    setLightboxZoomed(false)
    onSelectPhoto(photos[next])
  }

  useEffect(() => {
    if (!lightboxOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxOpen(false)
        setLightboxZoomed(false)
      } else if (event.key === "ArrowRight" && photos.length > 1) {
        const base = activePhoto ? photos.indexOf(activePhoto) : 0
        const next = ((base >= 0 ? base : 0) + 1) % photos.length
        setLightboxZoomed(false)
        onSelectPhoto(photos[next])
      } else if (event.key === "ArrowLeft" && photos.length > 1) {
        const base = activePhoto ? photos.indexOf(activePhoto) : 0
        const next = ((base >= 0 ? base : 0) - 1 + photos.length) % photos.length
        setLightboxZoomed(false)
        onSelectPhoto(photos[next])
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [lightboxOpen, activePhoto, photos, onSelectPhoto])

  function updateOrigin(node: HTMLElement | null, clientX: number, clientY: number, varPrefix: string) {
    if (!node) return
    const rect = node.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100))
    const y = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100))
    node.style.setProperty(`--${varPrefix}-x`, `${x.toFixed(2)}%`)
    node.style.setProperty(`--${varPrefix}-y`, `${y.toFixed(2)}%`)
  }

  function handleStagePointerEnter(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "mouse") return
    updateOrigin(stageRef.current, event.clientX, event.clientY, "zoom")
    setHoverZoom(true)
  }

  function handleStagePointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "mouse") return
    updateOrigin(stageRef.current, event.clientX, event.clientY, "zoom")
    if (!hoverZoom) setHoverZoom(true)
  }

  function handleStagePointerLeave() {
    setHoverZoom(false)
  }

  function openLightbox() {
    if (!activePhoto) return
    setHoverZoom(false)
    setLightboxZoomed(false)
    setLightboxOpen(true)
  }

  function closeLightbox() {
    setLightboxOpen(false)
    setLightboxZoomed(false)
  }

  function handleLightboxMove(event: PointerEvent<HTMLDivElement>) {
    if (!lightboxZoomed || event.pointerType !== "mouse") return
    updateOrigin(lightboxStageRef.current, event.clientX, event.clientY, "lb-zoom")
  }

  function toggleLightboxZoom(event: PointerEvent<HTMLImageElement>) {
    event.stopPropagation()
    if (!lightboxZoomed) {
      updateOrigin(lightboxStageRef.current, event.clientX, event.clientY, "lb-zoom")
      setLightboxZoomed(true)
    } else {
      setLightboxZoomed(false)
    }
  }

  return (
    <div className="gallery">
      <div className={`gallery__main ${!showingVideo && !activePhoto ? "is-empty" : ""}`}>
        {showingVideo ? (
          <video
            src={video ?? undefined}
            controls
            playsInline
            preload="metadata"
            poster={activePhoto ?? undefined}
          />
        ) : activePhoto ? (
          <button
            ref={stageRef}
            type="button"
            className={`gallery__stage ${hoverZoom ? "is-zooming" : ""}`}
            aria-label={`Ampliar imagen de ${productName}`}
            onPointerEnter={handleStagePointerEnter}
            onPointerMove={handleStagePointerMove}
            onPointerLeave={handleStagePointerLeave}
            onClick={openLightbox}
          >
            <img src={activePhoto} alt={productName} draggable={false} />
          </button>
        ) : (
          <span>Báez Studio</span>
        )}
      </div>

      {(video || photos.length > 1) && (
        <div className="gallery__thumbs">
          {video ? (
            <button
              type="button"
              className={`gallery__thumb-video ${showingVideo ? "is-active" : ""}`}
              onClick={onSelectVideo}
            >
              <video src={video} muted playsInline preload="metadata" />
              <em>Video</em>
            </button>
          ) : null}
          {photos.map((image) => (
            <button
              key={image}
              type="button"
              className={!showingVideo && image === activePhoto ? "is-active" : ""}
              onClick={() => onSelectPhoto(image)}
            >
              <img src={image} alt="" />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && activePhoto ? (
        <div
          className="product-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada de ${productName}`}
          onClick={closeLightbox}
        >
          <div className="product-lightbox__bar" onClick={(event) => event.stopPropagation()}>
            <span className="product-lightbox__count">
              {hasMultiplePhotos && currentIndex >= 0 ? `${currentIndex + 1} / ${photos.length}` : productName}
            </span>
            <div className="product-lightbox__actions">
              <button
                type="button"
                className="product-lightbox__btn"
                aria-label={lightboxZoomed ? "Alejar imagen" : "Acercar imagen"}
                onClick={() => setLightboxZoomed((value) => !value)}
              >
                {lightboxZoomed ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
              </button>
              <button
                type="button"
                className="product-lightbox__btn"
                aria-label="Cerrar vista ampliada"
                onClick={closeLightbox}
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {hasMultiplePhotos ? (
            <>
              <button
                type="button"
                className="product-lightbox__nav is-prev"
                aria-label="Foto anterior"
                onClick={(event) => {
                  event.stopPropagation()
                  stepPhoto(-1)
                }}
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                className="product-lightbox__nav is-next"
                aria-label="Foto siguiente"
                onClick={(event) => {
                  event.stopPropagation()
                  stepPhoto(1)
                }}
              >
                <ChevronRight size={24} />
              </button>
            </>
          ) : null}

          <div
            ref={lightboxStageRef}
            className={`product-lightbox__stage ${lightboxZoomed ? "is-zoomed" : ""}`}
            onPointerMove={handleLightboxMove}
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={activePhoto}
              alt={productName}
              draggable={false}
              onPointerUp={toggleLightboxZoom}
            />
          </div>

          {hasMultiplePhotos ? (
            <div className="product-lightbox__thumbs" onClick={(event) => event.stopPropagation()}>
              {photos.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  aria-label={`Ver foto ${index + 1}`}
                  className={image === activePhoto ? "is-active" : ""}
                  onClick={() => {
                    setLightboxZoomed(false)
                    onSelectPhoto(image)
                  }}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
