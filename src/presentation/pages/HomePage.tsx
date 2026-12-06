import { useEffect, useRef, useState, type MouseEvent, type TouchEvent } from "react"
import { Link } from "react-router-dom"
import bannerVideo from "../../assets/30703-383980330.mp4"
import { container } from "../../infrastructure/composition/container.ts"
import { useCart } from "../cart/cart-context.ts"
import { useCatalog } from "../catalog/catalog-context.ts"
import { slugify } from "../../domain/catalog/slug.ts"
import { normalizeStoreProfile } from "../../domain/catalog/store-media.ts"
import { ProductCarousel } from "../components/ProductCarousel.tsx"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  VolumeIcon,
  VolumeMuteIcon,
  WhatsAppIcon,
} from "../components/Icons.tsx"

const BENEFITS_BANNER = "/images/beneficios-banner.png"

function useNarrowScreen() {
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 720px)").matches)

  useEffect(() => {
    const media = window.matchMedia("(max-width: 720px)")
    const sync = () => setNarrow(media.matches)
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  return narrow
}


type HeroSlide = {
  src: string
  kind: "video" | "cover" | "benefits"
  alt: string
}

function CategoryRow({
  label,
  items,
  className,
}: {
  label: string
  items: { name: string; href: string; src: string }[]
  className?: string
}) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(0)

  return (
    <section className={className ? `home-cats ${className}` : "home-cats"} aria-label={label}>
      <div
        className="home-cats__row"
        ref={rowRef}
        onScroll={(event) => {
          const node = event.currentTarget
          const next = Math.round(node.scrollLeft / Math.max(node.clientWidth, 1))
          setPage(next > 1 ? 1 : next)
        }}
      >
        {items.map((item) => (
          <Link key={item.name} className="home-cats__item" to={item.href}>
            <img src={item.src} alt={item.name} />
            <span className="home-cats__name">{item.name}</span>
            <span className="home-cats__more">VER MÁS</span>
          </Link>
        ))}
      </div>
      <div className="home-cats__dots" role="tablist" aria-label={label}>
        {[0, 1].map((index) => (
          <button
            key={index}
            type="button"
            role="tab"
            aria-selected={page === index}
            aria-label={`${index + 1} de 2`}
            className={page === index ? "home-cats__dot is-active" : "home-cats__dot"}
            onClick={() => {
              const node = rowRef.current
              if (!node) return
              node.scrollTo({ left: index * node.clientWidth, behavior: "smooth" })
            }}
          />
        ))}
      </div>
    </section>
  )
}

export function HomePage() {
  useCatalog()
  const cart = useCart()
  const store = normalizeStoreProfile(container.getStore())
  const home = store.home
  const narrow = useNarrowScreen()
  const sections = container.getHomeSections()
  const videos = store.videos
  const storySrc = videos.story.url

  const remoteHero = home.heroSlides.filter((slide) => slide.src.trim())
  const slides: HeroSlide[] = remoteHero.length
    ? remoteHero.map((slide) => ({
      src: narrow && slide.mobileSrc.trim() && slide.kind !== "video" ? slide.mobileSrc : slide.src,
      kind: slide.kind === "video" ? "video" : slide.fit === "contain" ? "benefits" : "cover",
      alt: slide.alt.trim() || `Campaña de ${store.name}`,
    }))
    : [
      {
        src: bannerVideo,
        kind: "video",
        alt: `Campaña de ${store.name}`,
      },
      ...(store.banner
        ? [{ src: store.banner, kind: "cover" as const, alt: `Portada de ${store.name}` }]
        : []),
      {
        src: BENEFITS_BANNER,
        kind: "benefits",
        alt: `Portada de ${store.name}`,
      },
    ]

  const [slideIndex, setSlideIndex] = useState(0)
  const [storyOpen, setStoryOpen] = useState(false)
  const [storyMuted, setStoryMuted] = useState(false)
  const [topTab, setTopTab] = useState<"el" | "ella">("ella")
  const [collectionIndex, setCollectionIndex] = useState(0)

  const showStory = videos.story.enabled && Boolean(storySrc)

  const bannerVideoRef = useRef<HTMLVideoElement>(null)
  const storyVideoRef = useRef<HTMLVideoElement>(null)
  const touchStartX = useRef<number | null>(null)
  const collectionTouchX = useRef<number | null>(null)
  const collectionSwiped = useRef(false)
  const pauseAutoplay = useRef(false)
  const restartingBanner = useRef(false)

  const currentSlide = slides[slideIndex] ?? slides[0]
  const isVideoSlide = currentSlide?.kind === "video"
  const slidesRef = useRef(slides)
  slidesRef.current = slides

  const whatsappHref = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(
    `Hola ${store.name}, quiero hacer un pedido.`,
  )}`

  function goSlide(next: number) {
    const total = slides.length
    if (total === 0) return
    setSlideIndex((next + total) % total)
  }

  function goCollection(next: number) {
    const total = home.collections.length || 1
    setCollectionIndex((next + total) % total)
  }

  function onCollectionTouchStart(event: TouchEvent) {
    collectionTouchX.current = event.touches[0]?.clientX ?? null
    collectionSwiped.current = false
  }

  function onCollectionTouchEnd(event: TouchEvent) {
    const start = collectionTouchX.current
    collectionTouchX.current = null
    if (start == null) return
    const delta = event.changedTouches[0].clientX - start
    if (Math.abs(delta) < 40) return
    collectionSwiped.current = true
    goCollection(collectionIndex + (delta < 0 ? 1 : -1))
  }

  function onCollectionClick(event: MouseEvent) {
    if (!collectionSwiped.current) return
    event.preventDefault()
    collectionSwiped.current = false
  }

  useEffect(() => {
    const node = bannerVideoRef.current
    if (!node) return
    if (!isVideoSlide) {
      node.pause()
      return
    }
    node.muted = true
    let cancelled = false
    const play = () => {
      if (cancelled) return
      restartingBanner.current = false
      void node.play().catch(() => undefined)
    }
    if (node.ended || node.currentTime > 0.05) {
      restartingBanner.current = true
      const onSeeked = () => {
        node.removeEventListener("seeked", onSeeked)
        play()
      }
      node.addEventListener("seeked", onSeeked)
      node.currentTime = 0
    } else {
      play()
    }
    return () => {
      cancelled = true
    }
  }, [isVideoSlide])

  useEffect(() => {
    if (slides.length < 2) return
    const timer = window.setInterval(() => {
      if (pauseAutoplay.current) return
      setSlideIndex((current) => {
        const list = slidesRef.current
        if (list[current]?.kind === "video") return current
        return (current + 1) % list.length
      })
    }, 7000)
    return () => window.clearInterval(timer)
  }, [slides.length])

  return (
    <div className="page home-page">
      <section
        className={`store-hero ${isVideoSlide ? "is-video" : currentSlide?.kind === "benefits" ? "is-benefits" : ""
          }`}
        id="portada"
        onMouseEnter={() => {
          pauseAutoplay.current = true
        }}
        onMouseLeave={() => {
          pauseAutoplay.current = false
        }}
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null
          pauseAutoplay.current = true
        }}
        onTouchEnd={(event) => {
          const start = touchStartX.current
          touchStartX.current = null
          pauseAutoplay.current = false
          if (start == null) return
          const delta = event.changedTouches[0].clientX - start
          if (delta > 40) goSlide(slideIndex - 1)
          if (delta < -40) goSlide(slideIndex + 1)
        }}
      >
        {slides.map((slide, index) =>
          slide.kind === "video" ? (
            <video
              key={slide.src}
              ref={bannerVideoRef}
              className={`store-hero__media ${index === slideIndex ? "is-active" : ""}`}
              src={slide.src}
              autoPlay
              muted
              playsInline
              preload="auto"
              aria-label={slide.alt}
              onEnded={() => {
                if (restartingBanner.current) return
                const node = bannerVideoRef.current
                if (pauseAutoplay.current && node) {
                  restartingBanner.current = true
                  const onSeeked = () => {
                    node.removeEventListener("seeked", onSeeked)
                    restartingBanner.current = false
                    void node.play().catch(() => undefined)
                  }
                  node.addEventListener("seeked", onSeeked)
                  node.currentTime = 0
                  return
                }
                goSlide(index + 1)
              }}
            />
          ) : (
            <img
              key={slide.src}
              className={`store-hero__media ${slide.kind === "benefits" ? "is-contain" : ""} ${index === slideIndex ? "is-active" : ""
                }`}
              src={slide.src}
              alt={index === slideIndex ? slide.alt : ""}
              referrerPolicy="no-referrer"
            />
          ),
        )}
        {slides.length > 1 ? (
          <>
            <button
              type="button"
              className="store-hero__arrow is-prev"
              aria-label="Banner anterior"
              onClick={() => goSlide(slideIndex - 1)}
            >
              <ChevronLeftIcon />
            </button>
            <button
              type="button"
              className="store-hero__arrow is-next"
              aria-label="Siguiente banner"
              onClick={() => goSlide(slideIndex + 1)}
            >
              <ChevronRightIcon />
            </button>
            <div className="store-hero__dots" role="tablist" aria-label="Banners">
              {slides.map((slide, index) => (
                <button
                  key={slide.src}
                  type="button"
                  role="tab"
                  aria-selected={index === slideIndex}
                  className={index === slideIndex ? "is-active" : ""}
                  aria-label={`Banner ${index + 1}`}
                  onClick={() => setSlideIndex(index)}
                />
              ))}
            </div>
          </>
        ) : null}
      </section>

      <div className="campaign-ribbon" role="region" aria-label="Envío nacional">
        <p>
          {home.campaignEmphasis ? <strong>{home.campaignEmphasis}</strong> : null} {home.campaignLead}
        </p>
        <p>{home.campaignDetail}</p>
      </div>

      <section className="home-promo" aria-label="Promociones">
        {home.promos.filter((promo) => promo.image).map((promo) => (
          <Link key={promo.title} className="home-promo__card" to={promo.href || "/"}>
            <img src={promo.image} alt={promo.title} />
            <span className="home-promo__overlay">
              <span className="home-promo__title">{promo.title}</span>
              <span className="home-promo__btn">{promo.action || "VER TODO"}</span>
            </span>
          </Link>
        ))}
      </section>

      <section className="home-top" aria-label="Lo más top">
        <h2 className="home-top__title">{home.topTitle}</h2>
        <div className="home-top__bar">
          <div className="home-top__tabs" role="tablist" aria-label={home.topTitle}>
            <button
              type="button"
              role="tab"
              aria-selected={topTab === "el"}
              className={topTab === "el" ? "home-top__tab is-active" : "home-top__tab"}
              onClick={() => setTopTab("el")}
            >
              {home.topForHim}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={topTab === "ella"}
              className={topTab === "ella" ? "home-top__tab is-active" : "home-top__tab"}
              onClick={() => setTopTab("ella")}
            >
              {home.topForHer}
            </button>
          </div>
          <Link className="home-top__all" to={topTab === "ella" ? "/c/ropa-de-nina" : "/c/ropa-de-nino"}>
            VER TODO
          </Link>
        </div>
        <ProductCarousel
          key={topTab}
          products={
            sections.find((section) => section.category.slug === (topTab === "ella" ? "ropa-de-nina" : "ropa-de-nino"))
              ?.products ?? []
          }
        />
      </section>

      <section className="home-brands" aria-label="Marcas destacadas">
        <h2 className="home-brands__title">{home.brandsTitle}</h2>
        {(() => {
          const validBrands = home.brands.filter((brand) => brand.image)
          if (!validBrands.length) return null
          const catalogBrands = container.listBrands()
          const repeatCount = Math.max(1, Math.ceil(8 / validBrands.length))
          const group = Array.from({ length: repeatCount }, () => validBrands).flat()
          const durationSec = Math.max(18, group.length * 3.8)
          return (
            <div className="home-brands__marquee">
              <div
                className="home-brands__track"
                style={{ animationDuration: `${durationSec}s` }}
              >
                {[0, 1].map((copy) => (
                  <div key={copy} className="home-brands__group" aria-hidden={copy === 1}>
                    {group.map((brand, index) => {
                      const fx = brand.focusX ?? 50
                      const fy = brand.focusY ?? 50
                      const z = brand.zoom ?? 1
                      const matched =
                        catalogBrands.find((item) => item.id === brand.brandId) ??
                        catalogBrands.find((item) => item.slug === slugify(brand.name))
                      const targetHref = matched ? `/m/${matched.slug}` : brand.href || "/"
                      const displayName = matched?.name || brand.name
                      return (
                        <Link
                          key={`${copy}-${index}-${displayName}`}
                          className="home-brands__item"
                          to={targetHref}
                          title={displayName}
                          tabIndex={copy === 1 ? -1 : 0}
                        >
                          <img
                            src={brand.image}
                            alt={displayName}
                            style={{
                              objectPosition: `${fx}% ${fy}%`,
                              transform: z > 1 ? `scale(${z})` : undefined,
                              transformOrigin: `${fx}% ${fy}%`,
                            }}
                          />
                        </Link>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          )
        })()}
      </section>

      <section className="home-collections" aria-label="Colecciones">
        <h2 className="home-collections__title">{home.collectionsTitle}</h2>
        <div
          className="home-collections__slider"
          onTouchStart={onCollectionTouchStart}
          onTouchEnd={onCollectionTouchEnd}
          onClickCapture={onCollectionClick}
        >
          <div
            className="home-collections__track"
            style={{ transform: `translate3d(-${collectionIndex * 100}%, 0, 0)` }}
          >
            {home.collections.filter((item) => item.image).map((item, index) => (
              <Link
                key={item.title}
                className="home-collections__slide"
                to={item.href || "/"}
                aria-hidden={index !== collectionIndex}
                tabIndex={index === collectionIndex ? 0 : -1}
              >
                <picture>
                  <source media="(max-width: 1024px)" srcSet={item.mobileImage || item.image} />
                  <img src={item.image} alt={item.title} />
                </picture>
                <span className="home-collections__overlay">
                  <span className="home-collections__name">{item.title}</span>
                  <span className="home-collections__btn">VER TODO</span>
                </span>
              </Link>
            ))}
          </div>
          <button
            type="button"
            className="home-collections__arrow is-prev"
            aria-label="Colección anterior"
            onClick={() => goCollection(collectionIndex - 1)}
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            className="home-collections__arrow is-next"
            aria-label="Colección siguiente"
            onClick={() => goCollection(collectionIndex + 1)}
          >
            <ChevronRightIcon />
          </button>
          <div className="home-collections__dots" role="tablist" aria-label="Colecciones">
            {home.collections.filter((item) => item.image).map((item, index) => (
              <button
                key={item.title}
                type="button"
                role="tab"
                aria-selected={index === collectionIndex}
                aria-label={`${index + 1} de ${home.collections.length}`}
                className={index === collectionIndex ? "home-collections__dot is-active" : "home-collections__dot"}
                onClick={() => setCollectionIndex(index)}
              />
            ))}
          </div>
        </div>
      </section>

      <CategoryRow
        label="Categorías de niña"
        items={home.girlFigures.filter((item) => item.image).map((item) => ({ name: item.name, href: item.href, src: item.image }))}
      />
      <CategoryRow
        label="Categorías de niño"
        className="home-cats--next"
        items={home.boyFigures.filter((item) => item.image).map((item) => ({ name: item.name, href: item.href, src: item.image }))}
      />

      <section className="home-split" aria-label="Infantil y básicos">
        {home.splits.filter((banner) => banner.image).map((banner) => (
          <article key={banner.title} className="home-split__card">
            <img src={banner.image} alt={banner.title} />
            <div className="home-split__overlay">
              <p className="home-split__title">{banner.title}</p>
              <div className="home-split__actions">
                {banner.links.map((link) => (
                  <Link
                    key={link.label}
                    className={link.wide ? "home-split__btn is-wide" : "home-split__btn"}
                    to={link.href || "/"}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </article>
        ))}
      </section>

      <div className={`home-floaters ${cart.isOpen ? "is-hidden" : ""}`}>
        <a
          className="whatsapp-bubble"
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          aria-label="Escribir por WhatsApp"
        >
          <span className="whatsapp-bubble__ring">
            <WhatsAppIcon />
          </span>
          <span className="whatsapp-bubble__label">WhatsApp</span>
        </a>
        {showStory ? (
          <button
            type="button"
            className="story-bubble"
            onClick={() => setStoryOpen(true)}
            aria-label="Ver video en vivo de Báez Studio"
          >
            <div className="story-bubble__ring">
              <video
                key={storySrc}
                src={storySrc ?? undefined}
                autoPlay
                loop
                muted
                playsInline
                className="story-bubble__preview"
              />
            </div>
            <span className="story-bubble__label">
              <span className="live-dot" />
              {videos.story.title || "Ver Reel"}
            </span>
          </button>
        ) : null}
      </div>

      {showStory && storyOpen ? (
        <div className="story-modal" onClick={() => setStoryOpen(false)}>
          <div className="story-modal__dialog" onClick={(event) => event.stopPropagation()}>
            <div className="story-modal__header">
              <div className="story-modal__brand">
                <img src={store.logo} alt="" className="story-modal__logo" />
                <div>
                  <strong>{store.name}</strong>
                  <small>{videos.story.description || "Novedades en tienda"}</small>
                </div>
              </div>
              <div className="story-modal__actions">
                <button
                  type="button"
                  className="story-modal__btn"
                  onClick={() => setStoryMuted((value) => !value)}
                  aria-label="Sonido"
                >
                  {storyMuted ? <VolumeMuteIcon /> : <VolumeIcon />}
                </button>
                <button type="button" className="story-modal__btn" onClick={() => setStoryOpen(false)} aria-label="Cerrar">
                  <CloseIcon />
                </button>
              </div>
            </div>
            <div className="story-modal__body">
              <video
                key={storySrc}
                ref={storyVideoRef}
                src={storySrc ?? undefined}
                autoPlay
                loop
                muted={storyMuted}
                playsInline
                className="story-modal__video"
              />
            </div>
            <div className="story-modal__footer">
              <a
                className="btn btn--whatsapp"
                href={`https://wa.me/${store.whatsapp}?text=${encodeURIComponent(
                  `Hola ${store.name}, vi su reel y quiero hacer un pedido.`,
                )}`}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon />
                <span>Preguntar por este look</span>
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

