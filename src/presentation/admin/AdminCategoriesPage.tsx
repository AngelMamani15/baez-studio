import { useMemo, useState, type FormEvent, type ReactNode } from "react"
import { slugify } from "../../domain/catalog/slug.ts"
import type { Category } from "../../domain/catalog/entities.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { useCatalog } from "../catalog/catalog-context.ts"
import {
  confirmAdminAction,
  promptAdminText,
  showAdminError,
  showAdminSuccess,
} from "./admin-alerts.ts"
import { AdminCategoryFilter } from "./AdminCategoryFilter.tsx"

const VIEW_KEY = "daily-admin-categories-view"

type CategoryView = "list" | "cards"

function readView(): CategoryView {
  try {
    const saved = localStorage.getItem(VIEW_KEY)
    if (saved === "list" || saved === "cards") return saved
  } catch {
    /* ignore */
  }
  return window.matchMedia("(max-width: 767px)").matches ? "cards" : "list"
}

export function AdminCategoriesPage() {
  useCatalog()
  const categories = container.listCategories()
  const products = container.listProducts()
  const [name, setName] = useState("")
  const [parentId, setParentId] = useState("")
  const [query, setQuery] = useState("")
  const [categoryId, setCategoryId] = useState("all")
  const [view, setView] = useState<CategoryView>(readView)

  const sorted = useMemo(() => {
    const ordered = [...categories].sort((left, right) => left.order - right.order)
    const ids = new Set(ordered.map((item) => item.id))
    const roots = ordered.filter((item) => !item.parentId || !ids.has(item.parentId))
    const result: Category[] = []
    for (const root of roots) {
      result.push(root)
      for (const child of ordered) {
        if (child.parentId === root.id) result.push(child)
      }
    }
    return result
  }, [categories])

  const rootCategories = useMemo(() => {
    const ids = new Set(categories.map((item) => item.id))
    return [...categories]
      .filter((item) => !item.parentId || !ids.has(item.parentId))
      .sort((left, right) => left.order - right.order)
  }, [categories])

  const categoryById = useMemo(() => new Map(categories.map((item) => [item.id, item])), [categories])

  function childCount(id: string) {
    return categories.filter((category) => category.parentId === id).length
  }

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return sorted.filter((category) => {
      if (categoryId !== "all" && category.id !== categoryId) return false
      if (!needle) return true
      return category.name.toLowerCase().includes(needle) || category.slug.toLowerCase().includes(needle)
    })
  }, [sorted, query, categoryId])

  function productCount(id: string) {
    return products.filter((product) => product.categoryId === id).length
  }

  function changeView(next: CategoryView) {
    setView(next)
    try {
      localStorage.setItem(VIEW_KEY, next)
    } catch {
      /* ignore */
    }
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2) {
      await showAdminError("Nombre corto", "Escribe al menos 2 caracteres para la categoría.")
      return
    }
    const parent = parentId ? categoryById.get(parentId) : null
    const ok = await confirmAdminAction({
      title: parent ? "Nueva subcategoría" : "Nueva categoría",
      text: parent
        ? `¿Agregar “${trimmed}” como subcategoría de “${parent.name}”?`
        : `¿Agregar “${trimmed}” al menú de la tienda?`,
      confirmText: "Agregar",
      icon: "question",
    })
    if (!ok) return
    try {
      await container.saveCategory({
        id: crypto.randomUUID(),
        name: trimmed,
        slug: slugify(trimmed),
        order: (sorted.at(-1)?.order ?? 0) + 1,
        parentId: parent ? parent.id : null,
      })
      setName("")
      setParentId("")
      await showAdminSuccess(
        parent ? "Subcategoría creada" : "Categoría creada",
        parent ? `Ya aparece dentro de ${parent.name}.` : "Ya aparece en el menú de la tienda.",
      )
    } catch {
      await showAdminError("No se pudo guardar", "Revisa las reglas de Firestore e inténtalo de nuevo.")
    }
  }

  async function assignParent(category: Category, nextParentId: string) {
    const resolved = nextParentId || null
    if ((category.parentId ?? null) === resolved) return
    if (resolved === category.id) return
    if (resolved && childCount(category.id) > 0) {
      await showAdminError(
        "Tiene subcategorías",
        `“${category.name}” ya tiene subcategorías asignadas. Quítalas primero para convertirla en subcategoría.`,
      )
      return
    }
    try {
      await container.saveCategory({ ...category, parentId: resolved })
    } catch {
      await showAdminError("No se pudo guardar", "Revisa las reglas de Firestore e inténtalo de nuevo.")
    }
  }

  async function rename(id: string) {
    const current = categories.find((category) => category.id === id)
    if (!current) return
    const nextName = await promptAdminText({
      title: "Renombrar categoría",
      text: "Este nombre se ve en el menú de la tienda.",
      value: current.name,
      confirmText: "Guardar",
      placeholder: "Nombre de la categoría",
    })
    if (!nextName || nextName === current.name) return
    try {
      await container.saveCategory({ ...current, name: nextName, slug: slugify(nextName) })
      await showAdminSuccess("Categoría actualizada", "El menú de la tienda ya muestra el nuevo nombre.")
    } catch {
      await showAdminError("No se pudo guardar", "Revisa las reglas de Firestore e inténtalo de nuevo.")
    }
  }

  async function remove(id: string) {
    const current = categories.find((category) => category.id === id)
    if (!current) return
    const children = childCount(id)
    if (children > 0) {
      await showAdminError(
        "Tiene subcategorías",
        `“${current.name}” tiene ${children} subcategoría${children === 1 ? "" : "s"}. Reasígnalas o elimínalas antes de borrarla.`,
      )
      return
    }
    const used = productCount(id)
    if (used > 0) {
      await showAdminError(
        "No se puede eliminar",
        `Hay ${used} prenda${used === 1 ? "" : "s"} en “${current.name}”. Muévelas a otra categoría antes de borrarla.`,
      )
      return
    }
    const ok = await confirmAdminAction({
      title: "Eliminar categoría",
      text: `“${current.name}” se quitará del menú de la tienda.`,
      confirmText: "Eliminar",
      danger: true,
    })
    if (!ok) return
    try {
      await container.deleteCategory(id)
      await showAdminSuccess("Categoría eliminada", "Ya no aparece en el menú de la tienda.")
    } catch {
      await showAdminError("No se pudo eliminar", "Revisa las reglas de Firestore e inténtalo de nuevo.")
    }
  }

  return (
    <div className="admin-screen admin-cats">
      <section className="admin-cats-hero">
        <div>
          <p className="admin-kicker">Catálogo</p>
          <h1>Categorías</h1>
          <p>
            {visible.length} de {categories.length} en el menú · ropa de niña, niño, bebé, zapatos y más.
          </p>
        </div>
      </section>

      <form className="admin-cats-create" onSubmit={onCreate}>
        <label className="admin-cats-search">
          <Glyph name="plus" />
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nueva categoría o subcategoría, ej. Abrigos"
          />
        </label>
        <select
          className="admin-cats-parent-select"
          aria-label="Categoría principal"
          value={parentId}
          onChange={(event) => setParentId(event.target.value)}
        >
          <option value="">Categoría principal</option>
          {rootCategories.map((root) => (
            <option key={root.id} value={root.id}>
              Subcategoría de: {root.name}
            </option>
          ))}
        </select>
        <button className="btn" type="submit">
          Agregar
        </button>
      </form>

      <div className="admin-cats-toolbar">
        <label className="admin-cats-search admin-cats-search--filter">
          <Glyph name="search" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar categoría"
          />
        </label>
        <AdminCategoryFilter categories={categories} value={categoryId} onChange={setCategoryId} />
        <div className="admin-products-views" role="group" aria-label="Modo de vista">
          <button
            type="button"
            className={view === "list" ? "is-active" : ""}
            aria-pressed={view === "list"}
            title="Vista lista"
            onClick={() => changeView("list")}
          >
            <Glyph name="list" />
            <span>Lista</span>
          </button>
          <button
            type="button"
            className={view === "cards" ? "is-active" : ""}
            aria-pressed={view === "cards"}
            title="Vista tarjetas"
            onClick={() => changeView("cards")}
          >
            <Glyph name="cards" />
            <span>Tarjetas</span>
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <section className="admin-products-empty">
          <Glyph name="grid" />
          <strong>No hay categorías con ese filtro</strong>
          <p>Crea una nueva o prueba otro nombre.</p>
        </section>
      ) : view === "cards" ? (
        <section className="admin-cats-grid">
          {visible.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              parent={category.parentId ? categoryById.get(category.parentId) ?? null : null}
              childrenTotal={childCount(category.id)}
              rootOptions={rootCategories.filter((root) => root.id !== category.id)}
              count={productCount(category.id)}
              onAssignParent={(next) => void assignParent(category, next)}
              onRename={() => void rename(category.id)}
              onRemove={() => void remove(category.id)}
            />
          ))}
        </section>
      ) : (
        <section className="admin-card">
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th>Pertenece a</th>
                  <th>Enlace</th>
                  <th>Productos</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((category) => {
                  const count = productCount(category.id)
                  const children = childCount(category.id)
                  const isSub = Boolean(category.parentId && categoryById.has(category.parentId))
                  return (
                    <tr key={category.id}>
                      <td>
                        <div className={`admin-cat-list ${isSub ? "is-sub" : ""}`}>
                          <span className="admin-cat-card__badge">
                            {isSub ? "↳" : category.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <strong>{category.name}</strong>
                            {children > 0 ? (
                              <small className="admin-cat-submeta">
                                {children} subcategoría{children === 1 ? "" : "s"}
                              </small>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td>
                        {children > 0 ? (
                          <span className="admin-cat-parent-pill">Principal</span>
                        ) : (
                          <select
                            className="admin-cats-parent-select is-compact"
                            aria-label={`Categoría principal de ${category.name}`}
                            value={isSub ? (category.parentId ?? "") : ""}
                            onChange={(event) => void assignParent(category, event.target.value)}
                          >
                            <option value="">Principal</option>
                            {rootCategories
                              .filter((root) => root.id !== category.id)
                              .map((root) => (
                                <option key={root.id} value={root.id}>
                                  {root.name}
                                </option>
                              ))}
                          </select>
                        )}
                      </td>
                      <td>/c/{category.slug}</td>
                      <td>
                        {count} prenda{count === 1 ? "" : "s"}
                      </td>
                      <td>
                        <div className="admin-cat-card__actions">
                          <button type="button" title="Renombrar" onClick={() => void rename(category.id)}>
                            <Glyph name="edit" />
                          </button>
                          <button type="button" className="is-danger" title="Eliminar" onClick={() => void remove(category.id)}>
                            <Glyph name="trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

function CategoryCard({
  category,
  parent,
  childrenTotal,
  rootOptions,
  count,
  onAssignParent,
  onRename,
  onRemove,
}: {
  category: Category
  parent: Category | null
  childrenTotal: number
  rootOptions: Category[]
  count: number
  onAssignParent: (parentId: string) => void
  onRename: () => void
  onRemove: () => void
}) {
  return (
    <article className="admin-cat-card">
      <div className="admin-cat-card__badge" aria-hidden="true">
        {parent ? "↳" : category.name.slice(0, 1).toUpperCase()}
      </div>
      <div className="admin-cat-card__body">
        <h2>{category.name}</h2>
        <p>
          /c/{category.slug}
          {parent ? ` · En ${parent.name}` : childrenTotal > 0 ? ` · ${childrenTotal} subcategorías` : ""}
        </p>
        <strong>
          {count} prenda{count === 1 ? "" : "s"}
        </strong>
        {childrenTotal === 0 ? (
          <select
            className="admin-cats-parent-select is-compact"
            aria-label={`Categoría principal de ${category.name}`}
            value={parent?.id ?? ""}
            onChange={(event) => onAssignParent(event.target.value)}
          >
            <option value="">Categoría principal</option>
            {rootOptions.map((root) => (
              <option key={root.id} value={root.id}>
                Subcategoría de: {root.name}
              </option>
            ))}
          </select>
        ) : null}
      </div>
      <div className="admin-cat-card__actions">
        <button type="button" title="Renombrar" onClick={onRename}>
          <Glyph name="edit" />
        </button>
        <button type="button" className="is-danger" title="Eliminar" onClick={onRemove}>
          <Glyph name="trash" />
        </button>
      </div>
    </article>
  )
}

function Glyph({ name }: { name: string }) {
  const icons: Record<string, ReactNode> = {
    plus: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3-3" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.2" />
        <rect x="14" y="3" width="7" height="7" rx="1.2" />
        <rect x="3" y="14" width="7" height="7" rx="1.2" />
        <rect x="14" y="14" width="7" height="7" rx="1.2" />
      </>
    ),
    list: (
      <>
        <path d="M8 6h13" />
        <path d="M8 12h13" />
        <path d="M8 18h13" />
        <path d="M3 6h.01" />
        <path d="M3 12h.01" />
        <path d="M3 18h.01" />
      </>
    ),
    cards: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.2" />
        <rect x="14" y="3" width="7" height="7" rx="1.2" />
        <rect x="3" y="14" width="7" height="7" rx="1.2" />
        <rect x="14" y="14" width="7" height="7" rx="1.2" />
      </>
    ),
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="M19 6l-1 14H6L5 6" />
      </>
    ),
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  )
}
