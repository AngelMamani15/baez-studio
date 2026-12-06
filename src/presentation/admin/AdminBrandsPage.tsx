import { useMemo, useState, type FormEvent } from "react"
import { slugify } from "../../domain/catalog/slug.ts"
import type { Brand } from "../../domain/catalog/entities.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { useCatalog } from "../catalog/catalog-context.ts"
import { confirmAdminAction, promptAdminText, showAdminError, showAdminSuccess } from "./admin-alerts.ts"

export function AdminBrandsPage() {
  useCatalog()
  const brands = container.listBrands()
  const products = container.listProducts()
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)

  const sorted = useMemo(
    () => [...brands].sort((left, right) => left.order - right.order || left.name.localeCompare(right.name, "es")),
    [brands],
  )

  function productCount(id: string) {
    return products.filter((product) => product.brandId === id).length
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2) {
      await showAdminError("Nombre corto", "Escribe al menos 2 caracteres para la marca.")
      return
    }
    setBusy(true)
    try {
      const brand: Brand = {
        id: crypto.randomUUID(),
        name: trimmed,
        slug: slugify(trimmed),
        logo: null,
        order: (sorted.at(-1)?.order ?? 0) + 1,
      }
      await container.saveBrand(brand)
      setName("")
      await showAdminSuccess("Marca creada", "Ya puedes elegirla al agregar un producto.")
    } catch {
      await showAdminError("No se pudo guardar", "Revisa las reglas de Firestore e inténtalo de nuevo.")
    } finally {
      setBusy(false)
    }
  }

  async function rename(brand: Brand) {
    const nextName = await promptAdminText({
      title: "Renombrar marca",
      text: "Este nombre se ve en la ficha del producto.",
      value: brand.name,
      confirmText: "Guardar",
      placeholder: "Nombre de la marca",
    })
    if (!nextName || nextName === brand.name) return
    try {
      await container.saveBrand({ ...brand, name: nextName, slug: slugify(nextName) })
      await showAdminSuccess("Marca actualizada", "Los productos conservan esta marca.")
    } catch {
      await showAdminError("No se pudo guardar", "Revisa las reglas de Firestore e inténtalo de nuevo.")
    }
  }

  async function remove(brand: Brand) {
    const used = productCount(brand.id)
    if (used > 0) {
      await showAdminError(
        "No se puede eliminar",
        `Hay ${used} producto${used === 1 ? "" : "s"} con la marca “${brand.name}”. Cámbiales la marca antes de borrarla.`,
      )
      return
    }
    const ok = await confirmAdminAction({
      title: "Eliminar marca",
      text: `¿Quitar “${brand.name}” del catálogo?`,
      confirmText: "Eliminar",
      icon: "warning",
    })
    if (!ok) return
    try {
      await container.deleteBrand(brand.id)
      await showAdminSuccess("Marca eliminada", "Ya no aparece al crear un producto.")
    } catch {
      await showAdminError("No se pudo eliminar", "Revisa las reglas de Firestore e inténtalo de nuevo.")
    }
  }

  return (
    <div className="admin-screen">
      <header className="admin-screen__head">
        <div>
          <p className="admin-kicker">Catálogo</p>
          <h1>Marcas</h1>
          <p>{sorted.length} marcas para asignar en cada producto.</p>
        </div>
      </header>

      <form className="admin-card admin-form" onSubmit={(event) => void onCreate(event)}>
        <label>
          Nueva marca
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Hawk" />
        </label>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Guardando…" : "Agregar marca"}
        </button>
      </form>

      <section className="admin-card admin-brand-list">
        {sorted.length === 0 ? (
          <p className="admin-form__hint">Todavía no hay marcas. Crea la primera para usarla en los productos.</p>
        ) : (
          sorted.map((brand) => (
            <article key={brand.id} className="admin-brand-row">
              <div>
                <strong>{brand.name}</strong>
                <p>{productCount(brand.id)} productos</p>
              </div>
              <div className="admin-brand-row__actions">
                <button type="button" className="btn btn--outline" onClick={() => void rename(brand)}>
                  Renombrar
                </button>
                <button type="button" className="btn btn--outline" onClick={() => void remove(brand)}>
                  Quitar
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  )
}
