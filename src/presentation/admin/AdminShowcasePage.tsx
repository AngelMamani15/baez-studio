import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { Link } from "react-router-dom"
import type { Category } from "../../domain/catalog/entities.ts"
import type { StoreHome } from "../../domain/catalog/store-home.ts"
import { normalizeStoreProfile } from "../../domain/catalog/store-media.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { isSupportedImageFile } from "../../infrastructure/media/compress-image.ts"
import { useCatalog } from "../catalog/catalog-context.ts"
import { showAdminError } from "./admin-alerts.ts"
import { BrandCropModal } from "./BrandCropModal.tsx"

const MAX_IMAGE_MB = 20
const MAX_VIDEO_MB = 40

function liveHome() {
  return normalizeStoreProfile(container.getStore()).home
}

export function AdminShowcasePage() {
  const catalogVersion = useCatalog()
  const categories = container.listCategories()
  const catalogBrands = container.listBrands()
  const [home, setHome] = useState(liveHome)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [brandCrop, setBrandCrop] = useState<{ index: number; file?: File } | null>(null)
  const homeRef = useRef(home)
  const dirtyRef = useRef(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const savingRef = useRef(false)
  const pendingRef = useRef(false)

  useEffect(() => {
    if (dirtyRef.current) return
    const next = liveHome()
    homeRef.current = next
    setHome(next)
  }, [catalogVersion])

  async function persistNow() {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current)
      saveTimer.current = null
    }
    if (savingRef.current) {
      pendingRef.current = true
      return
    }
    const draft = homeRef.current
    savingRef.current = true
    setBusy(true)
    try {
      const current = normalizeStoreProfile(container.getStore())
      await container.saveStore({ ...current, home: draft })
      if (homeRef.current === draft) {
        dirtyRef.current = false
        setSaved(true)
      }
    } catch {
      await showAdminError("No se pudo guardar la portada", "Revisa Firestore e inténtalo de nuevo.")
    } finally {
      savingRef.current = false
      setBusy(false)
      if (pendingRef.current) {
        pendingRef.current = false
        void persistNow()
      }
    }
  }

  function saveSoon() {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      void persistNow()
    }, 500)
  }

  function update(next: StoreHome) {
    dirtyRef.current = true
    homeRef.current = next
    setHome(next)
    setSaved(false)
    saveSoon()
  }

  function setText<K extends keyof StoreHome>(key: K, value: StoreHome[K]) {
    update({ ...home, [key]: value })
  }

  async function upload(file: File | undefined, folder: string, accept: "image" | "video" = "image") {
    if (!file) return null
    const valid = accept === "video" ? file.type.startsWith("video/") : isSupportedImageFile(file)
    if (!valid) {
      await showAdminError(
        "Archivo inválido",
        accept === "video" ? "Sube un video MP4." : "Sube una imagen (JPG, PNG o WEBP).",
      )
      return null
    }
    const limit = accept === "video" ? MAX_VIDEO_MB : MAX_IMAGE_MB
    if (file.size > limit * 1024 * 1024) {
      await showAdminError("Archivo muy pesado", `Usa un archivo de ${limit} MB o menos.`)
      return null
    }
    return container.storage.uploadFile(file, `store/home/${folder}-${Date.now()}-${file.name}`)
  }

  return (
    <div className="admin-screen admin-showcase">
      <section className="admin-store-hero">
        <div>
          <p className="admin-kicker">Portada</p>
          <h1>Banners, marcas y avisos</h1>
          <p>Estos textos e imágenes salen de Firebase. Cada cambio se publica solo. Si no lo ves en la tienda, pulsa Guardar portada.</p>
          <div className="admin-store-hero__actions">
            <button type="button" className="btn" disabled={busy} onClick={() => void persistNow()}>
              {busy ? "Guardando…" : "Guardar portada"}
            </button>
            <Link className="btn btn--outline" to="/" target="_blank" rel="noreferrer">
              Ver tienda
            </Link>
            <b className={`admin-store-status ${busy ? "is-busy" : saved ? "is-ok" : ""}`}>
              {busy ? "Guardando…" : saved ? "Publicado" : "Listo para editar"}
            </b>
          </div>
        </div>
      </section>

      <section className="admin-store-panel admin-form">
        <header>
          <div>
            <p className="admin-kicker">Inicio</p>
            <h2>Banner principal</h2>
          </div>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() =>
              update({
                ...home,
                heroSlides: [...home.heroSlides, { kind: "image", src: "", mobileSrc: "", alt: "", fit: "cover" }],
              })
            }
          >
            Agregar
          </button>
        </header>
        <p className="admin-form__hint">
          Es el carrusel de arriba del inicio. El primero se ve al entrar. Si lo dejas vacío, sigue el video que ya está en la tienda.
        </p>
        <div className="admin-showcase__grid">
        {home.heroSlides.map((slide, index) => (
          <article key={`${slide.src}-${index}`} className="admin-showcase__card">
            <label>
              Tipo
              <select
                value={slide.kind}
                onChange={(event) =>
                  update({
                    ...home,
                    heroSlides: replaceAt(home.heroSlides, index, {
                      ...slide,
                      kind: event.target.value === "video" ? "video" : "image",
                    }),
                  })
                }
              >
                <option value="image">Imagen</option>
                <option value="video">Video</option>
              </select>
            </label>
            <ImageField
              src={slide.src}
              label={slide.kind === "video" ? "Video" : "Escritorio"}
              accept={slide.kind === "video" ? "video/mp4,video/webm" : "image/*"}
              onPick={async (file) => {
                const src = await upload(file, "hero", slide.kind === "video" ? "video" : "image")
                if (!src) return
                update({ ...home, heroSlides: replaceAt(home.heroSlides, index, { ...slide, src }) })
              }}
            />
            {slide.kind === "image" ? (
              <ImageField
                src={slide.mobileSrc}
                label="Móvil"
                onPick={async (file) => {
                  const mobileSrc = await upload(file, "hero-movil")
                  if (!mobileSrc) return
                  update({ ...home, heroSlides: replaceAt(home.heroSlides, index, { ...slide, mobileSrc }) })
                }}
              />
            ) : null}
            <label>
              Texto alternativo
              <input
                value={slide.alt}
                onChange={(event) =>
                  update({ ...home, heroSlides: replaceAt(home.heroSlides, index, { ...slide, alt: event.target.value }) })
                }
              />
            </label>
            {slide.kind === "image" ? (
              <label>
                Ajuste
                <select
                  value={slide.fit}
                  onChange={(event) =>
                    update({
                      ...home,
                      heroSlides: replaceAt(home.heroSlides, index, {
                        ...slide,
                        fit: event.target.value === "contain" ? "contain" : "cover",
                      }),
                    })
                  }
                >
                  <option value="cover">Cubrir el banner</option>
                  <option value="contain">Mostrar la imagen completa</option>
                </select>
              </label>
            ) : null}
            <div className="admin-showcase__line">
              <button type="button" onClick={() => update({ ...home, heroSlides: moveItem(home.heroSlides, index, -1) })}>
                Subir
              </button>
              <button type="button" onClick={() => update({ ...home, heroSlides: moveItem(home.heroSlides, index, 1) })}>
                Bajar
              </button>
              <button
                type="button"
                onClick={() => update({ ...home, heroSlides: home.heroSlides.filter((_, itemIndex) => itemIndex !== index) })}
              >
                Quitar
              </button>
            </div>
          </article>
        ))}
        </div>
      </section>

      <section className="admin-store-panel admin-form">
        <header>
          <div>
            <p className="admin-kicker">Barra superior</p>
            <h2>Avisos</h2>
          </div>
          <button type="button" className="btn btn--outline" onClick={() => update({ ...home, announcements: [...home.announcements, ""] })}>
            Agregar aviso
          </button>
        </header>
        {home.announcements.map((notice, index) => (
          <label key={index}>
            Aviso {index + 1}
            <span className="admin-showcase__line">
              <input
                value={notice}
                onChange={(event) => {
                  const announcements = home.announcements.map((item, itemIndex) =>
                    itemIndex === index ? event.target.value : item,
                  )
                  update({ ...home, announcements })
                }}
              />
              <button type="button" onClick={() => update({ ...home, announcements: home.announcements.filter((_, itemIndex) => itemIndex !== index) })}>
                Quitar
              </button>
            </span>
          </label>
        ))}
      </section>

      <section className="admin-store-panel admin-form">
        <header>
          <div>
            <p className="admin-kicker">Franja roja</p>
            <h2>Campaña</h2>
          </div>
        </header>
        <label>
          Texto destacado
          <input value={home.campaignEmphasis} onChange={(event) => setText("campaignEmphasis", event.target.value)} />
        </label>
        <label>
          Resto de la primera línea
          <input value={home.campaignLead} onChange={(event) => setText("campaignLead", event.target.value)} />
        </label>
        <label>
          Segunda línea
          <input value={home.campaignDetail} onChange={(event) => setText("campaignDetail", event.target.value)} />
        </label>
      </section>

      <section className="admin-store-panel admin-form">
        <header>
          <div>
            <p className="admin-kicker">Títulos</p>
            <h2>Etiquetas de la portada</h2>
          </div>
        </header>
        <label>
          Lo más top
          <input value={home.topTitle} onChange={(event) => setText("topTitle", event.target.value)} />
        </label>
        <label>
          Pestaña él
          <input value={home.topForHim} onChange={(event) => setText("topForHim", event.target.value)} />
        </label>
        <label>
          Pestaña ella
          <input value={home.topForHer} onChange={(event) => setText("topForHer", event.target.value)} />
        </label>
        <label>
          Marcas
          <input value={home.brandsTitle} onChange={(event) => setText("brandsTitle", event.target.value)} />
        </label>
        <label>
          Colecciones
          <input value={home.collectionsTitle} onChange={(event) => setText("collectionsTitle", event.target.value)} />
        </label>
      </section>

      <CardList
        title="Banners de promoción"
        onAdd={() => update({ ...home, promos: [...home.promos, { title: "", image: "", href: "/c/", action: "VER TODO" }] })}
      >
        {home.promos.map((promo, index) => (
          <article key={index} className="admin-showcase__card">
            <ImageField
              src={promo.image}
              onPick={async (file) => {
                const image = await upload(file, "promo")
                if (!image) return
                update({ ...home, promos: home.promos.map((item, itemIndex) => (itemIndex === index ? { ...item, image } : item)) })
              }}
            />
            <label>
              Título
              <input value={promo.title} onChange={(event) => update({ ...home, promos: replaceAt(home.promos, index, { ...promo, title: event.target.value }) })} />
            </label>
            <LinkField
              value={promo.href}
              categories={categories}
              onChange={(href) => update({ ...home, promos: replaceAt(home.promos, index, { ...promo, href }) })}
            />
            <label>
              Botón
              <input value={promo.action} onChange={(event) => update({ ...home, promos: replaceAt(home.promos, index, { ...promo, action: event.target.value }) })} />
            </label>
            <button type="button" onClick={() => update({ ...home, promos: home.promos.filter((_, itemIndex) => itemIndex !== index) })}>Quitar</button>
          </article>
        ))}
      </CardList>

      <CardList
        title="Marcas"
        onAdd={() =>
          update({
            ...home,
            brands: [...home.brands, { name: "", image: "", href: "", brandId: "", focusX: 50, focusY: 50, zoom: 1 }],
          })
        }
      >
        {home.brands.map((brand, index) => {
          const selectedBrand = catalogBrands.find((item) => item.id === brand.brandId)
          return (
            <article key={index} className="admin-showcase__card">
              <ImageField
                src={brand.image}
                label="Subir y encuadrar"
                imageStyle={{
                  objectFit: "cover",
                  objectPosition: `${brand.focusX ?? 50}% ${brand.focusY ?? 50}%`,
                  transform: `scale(${brand.zoom ?? 1})`,
                  transformOrigin: `${brand.focusX ?? 50}% ${brand.focusY ?? 50}%`,
                }}
                onPick={async (file) => {
                  if (!file) return
                  if (!isSupportedImageFile(file)) {
                    await showAdminError("Archivo inválido", "Sube una imagen (JPG, PNG, WEBP o HEIC).")
                    return
                  }
                  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
                    await showAdminError("Archivo muy pesado", `Usa un archivo de ${MAX_IMAGE_MB} MB o menos.`)
                    return
                  }
                  setBrandCrop({ index, file })
                }}
              />
              <label className="admin-showcase__link-field">
                Marca
                <select
                  value={selectedBrand ? selectedBrand.id : ""}
                  onChange={(event) => {
                    const picked = catalogBrands.find((item) => item.id === event.target.value)
                    update({
                      ...home,
                      brands: replaceAt(home.brands, index, {
                        ...brand,
                        brandId: picked?.id ?? "",
                        name: picked?.name ?? brand.name,
                        href: picked ? `/m/${picked.slug}` : "",
                      }),
                    })
                  }}
                >
                  <option value="">Elegir marca del catálogo…</option>
                  {catalogBrands.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                {catalogBrands.length === 0 ? (
                  <small className="admin-form__hint">
                    Crea tus marcas primero en <Link to="/admin/marcas">Marcas</Link>.
                  </small>
                ) : selectedBrand ? (
                  <small className="admin-form__hint">Muestra los productos de {selectedBrand.name} (/m/{selectedBrand.slug})</small>
                ) : null}
              </label>
              <div className="admin-showcase__line">
                {brand.image ? (
                  <button type="button" onClick={() => setBrandCrop({ index })}>
                    Encuadrar
                  </button>
                ) : null}
                <button type="button" onClick={() => update({ ...home, brands: home.brands.filter((_, itemIndex) => itemIndex !== index) })}>
                  Quitar
                </button>
              </div>
            </article>
          )
        })}
      </CardList>

      {brandCrop && home.brands[brandCrop.index] ? (
        <BrandCropModal
          title={brandCrop.file ? "Recortar imagen de marca" : "Encuadrar imagen de marca"}
          file={brandCrop.file}
          src={home.brands[brandCrop.index].image}
          initialFocusX={brandCrop.file ? 50 : (home.brands[brandCrop.index].focusX ?? 50)}
          initialFocusY={brandCrop.file ? 50 : (home.brands[brandCrop.index].focusY ?? 50)}
          initialZoom={brandCrop.file ? 1 : (home.brands[brandCrop.index].zoom ?? 1)}
          onCancel={() => setBrandCrop(null)}
          onConfirm={async (result) => {
            const currentBrand = homeRef.current.brands[brandCrop.index]
            if (!currentBrand) {
              setBrandCrop(null)
              return
            }
            if (result.kind === "file") {
              const image = await upload(result.file, "marca")
              if (image) {
                update({
                  ...homeRef.current,
                  brands: replaceAt(homeRef.current.brands, brandCrop.index, {
                    ...currentBrand,
                    image,
                    focusX: 50,
                    focusY: 50,
                    zoom: 1,
                  }),
                })
              }
            } else {
              update({
                ...homeRef.current,
                brands: replaceAt(homeRef.current.brands, brandCrop.index, {
                  ...currentBrand,
                  focusX: result.focusX,
                  focusY: result.focusY,
                  zoom: result.zoom,
                }),
              })
            }
            setBrandCrop(null)
          }}
        />
      ) : null}

      <CardList
        title="Colecciones"
        onAdd={() => update({ ...home, collections: [...home.collections, { title: "", image: "", mobileImage: "", href: "/c/" }] })}
      >
        {home.collections.map((item, index) => (
          <article key={index} className="admin-showcase__card">
            <ImageField
              src={item.image}
              label="Escritorio"
              onPick={async (file) => {
                const image = await upload(file, "coleccion")
                if (!image) return
                update({ ...home, collections: replaceAt(home.collections, index, { ...item, image }) })
              }}
            />
            <ImageField
              src={item.mobileImage}
              label="Móvil"
              onPick={async (file) => {
                const mobileImage = await upload(file, "coleccion-movil")
                if (!mobileImage) return
                update({ ...home, collections: replaceAt(home.collections, index, { ...item, mobileImage }) })
              }}
            />
            <label>
              Título
              <input value={item.title} onChange={(event) => update({ ...home, collections: replaceAt(home.collections, index, { ...item, title: event.target.value }) })} />
            </label>
            <LinkField
              value={item.href}
              categories={categories}
              onChange={(href) => update({ ...home, collections: replaceAt(home.collections, index, { ...item, href }) })}
            />
            <button type="button" onClick={() => update({ ...home, collections: home.collections.filter((_, itemIndex) => itemIndex !== index) })}>Quitar</button>
          </article>
        ))}
      </CardList>

      <FigureList
        title="Figuras de niña"
        items={home.girlFigures}
        categories={categories}
        onChange={(girlFigures) => update({ ...home, girlFigures })}
        onUpload={(file) => upload(file, "nina")}
      />
      <FigureList
        title="Figuras de niño"
        items={home.boyFigures}
        categories={categories}
        onChange={(boyFigures) => update({ ...home, boyFigures })}
        onUpload={(file) => upload(file, "nino")}
      />

      <CardList
        title="Banners infantil y básicos"
        onAdd={() =>
          update({
            ...home,
            splits: [...home.splits, { title: "", image: "", links: [{ label: "", href: "/c/", wide: false }, { label: "", href: "/c/", wide: false }] }],
          })
        }
      >
        {home.splits.map((banner, index) => (
          <article key={index} className="admin-showcase__card">
            <ImageField
              src={banner.image}
              onPick={async (file) => {
                const image = await upload(file, "split")
                if (!image) return
                update({ ...home, splits: replaceAt(home.splits, index, { ...banner, image }) })
              }}
            />
            <label>
              Título
              <input value={banner.title} onChange={(event) => update({ ...home, splits: replaceAt(home.splits, index, { ...banner, title: event.target.value }) })} />
            </label>
            {banner.links.map((link, linkIndex) => (
              <div key={linkIndex} className="admin-showcase__pair">
                <label>
                  Botón
                  <input
                    value={link.label}
                    onChange={(event) => {
                      const links = banner.links.map((item, itemIndex) =>
                        itemIndex === linkIndex ? { ...item, label: event.target.value } : item,
                      )
                      update({ ...home, splits: replaceAt(home.splits, index, { ...banner, links }) })
                    }}
                  />
                </label>
                <LinkField
                  value={link.href}
                  categories={categories}
                  onChange={(href) => {
                    const links = banner.links.map((item, itemIndex) =>
                      itemIndex === linkIndex ? { ...item, href } : item,
                    )
                    update({ ...home, splits: replaceAt(home.splits, index, { ...banner, links }) })
                  }}
                />
              </div>
            ))}
            <button type="button" onClick={() => update({ ...home, splits: home.splits.filter((_, itemIndex) => itemIndex !== index) })}>Quitar</button>
          </article>
        ))}
      </CardList>

      <CardList
        title="Banners de categoría"
        onAdd={() => update({ ...home, categoryBanners: [...home.categoryBanners, { slug: "", left: "", right: "", mobile: "" }] })}
      >
        {home.categoryBanners.map((banner, index) => (
          <article key={index} className="admin-showcase__card">
            <CategorySlugField
              value={banner.slug}
              categories={categories}
              onChange={(slug) => update({ ...home, categoryBanners: replaceAt(home.categoryBanners, index, { ...banner, slug }) })}
            />
            <ImageField
              src={banner.left}
              label="Izquierda"
              onPick={async (file) => {
                const left = await upload(file, "categoria")
                if (!left) return
                update({ ...home, categoryBanners: replaceAt(home.categoryBanners, index, { ...banner, left }) })
              }}
            />
            <ImageField
              src={banner.right}
              label="Derecha"
              onPick={async (file) => {
                const right = await upload(file, "categoria")
                if (!right) return
                update({ ...home, categoryBanners: replaceAt(home.categoryBanners, index, { ...banner, right }) })
              }}
            />
            <ImageField
              src={banner.mobile}
              label="Móvil"
              onPick={async (file) => {
                const mobile = await upload(file, "categoria-movil")
                if (!mobile) return
                update({ ...home, categoryBanners: replaceAt(home.categoryBanners, index, { ...banner, mobile }) })
              }}
            />
            <button type="button" onClick={() => update({ ...home, categoryBanners: home.categoryBanners.filter((_, itemIndex) => itemIndex !== index) })}>Quitar</button>
          </article>
        ))}
      </CardList>
    </div>
  )
}

function replaceAt<T>(items: T[], index: number, next: T) {
  return items.map((item, itemIndex) => (itemIndex === index ? next : item))
}

function CardList({ title, onAdd, children }: { title: string; onAdd: () => void; children: ReactNode }) {
  return (
    <section className="admin-store-panel admin-form">
      <header>
        <div>
          <p className="admin-kicker">Imágenes</p>
          <h2>{title}</h2>
        </div>
        <button type="button" className="btn btn--outline" onClick={onAdd}>
          Agregar
        </button>
      </header>
      <div className="admin-showcase__grid">{children}</div>
    </section>
  )
}

function FigureList({
  title,
  items,
  categories,
  onChange,
  onUpload,
}: {
  title: string
  items: StoreHome["girlFigures"]
  categories: Category[]
  onChange: (items: StoreHome["girlFigures"]) => void
  onUpload: (file: File | undefined) => Promise<string | null>
}) {
  return (
    <CardList title={title} onAdd={() => onChange([...items, { name: "", image: "", href: "/c/" }])}>
      {items.map((item, index) => (
        <article key={index} className="admin-showcase__card">
          <ImageField
            src={item.image}
            onPick={async (file) => {
              const image = await onUpload(file)
              if (!image) return
              onChange(replaceAt(items, index, { ...item, image }))
            }}
          />
          <label>
            Nombre
            <input value={item.name} onChange={(event) => onChange(replaceAt(items, index, { ...item, name: event.target.value }))} />
          </label>
          <LinkField
            value={item.href}
            categories={categories}
            onChange={(href) => onChange(replaceAt(items, index, { ...item, href }))}
          />
          <button type="button" onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}>
            Quitar
          </button>
        </article>
      ))}
    </CardList>
  )
}

function buildCategoryOptions(categories: Category[]) {
  const ordered = [...categories].sort((left, right) => left.order - right.order)
  const ids = new Set(ordered.map((item) => item.id))
  const roots = ordered.filter((item) => !item.parentId || !ids.has(item.parentId))
  const options: { slug: string; href: string; label: string }[] = []
  for (const root of roots) {
    options.push({ slug: root.slug, href: `/c/${root.slug}`, label: root.name })
    for (const child of ordered) {
      if (child.parentId === root.id) {
        options.push({
          slug: child.slug,
          href: `/c/${child.slug}`,
          label: `↳ ${root.name} › ${child.name}`,
        })
      }
    }
  }
  return options
}

function LinkField({
  label = "Enlace",
  value,
  categories,
  onChange,
}: {
  label?: string
  value: string
  categories: Category[]
  onChange: (href: string) => void
}) {
  const options = buildCategoryOptions(categories)
  const known = value === "/" || options.some((opt) => opt.href === value)
  const [customMode, setCustomMode] = useState(false)
  const showCustom = customMode || (Boolean(value.trim()) && value !== "/c/" && !known)

  return (
    <label className="admin-showcase__link-field">
      {label}
      <select
        value={showCustom ? "__custom__" : known ? value : ""}
        onChange={(event) => {
          const picked = event.target.value
          if (picked === "__custom__") {
            setCustomMode(true)
          } else {
            setCustomMode(false)
            onChange(picked)
          }
        }}
      >
        <option value="">Elegir categoría o subcategoría…</option>
        <option value="/">Inicio (/)</option>
        <optgroup label="Categorías y subcategorías">
          {options.map((option) => (
            <option key={option.href} value={option.href}>
              {option.label}
            </option>
          ))}
        </optgroup>
        <option value="__custom__">Otro enlace personalizado…</option>
      </select>
      {showCustom ? (
        <input
          value={value}
          placeholder="/c/mi-categoria o /buscar?q=..."
          onChange={(event) => onChange(event.target.value)}
        />
      ) : null}
    </label>
  )
}

function CategorySlugField({
  value,
  categories,
  onChange,
}: {
  value: string
  categories: Category[]
  onChange: (slug: string) => void
}) {
  const options = buildCategoryOptions(categories)
  const known = options.some((opt) => opt.slug === value)

  return (
    <label className="admin-showcase__link-field">
      Categoría o subcategoría
      <select value={known ? value : ""} onChange={(event) => onChange(event.target.value)}>
        <option value="">Elegir categoría o subcategoría…</option>
        {options.map((option) => (
          <option key={option.slug} value={option.slug}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= items.length) return items
  const next = items.slice()
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  return next
}

function ImageField({
  src,
  label = "Imagen",
  accept = "image/*",
  imageStyle,
  onPick,
}: {
  src: string
  label?: string
  accept?: string
  imageStyle?: CSSProperties
  onPick: (file: File | undefined) => Promise<void>
}) {
  const isVideo = accept.startsWith("video")
  return (
    <label className="admin-showcase__image">
      {src && isVideo ? (
        <video src={src} muted playsInline />
      ) : src ? (
        <img src={src} alt="" style={imageStyle} />
      ) : (
        <span>{isVideo ? "Sin video" : "Sin imagen"}</span>
      )}
      <b>{label}</b>
      <input
        type="file"
        accept={accept}
        onChange={(event) => {
          const picked = event.target.files?.[0]
          event.target.value = ""
          void onPick(picked)
        }}
      />
    </label>
  )
}
