import type { Brand, Category, Product, StoreProfile } from "../../domain/catalog/entities.ts"
import { formatPen } from "../../domain/catalog/money.ts"
import { summarizePrice } from "../../domain/catalog/pricing.ts"
import { productStock } from "../../domain/catalog/stock.ts"

const STOP_WORDS = new Set([
  "de",
  "la",
  "el",
  "los",
  "las",
  "un",
  "una",
  "unos",
  "unas",
  "para",
  "por",
  "con",
  "sin",
  "que",
  "tienen",
  "tiene",
  "quiero",
  "busco",
  "hola",
  "buenas",
  "precio",
  "cuanto",
  "cuesta",
  "hay",
  "ver",
  "mas",
  "del",
  "en",
  "al",
  "me",
  "puedes",
  "dar",
])

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

function tokenize(query: string) {
  return normalize(query)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word))
}

function productSearchBlob(
  product: Product,
  categoryMap: Map<string, Category>,
  brandMap: Map<string, Brand>,
) {
  const cat = product.categoryId ? categoryMap.get(product.categoryId)?.name ?? "" : ""
  const brand = product.brandId ? brandMap.get(product.brandId)?.name ?? "" : ""
  const options = product.variations
    .flatMap((v) => [v.name, ...v.options.map((o) => o.title)])
    .join(" ")
  return normalize(`${product.name} ${product.description ?? ""} ${product.code ?? ""} ${cat} ${brand} ${options}`)
}

function scoreProduct(
  product: Product,
  tokens: string[],
  wantsOffers: boolean,
  categoryMap: Map<string, Category>,
  brandMap: Map<string, Brand>,
) {
  const summary = summarizePrice(product)
  const stock = productStock(product)
  let score = 0

  if (wantsOffers && summary.offer) score += 25
  if (product.pin) score += 4
  if (stock === null || stock > 0) score += 3
  else score -= 4

  if (tokens.length > 0) {
    const nameNorm = normalize(product.name)
    const blob = productSearchBlob(product, categoryMap, brandMap)
    for (const token of tokens) {
      if (nameNorm.includes(token)) score += 12
      else if (blob.includes(token)) score += 6
    }
  }
  return score
}

function formatProductLine(
  product: Product,
  categoryMap: Map<string, Category>,
  brandMap: Map<string, Brand>,
) {
  const summary = summarizePrice(product)
  const stock = productStock(product)
  const cat = product.categoryId ? categoryMap.get(product.categoryId)?.name : null
  const brand = product.brandId ? brandMap.get(product.brandId)?.name : null
  const priceText = summary.offer && summary.compareAt
    ? `${summary.from ? "Desde " : ""}${formatPen(summary.amount)} (antes ${formatPen(summary.compareAt)}, OFERTA)`
    : `${summary.from ? "Desde " : ""}${formatPen(summary.amount)}`
  const stockText = stock === null ? "Disponible" : stock > 0 ? `Stock: ${stock}` : "Agotado"
  const optionsText = product.variations
    .map((variation) => {
      const titles = variation.options.map((o) => o.title).slice(0, 8).join(", ")
      return titles ? `${variation.name}: ${titles}` : ""
    })
    .filter(Boolean)
    .join(" | ")

  const meta = [
    cat ? `Cat: ${cat}` : null,
    brand ? `Marca: ${brand}` : null,
    priceText,
    stockText,
    optionsText || null,
  ]
    .filter(Boolean)
    .join(" · ")

  return `- [${product.name}](/p/${product.id}) — ${meta}`
}

export function buildRealTimeCatalogContext(input: {
  store: StoreProfile
  categories: Category[]
  brands: Brand[]
  products: Product[]
  userQuery: string
}) {
  const { store, categories, brands, products, userQuery } = input
  const categoryMap = new Map(categories.map((c) => [c.id, c]))
  const brandMap = new Map(brands.map((b) => [b.id, b]))
  const tokens = tokenize(userQuery)
  const normQuery = normalize(userQuery)
  const wantsOffers = /ofert|descuent|promo|rebaj|barat/.test(normQuery)

  const ranked = [...products]
    .map((product) => ({
      product,
      score: scoreProduct(product, tokens, wantsOffers, categoryMap, brandMap),
    }))
    .sort((left, right) => right.score - left.score || left.product.rank - right.product.rank)
    .slice(0, 45)
    .map((item) => formatProductLine(item.product, categoryMap, brandMap))

  const categorySummary = categories
    .map((c) => {
      const parent = c.parentId ? categoryMap.get(c.parentId)?.name : null
      return parent ? `${parent} › ${c.name}` : c.name
    })
    .join(", ")

  const brandSummary = brands.map((b) => b.name).join(", ")

  return [
    `WhatsApp de tienda: ${store.whatsapp || "963100669"} · Teléfono: ${store.phone || "963100669"}`,
    `Total de productos en catálogo: ${products.length}`,
    categorySummary ? `Categorías disponibles: ${categorySummary}` : "",
    brandSummary ? `Marcas disponibles: ${brandSummary}` : "",
    "",
    "Productos relevantes en tiempo real:",
    ...ranked,
  ]
    .filter((line) => line !== undefined)
    .join("\n")
}
