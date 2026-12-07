import { useEffect, useRef, useState, type FormEvent } from "react"
import { NavLink, Outlet, useNavigate } from "react-router-dom"
import { storeMapEmbed, storeMapLink } from "../../domain/catalog/store-media.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { useAuth } from "../auth/auth-context.ts"
import { useCatalog } from "../catalog/catalog-context.ts"
import { useCart } from "../cart/cart-context.ts"
import brandLogo from "../../assets/logo.svg"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { CartDrawer } from "./CartDrawer.tsx"
import { CategoryIcon } from "./CategoryIcon.tsx"
import { StoreAnnouncementBar } from "./StoreAnnouncementBar.tsx"
import { StoreChatbot } from "./StoreChatbot.tsx"
import {
  BagIcon,
  CartIcon,
  ChevronDownIcon,
  CloseIcon,
  ExternalLinkIcon,
  FootwearIcon,
  HomeIcon,
  MapPinIcon,
  MenuIcon,
  PhoneIcon,
  SearchIcon,
  ShirtIcon,
  UserIcon,
  WhatsAppIcon,
} from "./Icons.tsx"

const CURRENT_YEAR = new Date().getFullYear()
const STORE_PHONE = "963100669"

const CLOTHING_SLUGS = new Set([
  "ropa-de-nina",
  "ropa-de-nino",
  "ropa-de-bebe-nina",
  "ropa-de-bebe-nino",
  "vestidos",
  "vestidos-de-gala",
  "pijamas",
])
const SHOE_SLUGS = new Set(["zapato"])
const ACCESSORY_SLUGS = new Set(["accesorios"])

export function StoreShell() {
  useCatalog()
  const store = container.getStore()
  const mapEmbed = storeMapEmbed(store)
  const mapLink = storeMapLink(store)
  const categories = container.listCategories()
  const cart = useCart()
  const auth = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [openMobileGroups, setOpenMobileGroups] = useState<Record<string, boolean>>({ ropa: true })
  const [openDesktopGroup, setOpenDesktopGroup] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [cookiesOn, setCookiesOn] = useState(() => localStorage.getItem("daily-store.cookies") !== "accepted")

  const categoryIds = new Set(categories.map((c) => c.id))
  const topCategories = categories.filter((c) => !c.parentId || !categoryIds.has(c.parentId))
  const childrenOf = (parentId: string) => categories.filter((c) => c.parentId === parentId)

  const clothingCategories = topCategories.filter((c) => CLOTHING_SLUGS.has(c.slug) && childrenOf(c.id).length === 0)
  const shoeCategories = topCategories.filter((c) => SHOE_SLUGS.has(c.slug))
  const accessoryCategories = topCategories.filter((c) => ACCESSORY_SLUGS.has(c.slug))
  const otherCategories = topCategories.filter(
    (c) =>
      !(CLOTHING_SLUGS.has(c.slug) && childrenOf(c.id).length === 0) &&
      !SHOE_SLUGS.has(c.slug) &&
      !ACCESSORY_SLUGS.has(c.slug),
  )

  function toggleMobileGroup(key: string) {
    setOpenMobileGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus()
  }, [searchOpen])

  function onSearch(event: FormEvent) {
    event.preventDefault()
    const term = query.trim()
    if (!term) return
    setMenuOpen(false)
    setSearchOpen(false)
    navigate(`/buscar?q=${encodeURIComponent(term)}`)
  }

  return (
    <div className="store">
      <header className="site-header">
        <StoreAnnouncementBar />
        <div className="topbar">
          <button
            className="icon-btn"
            type="button"
            aria-label="Abrir categorías"
            aria-expanded={menuOpen}
            onClick={() => {
              setSearchOpen(false)
              setMenuOpen(true)
            }}
          >
            <MenuIcon />
          </button>
          <NavLink className="brand" to="/">
            <img src={brandLogo} alt={store.name} />
          </NavLink>
          <form id="store-search" className={`search ${searchOpen ? "is-open" : ""}`} onSubmit={onSearch}>
            <SearchIcon />
            <Input
              ref={searchInputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar en la tienda"
              aria-label="Buscar productos"
            />
          </form>
          <button
            className="toolbar-btn search-toggle"
            type="button"
            aria-label={searchOpen ? "Cerrar búsqueda" : "Buscar"}
            aria-expanded={searchOpen}
            aria-controls="store-search"
            onClick={() => setSearchOpen((open) => !open)}
          >
            {searchOpen ? <CloseIcon /> : <SearchIcon />}
          </button>
          <NavLink
            className="toolbar-btn"
            to={auth.customer ? "/cuenta" : "/entrar"}
            aria-label={auth.customer ? `Cuenta de ${auth.customer.name}` : "Entrar"}
          >
            <UserIcon />
          </NavLink>
          <button className="toolbar-btn cart-btn" type="button" aria-label="Abrir carrito" onClick={cart.openCart}>
            <CartIcon />
            {cart.quantity > 0 && <span>{cart.quantity}</span>}
          </button>
        </div>

        {/* Menú de categorías en el encabezado para escritorio */}
        <nav className="topbar__nav">
          <NavLink to="/" end className="topbar__nav-link">
            <HomeIcon />
            <span>Inicio</span>
          </NavLink>

          {/* Menú desplegable Ropa */}
          {clothingCategories.length > 0 ? (
            <div
              className="topbar__dropdown"
              onMouseEnter={() => setOpenDesktopGroup("ropa")}
              onMouseLeave={() => setOpenDesktopGroup((cur) => (cur === "ropa" ? null : cur))}
            >
              <button
                type="button"
                className={`topbar__nav-link ${openDesktopGroup === "ropa" ? "is-active" : ""}`}
                onClick={() => setOpenDesktopGroup((cur) => (cur === "ropa" ? null : "ropa"))}
                aria-expanded={openDesktopGroup === "ropa"}
              >
                <ShirtIcon />
                <span>Ropa</span>
                <span className="topbar__count-badge">{clothingCategories.length}</span>
                <ChevronDownIcon className="topbar__chevron" />
              </button>

              <div className={`topbar__dropdown-menu ${openDesktopGroup === "ropa" ? "is-open" : ""}`}>
                <div className="topbar__dropdown-header">
                  <strong>Ropa</strong>
                  <span>{clothingCategories.length} opciones</span>
                </div>
                <div className="topbar__dropdown-grid">
                  {clothingCategories.map((category) => (
                    <NavLink
                      key={category.id}
                      to={`/c/${category.slug}`}
                      className="topbar__dropdown-item"
                      onClick={() => setOpenDesktopGroup(null)}
                    >
                      <span className="topbar__dropdown-dot" />
                      <span>{category.name}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {/* Calzado, Accesorios y demás categorías (con soporte de subcategorías) */}
          {[...shoeCategories, ...accessoryCategories, ...otherCategories].map((category) => {
            const subs = childrenOf(category.id)
            const icon = SHOE_SLUGS.has(category.slug) ? (
              <FootwearIcon />
            ) : ACCESSORY_SLUGS.has(category.slug) ? (
              <BagIcon />
            ) : null

            if (subs.length === 0) {
              return (
                <NavLink key={category.id} to={`/c/${category.slug}`} className="topbar__nav-link">
                  {icon}
                  <span>{category.name}</span>
                </NavLink>
              )
            }

            const isOpen = openDesktopGroup === category.id
            return (
              <div
                key={category.id}
                className="topbar__dropdown"
                onMouseEnter={() => setOpenDesktopGroup(category.id)}
                onMouseLeave={() => setOpenDesktopGroup((cur) => (cur === category.id ? null : cur))}
              >
                <button
                  type="button"
                  className={`topbar__nav-link ${isOpen ? "is-active" : ""}`}
                  onClick={() => setOpenDesktopGroup((cur) => (cur === category.id ? null : category.id))}
                  aria-expanded={isOpen}
                >
                  {icon}
                  <span>{category.name}</span>
                  <span className="topbar__count-badge">{subs.length}</span>
                  <ChevronDownIcon className="topbar__chevron" />
                </button>

                <div className={`topbar__dropdown-menu ${isOpen ? "is-open" : ""}`}>
                  <div className="topbar__dropdown-header">
                    <strong>{category.name}</strong>
                    <span>{subs.length} opciones</span>
                  </div>
                  <div className="topbar__dropdown-grid">
                    <NavLink
                      to={`/c/${category.slug}`}
                      className="topbar__dropdown-item"
                      onClick={() => setOpenDesktopGroup(null)}
                    >
                      <span className="topbar__dropdown-dot" />
                      <span>Ver todo</span>
                    </NavLink>
                    {subs.map((sub) => (
                      <NavLink
                        key={sub.id}
                        to={`/c/${sub.slug}`}
                        className="topbar__dropdown-item"
                        onClick={() => setOpenDesktopGroup(null)}
                      >
                        <span className="topbar__dropdown-dot" />
                        <span>{sub.name}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </nav>
      </header>

      <div className="store__body">
        <button
          className={`sidebar-backdrop ${menuOpen ? "is-open" : ""}`}
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMenuOpen(false)}
        />
        <aside className={`sidebar ${menuOpen ? "is-open" : ""}`}>
          <div className="sidebar__head">
            <NavLink className="sidebar__brand" to="/" onClick={() => setMenuOpen(false)}>
              <img src={brandLogo} alt={store.name} />
            </NavLink>
            <button
              type="button"
              className="sidebar__close"
              onClick={() => setMenuOpen(false)}
              aria-label="Cerrar menú"
            >
              <CloseIcon />
            </button>
          </div>

          <nav className="sidebar__nav">
            <div className="sidebar__section-title">Navegación</div>
            <NavLink to="/" end className="sidebar__item" onClick={() => setMenuOpen(false)}>
              <span className="sidebar__item-icon">
                <HomeIcon />
              </span>
              <span>Inicio</span>
            </NavLink>

            <div className="sidebar__section-title">Colecciones</div>

            {/* Agrupación Ropa */}
            {clothingCategories.length > 0 ? (
              <div className={`sidebar__group ${openMobileGroups.ropa ? "is-expanded" : ""}`}>
                <button
                  type="button"
                  className="sidebar__group-btn"
                  onClick={() => toggleMobileGroup("ropa")}
                  aria-expanded={Boolean(openMobileGroups.ropa)}
                >
                  <span className="sidebar__item-icon sidebar__item-icon--pink">
                    <ShirtIcon />
                  </span>
                  <span className="sidebar__group-title">Ropa</span>
                  <span className="sidebar__group-count">{clothingCategories.length}</span>
                  <ChevronDownIcon className="sidebar__chevron" />
                </button>

                {openMobileGroups.ropa && (
                  <div className="sidebar__subnav">
                    {clothingCategories.map((category) => (
                      <NavLink
                        key={category.id}
                        to={`/c/${category.slug}`}
                        className="sidebar__subitem"
                        onClick={() => setMenuOpen(false)}
                      >
                        <span className="sidebar__dot" />
                        <span>{category.name}</span>
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* Calzado, Accesorios y demás categorías (con soporte de subcategorías) */}
            {[...shoeCategories, ...accessoryCategories, ...otherCategories].map((category) => {
              const subs = childrenOf(category.id)
              const iconNode = SHOE_SLUGS.has(category.slug) ? (
                <span className="sidebar__item-icon sidebar__item-icon--blue">
                  <FootwearIcon />
                </span>
              ) : ACCESSORY_SLUGS.has(category.slug) ? (
                <span className="sidebar__item-icon sidebar__item-icon--amber">
                  <BagIcon />
                </span>
              ) : (
                <span className="sidebar__item-icon">
                  <CategoryIcon name={category.name} slug={category.slug} />
                </span>
              )

              if (subs.length === 0) {
                return (
                  <NavLink
                    key={category.id}
                    to={`/c/${category.slug}`}
                    className="sidebar__item"
                    onClick={() => setMenuOpen(false)}
                  >
                    {iconNode}
                    <span>{category.name}</span>
                  </NavLink>
                )
              }

              const expanded = Boolean(openMobileGroups[category.id])
              return (
                <div key={category.id} className={`sidebar__group ${expanded ? "is-expanded" : ""}`}>
                  <button
                    type="button"
                    className="sidebar__group-btn"
                    onClick={() => toggleMobileGroup(category.id)}
                    aria-expanded={expanded}
                  >
                    {iconNode}
                    <span className="sidebar__group-title">{category.name}</span>
                    <span className="sidebar__group-count">{subs.length}</span>
                    <ChevronDownIcon className="sidebar__chevron" />
                  </button>

                  {expanded && (
                    <div className="sidebar__subnav">
                      <NavLink
                        to={`/c/${category.slug}`}
                        className="sidebar__subitem"
                        onClick={() => setMenuOpen(false)}
                      >
                        <span className="sidebar__dot" />
                        <span>Ver todo</span>
                      </NavLink>
                      {subs.map((sub) => (
                        <NavLink
                          key={sub.id}
                          to={`/c/${sub.slug}`}
                          className="sidebar__subitem"
                          onClick={() => setMenuOpen(false)}
                        >
                          <span className="sidebar__dot" />
                          <span>{sub.name}</span>
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>
        </aside>

        <main>
          <Outlet />
          <section className="site-info" aria-label="Información de la tienda">
            <div className="site-info__grid">
              <div className="site-info__col site-info__brand">
                <div className="site-info__brand-header">
                  <img src={brandLogo} alt="Báez Studio" className="site-info__logo" />
                </div>
                <p className="site-info__tagline">
                  Moda infantil de calidad en Puerto Maldonado. Ropa para niñas, niños, bebés y calzado para momentos especiales.
                </p>
                <div className="site-info__contact-items">
                  <a
                    className="site-info__contact-link"
                    href={`https://wa.me/51${STORE_PHONE}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="icon-wrapper icon-wrapper--whatsapp">
                      <WhatsAppIcon />
                    </span>
                    <div>
                      <small>Escríbenos por WhatsApp</small>
                      <span>{STORE_PHONE}</span>
                    </div>
                  </a>
                  <a className="site-info__contact-link" href={`tel:+51${STORE_PHONE}`}>
                    <span className="icon-wrapper">
                      <PhoneIcon />
                    </span>
                    <div>
                      <small>Teléfono</small>
                      <span>{STORE_PHONE}</span>
                    </div>
                  </a>
                </div>
              </div>

              <div className="site-info__col site-info__nav">
                <h3>Categorías</h3>
                <nav className="site-info__links">
                  <NavLink to="/">Inicio</NavLink>
                  {clothingCategories.slice(0, 4).map((category) => (
                    <NavLink key={category.id} to={`/c/${category.slug}`}>
                      {category.name}
                    </NavLink>
                  ))}
                  {shoeCategories.map((category) => (
                    <NavLink key={category.id} to={`/c/${category.slug}`}>
                      {category.name}
                    </NavLink>
                  ))}
                  {accessoryCategories.map((category) => (
                    <NavLink key={category.id} to={`/c/${category.slug}`}>
                      {category.name}
                    </NavLink>
                  ))}
                  <button
                    type="button"
                    className="site-info__more-categories"
                    onClick={() => setMenuOpen(true)}
                  >
                    Ver catálogo completo ({categories.length}) →
                  </button>
                </nav>
              </div>

              <div className="site-info__col site-info__location">
                <h3>Nuestra Ubicación</h3>
                {store.address.trim() ? (
                  <div className="site-info__address">
                    <span className="icon-wrapper icon-wrapper--pin">
                      <MapPinIcon />
                    </span>
                    <div>
                      <strong>{store.address}</strong>
                    </div>
                  </div>
                ) : null}

                {mapEmbed && mapLink ? (
                  <div className="site-info__map-card">
                    <iframe
                      title="Ubicación de la tienda"
                      src={mapEmbed}
                      className="site-info__map-iframe"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                    <a className="site-info__map-btn" href={mapLink} target="_blank" rel="noreferrer">
                      <span>Abrir en Google Maps</span>
                      <ExternalLinkIcon />
                    </a>
                  </div>
                ) : null}
              </div>
            </div>
          </section>
          <footer className="site-footer">
            <p>Báez Studio {CURRENT_YEAR} © TODOS LOS DERECHOS RESERVADOS</p>
          </footer>
        </main>
      </div>
      <CartDrawer />
      <StoreChatbot />
      {cookiesOn && (
        <div className="cookies">
          <p>Guardamos el carrito en este navegador para que puedas seguir tu pedido.</p>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              localStorage.setItem("daily-store.cookies", "accepted")
              setCookiesOn(false)
            }}
          >
            Aceptar
          </Button>
        </div>
      )}
    </div>
  )
}
