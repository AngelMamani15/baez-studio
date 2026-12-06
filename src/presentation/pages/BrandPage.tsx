import { useEffect, useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import type { Product } from "../../domain/catalog/entities.ts"
import type { ProductSort } from "../../domain/catalog/search.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { useCatalog } from "../catalog/catalog-context.ts"
import { ProductCard } from "../components/ProductCard.tsx"

const PAGE_SIZE = 12
const SIZE_PATTERN = /talla|tamaño|size|medida/i

const SORTS: { id: ProductSort; label: string }[] = [
  { id: "relevance", label: "Recomendados" },
  { id: "newest", label: "Lo nuevo" },
  { id: "discount", label: "Mayor descuento" },
  { id: "price-desc", label: "Mayor precio" },
  { id: "price-asc", label: "Menor precio" },
]

function productSizes(product: Product) {
  const variation = product.variations.find((item) => SIZE_PATTERN.test(item.name))
  return variation?.options.map((option) => option.title) ?? []
}

function BrandCatalogView({ slug }: { slug: string }) {
  const brand = container.getBrandBySlug(slug)
  const brands = container.listBrands()
  const [sort, setSort] = useState<ProductSort>("newest")
  const [sortOpen, setSortOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [selectedSizes, setSelectedSizes] = useState<string[]>([])
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  useEffect(() => {
    if (!brand) return
    document.title = `${brand.name} · Báez Studio`
  }, [brand])

  const products = useMemo(
    () => (brand ? container.listBrandProducts(brand.id, sort) : []),
    [brand, sort],
  )

  const sizes = useMemo(() => {
    const found = new Set<string>()
    for (const product of products) {
      for (const size of productSizes(product)) found.add(size)
    }
    return [...found]
  }, [products])

  if (!brand) {
    return (
      <div className="page empty-state">
        <h1>Marca no encontrada</h1>
        <p>Vuelve al inicio para explorar las marcas y el catálogo.</p>
        <Link to="/">Ir al inicio</Link>
      </div>
    )
  }

  const filtered =
    selectedSizes.length === 0
      ? products
      : products.filter((product) => productSizes(product).some((size) => selectedSizes.includes(size)))
  const visible = filtered.slice(0, visibleCount)

  function toggleSize(size: string) {
    setSelectedSizes((current) =>
      current.includes(size) ? current.filter((item) => item !== size) : [...current, size],
    )
    setVisibleCount(PAGE_SIZE)
  }

  return (
    <div className="catalog-page">
      <header className="catalog-head">
        <h1>{brand.name}</h1>
        <div className="catalog-sort">
          <button
            type="button"
            className="catalog-sort__button"
            aria-expanded={sortOpen}
            onClick={() => setSortOpen((open) => !open)}
          >
            Ordenar por
          </button>
          {sortOpen ? (
            <div className="catalog-sort__menu" role="radiogroup" aria-label="Ordenar por">
              {SORTS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={sort === option.id}
                  className={sort === option.id ? "is-active" : ""}
                  onClick={() => {
                    setSort(option.id)
                    setVisibleCount(PAGE_SIZE)
                    setSortOpen(false)
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      {brands.length > 1 ? (
        <nav className="catalog-chips" aria-label="Marcas">
          {brands.map((item) => (
            <Link key={item.id} to={`/m/${item.slug}`} aria-current={item.slug === brand.slug ? "page" : undefined}>
              {item.name}
            </Link>
          ))}
        </nav>
      ) : null}

      <div className="catalog-tools">
        <button type="button" aria-expanded={filterOpen} onClick={() => setFilterOpen((open) => !open)}>
          Filtrar
        </button>
        {selectedSizes.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setSelectedSizes([])
              setVisibleCount(PAGE_SIZE)
            }}
          >
            Borrar filtros
          </button>
        ) : null}
      </div>

      {filterOpen ? (
        <section className="catalog-filter" aria-label="Filtros">
          <h2>Talla</h2>
          {sizes.length === 0 ? (
            <p>Esta marca no tiene tallas para filtrar.</p>
          ) : (
            <div className="catalog-filter__sizes">
              {sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={selectedSizes.includes(size) ? "is-active" : ""}
                  aria-pressed={selectedSizes.includes(size)}
                  onClick={() => toggleSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          )}
          <div className="catalog-filter__actions">
            <button
              type="button"
              onClick={() => {
                setSelectedSizes([])
                setVisibleCount(PAGE_SIZE)
              }}
            >
              Limpiar
            </button>
            <button type="button" onClick={() => setFilterOpen(false)}>
              Aplicar
            </button>
          </div>
        </section>
      ) : null}

      {visible.length === 0 ? (
        <p className="catalog-empty">
          {products.length === 0
            ? `Aún no hay productos asignados a la marca ${brand.name}.`
            : "No hay productos con ese filtro."}
        </p>
      ) : (
        <div className="catalog-grid">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {visible.length < filtered.length ? (
        <button type="button" className="catalog-more" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
          Mostrar más
        </button>
      ) : null}
    </div>
  )
}

export function BrandPage() {
  useCatalog()
  const { slug = "" } = useParams()
  return <BrandCatalogView key={slug} slug={slug} />
}
