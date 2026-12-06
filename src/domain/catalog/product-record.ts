import type { Brand, Product, ProductOption, ProductVariant, ProductVariation } from "./entities.ts"
import { normalizeProductCost } from "./profit.ts"
import { slugify } from "./slug.ts"

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : ""
}

function normalizeOption(value: Partial<ProductOption> | undefined): ProductOption {
  const gallery = [...new Set((value?.gallery ?? []).filter((item) => typeof item === "string" && item.trim()))]
  const image = text(value?.image) || gallery[0] || null
  return {
    title: text(value?.title),
    image,
    gallery,
    video: text(value?.video) || null,
  }
}

function normalizeVariation(variation: ProductVariation): ProductVariation {
  return {
    ...variation,
    options: (variation.options ?? []).map((option) => normalizeOption(option)),
  }
}

function normalizeVariant(variant: ProductVariant): ProductVariant {
  const gallery = [...new Set((variant.gallery ?? []).filter((item) => typeof item === "string" && item.trim()))]
  return {
    ...variant,
    image: text(variant.image) || gallery[0] || null,
    gallery,
    video: text(variant.video) || null,
  }
}

export function normalizeCatalogProduct(product: Product): Product {
  const base = normalizeProductCost(product)
  return {
    ...base,
    brandId: text(product.brandId) || null,
    variations: (product.variations ?? []).map((variation) => normalizeVariation(variation)),
    variants: (product.variants ?? []).map((variant) => normalizeVariant(variant)),
  }
}

export function normalizeBrand(value: unknown): Brand | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<Brand>
  const name = text(row.name)
  const id = text(row.id)
  if (!id || !name) return null
  return {
    id,
    name,
    slug: text(row.slug) || slugify(name),
    logo: text(row.logo) || null,
    order: typeof row.order === "number" && Number.isFinite(row.order) ? row.order : 0,
  }
}
