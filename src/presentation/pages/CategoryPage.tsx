import { useEffect, useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import type { Product } from "../../domain/catalog/entities.ts"
import type { ProductSort } from "../../domain/catalog/search.ts"
import { normalizeStoreProfile } from "../../domain/catalog/store-media.ts"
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

export function CategoryPage() {
  useCatalog()
  const { slug = "" } = useParams()
  const category = container.getCategoryBySlug(slug)
  const categories = container.listCategories()
  const [sort, setSort] = useState<ProductSort>("newest")
  const [sortOpen, setSortOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [selectedSizes, setSelectedSizes] = useState<string[]>([])
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  useEffect(() => {
    setSort("newest")
    setSortOpen(false)
    setFilterOpen(false)
    setSelectedSizes([])
    setVisibleCount(PAGE_SIZE)
  }, [slug])

  useEffect(() => {
    if (!category) return
    document.title = `${category.name} · Báez Studio`
  }, [category])

  const products = category ? container.listCategoryProducts(category.id, sort) : []
  const sizes = useMemo(() => {
    const found = new Set<string>()
    for (const product of products) {
      for (const size of productSizes(product)) found.add(size)
    }
    return [...found]
  }, [products])

  if (!category) {
    return (
      <div className="page empty-state">
        <h1>Categoría no encontrada</h1>
        <p>Revisa el menú y elige otra categoría.</p>
      </div>
    )
  }

  const banners = normalizeStoreProfile(container.getStore()).home.categoryBanners.find(
    (item) => item.slug === category.slug && (item.left || item.mobile),
  )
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
      {banners ? (
        <div className="catalog-banners">
          <img className="catalog-banners__desk" src={banners.left} alt="" />
          <img className="catalog-banners__desk" src={banners.right || banners.left} alt="" />
          <img className="catalog-banners__mobile" src={banners.mobile || banners.left} alt={category.name} />
        </div>
      ) : null}

      <header className="catalog-head">
        <h1>{category.name}</h1>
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

      <nav className="catalog-chips" aria-label="Subcategorías">
        {categories.map((item) => (
          <Link key={item.id} to={`/c/${item.slug}`} aria-current={item.slug === category.slug ? "page" : undefined}>
            {item.name}
          </Link>
        ))}
      </nav>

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
            <p>Esta categoría no tiene tallas para filtrar.</p>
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
        <p className="catalog-empty">No hay productos con ese filtro.</p>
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
