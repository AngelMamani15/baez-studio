import { useEffect, useRef, useState, type CSSProperties } from "react"
import { Link } from "react-router-dom"
import type { Product, ProductVariation } from "../../domain/catalog/entities.ts"
import { formatPen } from "../../domain/catalog/money.ts"
import { discountPercent, findVariant, isOptionAvailable, isPurchasable, selectedCompareAt, selectedImage, selectedUnitPrice } from "../../domain/catalog/pricing.ts"
import { mediaForSelection } from "../../domain/catalog/option-media.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { useCart } from "../cart/cart-context.ts"

const WISH_KEY = "daily-store.wishlist"
const SIZE_NAME = /talla|tama[nñ]o|size|medida/i
const COLOR_NAME = /color|colour|tono/i
const NAMED_COLORS: Record<string, string> = {
  negro: "#1a1a1a",
  blanco: "#ffffff",
  rojo: "#c0392b",
  azul: "#2f6fbe",
  rosado: "#f4a7b9",
  rosa: "#f4a7b9",
  verde: "#3d8b6e",
  amarillo: "#f2d15a",
  beige: "#d8c3a5",
  marron: "#7a5230",
  cafe: "#7a5230",
  gris: "#9a9a9a",
  morado: "#7b4b9a",
  naranja: "#e67a2e",
  celeste: "#8ec5de",
  turquesa: "#8ec5de",
  coral: "#ef6f61",
  vino: "#6e2430",
  lila: "#c5b3e6",
  fucsia: "#d63a86",
  mostaza: "#d4a017",
  nude: "#e6cbb8",
  arena: "#e4d2b6",
}
const LIGHT_COLORS = new Set(["blanco", "amarillo", "beige", "arena", "nude", "hueso", "crema"])

function plain(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

function colorHex(title: string) {
  const key = plain(title)
  const named = Object.entries(NAMED_COLORS).find(([name]) => key.includes(name))
  if (named) return named[1]
  let hash = 0
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return `hsl(${hash % 360} 42% 46%)`
}

function isLightColor(title: string) {
  const key = plain(title)
  return [...LIGHT_COLORS].some((name) => key.includes(name))
}

function variationBy(product: Product, pattern: RegExp): ProductVariation | null {
  return product.variations.find((variation) => pattern.test(variation.name)) ?? null
}

function firstSelection(product: Product) {
  const selection: Record<string, string> = {}
  for (const variation of product.variations) {
    const available = variation.options.find((option) =>
      isOptionAvailable(product, selection, variation.name, option.title),
    )
    const pick = available ?? variation.options[0]
    if (pick) selection[variation.name] = pick.title
  }
  return selection
}

function readWishlist() {
  try {
    const parsed = JSON.parse(localStorage.getItem(WISH_KEY) ?? "[]") as unknown
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []
  } catch {
    return []
  }
}

export function ProductCard({ product }: { product: Product }) {
  const cart = useCart()
  const [photo, setPhoto] = useState(0)
  const [selection, setSelection] = useState(() => firstSelection(product))
  const [focus, setFocus] = useState<string | null>(null)
  const pack = mediaForSelection(product, selection, focus)
  const photos = pack.photos
  const colorVariation = variationBy(product, COLOR_NAME)
  const sizeVariation = variationBy(product, SIZE_NAME)
  const brandName = container.listBrands().find((brand) => brand.id === product.brandId)?.name
  const brand =
    brandName || container.listCategories().find((category) => category.id === product.categoryId)?.name || ""
  const videoRef = useRef<HTMLVideoElement>(null)
  const sizesRef = useRef<HTMLDivElement>(null)
  const [saved, setSaved] = useState(false)
  const [moreSizes, setMoreSizes] = useState(false)
  const [videoOn, setVideoOn] = useState(false)
  const [notice, setNotice] = useState("")

  useEffect(() => {
    setSaved(readWishlist().includes(product.id))
  }, [product.id])

  useEffect(() => {
    const node = sizesRef.current
    if (!node) return
    const update = () => setMoreSizes(node.scrollWidth > node.clientWidth + 4)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [product.id, sizeVariation?.options.length])

  const activePhoto = Math.min(photo, Math.max(photos.length - 1, 0))
  const price = selectedUnitPrice(product, selection)
  const compareAt = selectedCompareAt(product, selection)
  const percent = discountPercent(price, compareAt)
  const visibleColors = colorVariation?.options.slice(0, 3) ?? []
  const extraColors = Math.max((colorVariation?.options.length ?? 0) - visibleColors.length, 0)

  function showPhoto(next: number) {
    if (photos.length < 2) return
    setPhoto((next + photos.length) % photos.length)
  }

  function choose(variation: ProductVariation, title: string) {
    const base = { ...selection }
    if (variation === colorVariation && sizeVariation) delete base[sizeVariation.name]
    if (!isOptionAvailable(product, base, variation.name, title)) return
    const next = { ...base, [variation.name]: title }
    if (sizeVariation && !next[sizeVariation.name]) {
      const size = sizeVariation.options.find((option) =>
        isOptionAvailable(product, next, sizeVariation.name, option.title),
      )
      if (size) next[sizeVariation.name] = size.title
    }
    setSelection(next)
    setFocus(variation.name)
    setPhoto(0)
    setNotice("")
    setVideoOn(false)
  }

  function toggleSaved() {
    const current = readWishlist()
    const next = current.includes(product.id)
      ? current.filter((id) => id !== product.id)
      : [...current, product.id]
    localStorage.setItem(WISH_KEY, JSON.stringify(next))
    setSaved(next.includes(product.id))
  }

  function playVideo() {
    if (!pack.video) return
    setVideoOn(true)
    const node = videoRef.current
    if (!node) return
    node.currentTime = 0
    void node.play().catch(() => undefined)
  }

  function stopVideo() {
    setVideoOn(false)
    videoRef.current?.pause()
  }

  function addToCart() {
    if (!isPurchasable(product, selection)) {
      setNotice(sizeVariation ? "Elige una talla disponible." : "Esta opción no está disponible.")
      return
    }
    const variant = findVariant(product, selection)
    cart.addLine({
      productId: product.id,
      variantId: variant?.id ?? null,
      name: product.name,
      image: pack.image ?? selectedImage(product, selection) ?? photos[activePhoto] ?? null,
      options: Object.entries(selection).map(([name, title]) => ({ name, title })),
      unitPrice: price,
      unitCost: product.cost ?? null,
      quantity: 1,
    })
  }

  return (
    <article className={`product-card${videoOn ? " is-video" : ""}`} onMouseEnter={playVideo} onMouseLeave={stopVideo}>
      <div className="product-card__media">
        <Link className="product-card__photo-link" to={`/p/${product.id}`} aria-label={product.name}>
          {photos.length ? (
            photos.map((src, index) => (
              <img
                key={src}
                src={src}
                alt={index === activePhoto ? product.name : ""}
                className={index === activePhoto ? "is-active" : undefined}
                loading={index === 0 ? "lazy" : "eager"}
              />
            ))
          ) : (
            <span className="product-card__fallback">Báez Studio</span>
          )}
        </Link>
        {pack.video ? (
          <video
            ref={videoRef}
            className="product-card__video"
            src={pack.video}
            muted
            loop
            playsInline
            preload="none"
          />
        ) : null}
        {percent !== null ? <span className="product-card__off">{percent}%</span> : null}
        {photos.length > 1 ? (
          <>
            <button
              type="button"
              className="product-card__arrow is-prev"
              aria-label="Foto anterior"
              onClick={() => showPhoto(activePhoto - 1)}
            >
              <ArrowIcon flip />
            </button>
            <button
              type="button"
              className="product-card__arrow is-next"
              aria-label="Foto siguiente"
              onClick={() => showPhoto(activePhoto + 1)}
            >
              <ArrowIcon />
            </button>
            <div className="product-card__dots">
              {photos.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  className={index === activePhoto ? "is-active" : undefined}
                  aria-label={`Ver foto ${index + 1}`}
                  onClick={() => setPhoto(index)}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>

      <Link className="product-card__info" to={`/p/${product.id}`}>
        {brand || compareAt !== null ? (
          <span className="product-card__line">
            <span className="product-card__brand">{brand}</span>
            {compareAt !== null ? <s className="product-card__compare">{formatPen(compareAt)}</s> : <span />}
          </span>
        ) : null}
        <span className="product-card__line">
          <h3>{product.name}</h3>
          <strong className="product-card__sale">{formatPen(price)}</strong>
        </span>
      </Link>

      <div className="product-card__colors">
        {visibleColors.length ? (
          <div className="product-card__swatches">
            {visibleColors.map((option) => {
              const selected = selection[colorVariation?.name ?? ""] === option.title
              const style: CSSProperties = option.image
                ? { backgroundImage: `url("${option.image}")` }
                : { backgroundColor: colorHex(option.title) }
              return (
                <button
                  key={option.title}
                  type="button"
                  className={`product-card__swatch${selected ? " is-active" : ""}${isLightColor(option.title) ? " is-light" : ""}`}
                  style={style}
                  title={option.title}
                  aria-label={option.title}
                  aria-pressed={selected}
                  onClick={() => colorVariation && choose(colorVariation, option.title)}
                />
              )
            })}
            {extraColors > 0 ? (
              <Link className="product-card__more-colors" to={`/p/${product.id}`}>
                + {extraColors} {extraColors === 1 ? "COLOR" : "COLORES"}
              </Link>
            ) : null}
          </div>
        ) : (
          <span />
        )}
        <button
          type="button"
          className={`product-card__wish${saved ? " is-saved" : ""}`}
          aria-label={saved ? "Quitar de guardados" : "Guardar"}
          aria-pressed={saved}
          onClick={toggleSaved}
        >
          <HeartIcon filled={saved} />
        </button>
      </div>

      <div className="product-card__buybox">
        {sizeVariation && sizeVariation.options.length > 0 ? (
          <div className="product-card__sizes">
            <span>Talla</span>
            <div className="product-card__size-row">
              <div className="product-card__size-list" ref={sizesRef}>
                {sizeVariation.options.map((option) => {
                  const selected = selection[sizeVariation.name] === option.title
                  const available = isOptionAvailable(product, selection, sizeVariation.name, option.title)
                  return (
                    <button
                      key={option.title}
                      type="button"
                      className={`product-card__size${selected ? " is-selected" : ""}`}
                      aria-pressed={selected}
                      disabled={!available}
                      onClick={() => choose(sizeVariation, option.title)}
                    >
                      {option.title}
                    </button>
                  )
                })}
              </div>
              {moreSizes ? (
                <button
                  type="button"
                  className="product-card__size-more"
                  aria-label="Ver más tallas"
                  onClick={() => sizesRef.current?.scrollBy({ left: 72, behavior: "smooth" })}
                >
                  ›
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
        <button type="button" className="product-card__buy" onClick={addToCart}>
          COMPRAR AHORA
        </button>
        {notice ? <p className="product-card__notice">{notice}</p> : null}
      </div>
    </article>
  )
}

function ArrowIcon({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M1 6h10M6.5 1.5L11 6l-4.5 4.5" />
    </svg>
  )
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}
