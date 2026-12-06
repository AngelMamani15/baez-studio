export type StorePromo = {
  title: string
  image: string
  href: string
  action: string
}

export type StoreBrand = {
  name: string
  image: string
  href: string
  brandId?: string
  focusX?: number
  focusY?: number
  zoom?: number
}

export type StoreCollectionSlide = {
  title: string
  image: string
  mobileImage: string
  href: string
}

export type StoreFigure = {
  name: string
  image: string
  href: string
}

export type StoreSplitLink = {
  label: string
  href: string
  wide: boolean
}

export type StoreSplit = {
  title: string
  image: string
  links: StoreSplitLink[]
}

export type StoreCategoryBanner = {
  slug: string
  left: string
  right: string
  mobile: string
}

export type StoreHeroSlide = {
  kind: "image" | "video"
  src: string
  mobileSrc: string
  alt: string
  fit: "cover" | "contain"
}

export type StoreHome = {
  announcements: string[]
  campaignEmphasis: string
  campaignLead: string
  campaignDetail: string
  topTitle: string
  topForHim: string
  topForHer: string
  brandsTitle: string
  collectionsTitle: string
  promos: StorePromo[]
  brands: StoreBrand[]
  collections: StoreCollectionSlide[]
  girlFigures: StoreFigure[]
  boyFigures: StoreFigure[]
  splits: StoreSplit[]
  categoryBanners: StoreCategoryBanner[]
  heroSlides: StoreHeroSlide[]
}

const BANNER_ROOT =
  "https://topitop.vtexassets.com/assets/vtex/assets-builder/topitop.store-theme/5.2.113/plp-2026"

export function defaultStoreHome(): StoreHome {
  return {
    announcements: ["Envío nacional a todo el Perú.", "Coordina tu pedido por WhatsApp."],
    campaignEmphasis: "ENVÍO NACIONAL",
    campaignLead: "A TODO EL PERÚ",
    campaignDetail: "COORDINAMOS TU PEDIDO POR WHATSAPP",
    topTitle: "LO MÁS TOP",
    topForHim: "Para él",
    topForHer: "Para ella",
    brandsTitle: "MARCAS DESTACADAS",
    collectionsTitle: "COLECCIONES",
    promos: [
      {
        title: "Mujer",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/9b502fbe-4740-4bd4-851b-9eda1454da5c___466db69b9545e399877d0a340845819a.png",
        href: "/c/ropa-de-nina",
        action: "VER TODO",
      },
      {
        title: "Hombre",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/f64914ac-8859-40cd-a5ab-bd1bf9aaaed0___c631bce9282981f8624997b37bbc525b.png",
        href: "/c/ropa-de-nino",
        action: "VER TODO",
      },
    ],
    brands: [
      {
        name: "TPT Mujer",
        href: "/c/ropa-de-nina",
        image:
          "https://topitop.vtexassets.com/assets/vtex/assets-builder/topitop.store-theme/5.2.113/marcas/marca-tpt-mujer___eaf6f2d4b02e3ace316d104fbc6c634c.png",
      },
      {
        name: "TPT Hombre",
        href: "/c/ropa-de-nino",
        image:
          "https://topitop.vtexassets.com/assets/vtex/assets-builder/topitop.store-theme/5.2.113/marcas/marca-tpt-hombre___2ba50c1e8c1cb192e0f6766fe7dda25e.png",
      },
      {
        name: "TPT Kids",
        href: "/c/ropa-de-bebe-nina",
        image:
          "https://topitop.vtexassets.com/assets/vtex/assets-builder/topitop.store-theme/5.2.113/marcas/marca-tpt-kids___e603bb5d52833f88c757b4d7279a7e92.png",
      },
      {
        name: "Xiomi",
        href: "/c/vestidos",
        image:
          "https://topitop.vtexassets.com/assets/vtex/assets-builder/topitop.store-theme/5.2.113/marcas/marca-xiomi___9bfdab3b1d167598ddebdf4d08aae677.png",
      },
      {
        name: "Hawk",
        href: "/c/pijamas",
        image:
          "https://topitop.vtexassets.com/assets/vtex/assets-builder/topitop.store-theme/5.2.113/marcas/marca-hawk___aa7fcf0462f85b02e42b2617a4b2c7f0.png",
      },
      {
        name: "Basic",
        href: "/c/accesorios",
        image:
          "https://topitop.vtexassets.com/assets/vtex/assets-builder/topitop.store-theme/5.2.113/marcas/marca-basic___2e0af8fa13f2a3f3de59a96c10df5f65.png",
      },
    ],
    collections: [
      {
        title: "Xiomi",
        href: "/c/vestidos",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/1ba6f426-b4cd-4489-893c-34058b2ad5f9___e841917682b23b0c91241e98b88a3d6a.png",
        mobileImage:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/48876257-9abc-40c3-913f-1cbddd257890___e10b760985eb53f4f06a9a9fb469cb85.png",
      },
      {
        title: "Hawk",
        href: "/c/pijamas",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/c0ccd809-5924-49aa-9a9d-09fccc2a0bb0___ef01614fea2aa6e062f692b372c622b1.png",
        mobileImage:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/5fc48445-967c-4b1d-94da-6244af7c1107___a99727b4fcf9d1bcd410e6dbdf73a879.png",
      },
      {
        title: "TPT Mujer",
        href: "/c/ropa-de-nina",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/3fcb1b8b-fca7-4003-bd6f-efe672c7eb03___4176d9f26bea88df69d6466c657d6e16.png",
        mobileImage:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/e241d2d2-74ba-48d1-ab55-75d2008c6a94___eb323f75d71fa3077a8042479bc0d5e7.png",
      },
      {
        title: "TPT Hombre",
        href: "/c/ropa-de-nino",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/8fdc5d25-4642-426c-8eda-29e1e47df71c___d2cceaa9c8ded5907b4585d3e7cd96a5.png",
        mobileImage:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/935ed3b6-ea41-491f-bac0-5eab1856b6fc___40988f8c868a308f37cb6fcf6dbb6a13.png",
      },
    ],
    girlFigures: [
      {
        name: "Sets",
        href: "/c/ropa-de-nina",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/78969065-c159-449e-abba-8945db947801___331e5acaa29c80cefafc302204ba17b5.png",
      },
      {
        name: "Jeans",
        href: "/c/ropa-de-nina",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/35d33b0c-d73a-468f-a841-ac22a7c317d7___65f0e23cf13ab478467aaf8f08252029.png",
      },
      {
        name: "Vestidos",
        href: "/c/vestidos",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/c4dc35b2-9219-4c1f-b908-99e1b96a90bb___19af348eff5c7f3870069adb89e5e5c8.png",
      },
      {
        name: "Básicos",
        href: "/c/accesorios",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/c46d0e59-dfdf-4204-b882-f20119e280c3___5cbd9a5cd11595cb99053cdc377e4480.png",
      },
    ],
    boyFigures: [
      {
        name: "Camisas",
        href: "/c/ropa-de-nino",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/53514b7d-f267-42f7-aaed-5555746d3caa___b0dd39bc7cc753b92e7e23fc911f81d4.png",
      },
      {
        name: "Polos",
        href: "/c/ropa-de-nino",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/f4391fc4-47e1-4590-9cfe-70738d568926___c7f1509d22e622702e842b82b7be312a.png",
      },
      {
        name: "Bermudas",
        href: "/c/ropa-de-nino",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/f520040d-7bd4-4bab-bdec-0f50918f2bb5___15b832fdd45a8805c167c4f7dd48cb03.png",
      },
      {
        name: "Básicos",
        href: "/c/accesorios",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/d42cacb9-2c60-4359-935e-558df3d7611b___3104f8f8918f6c5b7fe0adffac63e623.png",
      },
    ],
    splits: [
      {
        title: "Infantil",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/04f3511d-7d9f-4e21-aa74-22ef0cf17534___05d02c6d36b3be5ef750ab23ea7ff61a.png",
        links: [
          { label: "NIÑAS", href: "/c/ropa-de-nina", wide: false },
          { label: "NIÑOS", href: "/c/ropa-de-nino", wide: false },
        ],
      },
      {
        title: "Básicos",
        image:
          "https://topitop.vtexassets.com/assets/vtex.file-manager-graphql/images/206bde5d-aa4a-4daf-92a7-90299fe54d0e___9a6c44a1a0bf86567177c4f2b016be29.png",
        links: [
          { label: "MUJER", href: "/c/ropa-de-nina", wide: true },
          { label: "HOMBRE", href: "/c/ropa-de-nino", wide: true },
        ],
      },
    ],
    categoryBanners: [
      {
        slug: "ropa-de-nina",
        left: `${BANNER_ROOT}/mujer-izq___64b2a0eb0cf4c0ef4a5685306bf02077.jpg`,
        right: `${BANNER_ROOT}/mujer-der___e90ee8e2cb4aaaad2ae2f38e5c3b98bb.jpg`,
        mobile: `${BANNER_ROOT}/mujer-movil___aaee9b2b4c778086cd76f132ee87d404.jpg`,
      },
      {
        slug: "ropa-de-nino",
        left: `${BANNER_ROOT}/hombre-izq___4d9c1757bf5985b25fb48b3d704dc0b6.jpg`,
        right: `${BANNER_ROOT}/hombre-der___4c02ad93758231615c8deeb162d1022a.jpg`,
        mobile: `${BANNER_ROOT}/hombre-movil___d458ccfd5ab9ec603e96aabe3983f80f.jpg`,
      },
    ],
    heroSlides: [],
  }
}

function text(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback
}

function asRecord(value: unknown) {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null
}

function asList<T>(value: unknown, map: (item: unknown) => T | null, fallback: T[]) {
  if (!Array.isArray(value)) return fallback
  return value.map(map).filter((item): item is T => item !== null)
}

export function normalizeStoreHome(value: unknown): StoreHome {
  const fallback = defaultStoreHome()
  const source = asRecord(value)
  if (!source) return fallback
  return {
    announcements: asList(
      source.announcements,
      (item) => (typeof item === "string" ? item : null),
      fallback.announcements,
    ),
    campaignEmphasis: text(source.campaignEmphasis, fallback.campaignEmphasis),
    campaignLead: text(source.campaignLead, fallback.campaignLead),
    campaignDetail: text(source.campaignDetail, fallback.campaignDetail),
    topTitle: text(source.topTitle, fallback.topTitle),
    topForHim: text(source.topForHim, fallback.topForHim),
    topForHer: text(source.topForHer, fallback.topForHer),
    brandsTitle: text(source.brandsTitle, fallback.brandsTitle),
    collectionsTitle: text(source.collectionsTitle, fallback.collectionsTitle),
    promos: asList(source.promos, asPromo, fallback.promos),
    brands: asList(source.brands, asBrand, fallback.brands),
    collections: asList(source.collections, asCollection, fallback.collections),
    girlFigures: asList(source.girlFigures, asFigure, fallback.girlFigures),
    boyFigures: asList(source.boyFigures, asFigure, fallback.boyFigures),
    splits: asList(source.splits, asSplit, fallback.splits),
    categoryBanners: asList(source.categoryBanners, asCategoryBanner, fallback.categoryBanners),
    heroSlides: asList(source.heroSlides, asHeroSlide, fallback.heroSlides),
  }
}

function asHeroSlide(value: unknown): StoreHeroSlide | null {
  const row = asRecord(value)
  if (!row) return null
  return {
    kind: row.kind === "video" ? "video" : "image",
    src: text(row.src, ""),
    mobileSrc: text(row.mobileSrc, ""),
    alt: text(row.alt, ""),
    fit: row.fit === "contain" ? "contain" : "cover",
  }
}

function asPromo(value: unknown): StorePromo | null {
  const row = asRecord(value)
  if (!row) return null
  return {
    title: text(row.title, ""),
    image: text(row.image, ""),
    href: text(row.href, ""),
    action: text(row.action, "VER TODO"),
  }
}

function clamp(value: unknown, min: number, max: number, fallback: number) {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.min(max, Math.max(min, num))
}

function asBrand(value: unknown): StoreBrand | null {
  const row = asRecord(value)
  if (!row) return null
  return {
    name: text(row.name, ""),
    image: text(row.image, ""),
    href: text(row.href, ""),
    brandId: text(row.brandId, ""),
    focusX: clamp(row.focusX, 0, 100, 50),
    focusY: clamp(row.focusY, 0, 100, 50),
    zoom: clamp(row.zoom, 1, 2.5, 1),
  }
}

function asCollection(value: unknown): StoreCollectionSlide | null {
  const row = asRecord(value)
  if (!row) return null
  return {
    title: text(row.title, ""),
    image: text(row.image, ""),
    mobileImage: text(row.mobileImage, ""),
    href: text(row.href, ""),
  }
}

function asFigure(value: unknown): StoreFigure | null {
  const row = asRecord(value)
  if (!row) return null
  return { name: text(row.name, ""), image: text(row.image, ""), href: text(row.href, "") }
}

function asSplit(value: unknown): StoreSplit | null {
  const row = asRecord(value)
  if (!row) return null
  return {
    title: text(row.title, ""),
    image: text(row.image, ""),
    links: asList(row.links, asSplitLink, []),
  }
}

function asSplitLink(value: unknown): StoreSplitLink | null {
  const row = asRecord(value)
  if (!row) return null
  return { label: text(row.label, ""), href: text(row.href, ""), wide: row.wide === true }
}

function asCategoryBanner(value: unknown): StoreCategoryBanner | null {
  const row = asRecord(value)
  if (!row) return null
  return {
    slug: text(row.slug, ""),
    left: text(row.left, ""),
    right: text(row.right, ""),
    mobile: text(row.mobile, ""),
  }
}
