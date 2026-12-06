import type { Product, ProductOption, ProductVariant } from "./entities.ts"

export type ResolvedMedia = {
  image: string | null
  photos: string[]
  video: string | null
}

function photosOf(image: string | null, gallery: string[]) {
  return [...new Set([image, ...gallery].filter((item): item is string => Boolean(item && item.trim())))]
}

export function optionHasMedia(option: Pick<ProductOption, "image" | "gallery" | "video">) {
  return Boolean(option.image || option.video || option.gallery.length)
}

function variantHasMedia(variant: ProductVariant) {
  return Boolean(variant.image || variant.video || variant.gallery?.length)
}

function packOf(image: string | null, gallery: string[], video: string | null): ResolvedMedia {
  const photos = photosOf(image, gallery)
  return { image: image ?? photos[0] ?? null, photos, video }
}

export function mediaForSelection(
  product: Product,
  selection: Record<string, string>,
  preferredName?: string | null,
): ResolvedMedia {
  const exact = product.variants.find(
    (variant) =>
      variant.options.length > 0 && variant.options.every((option) => selection[option.name] === option.title),
  )
  if (exact && variantHasMedia(exact)) return packOf(exact.image, exact.gallery ?? [], exact.video)

  const names = preferredName
    ? [preferredName, ...Object.keys(selection).filter((name) => name !== preferredName)]
    : Object.keys(selection)
  for (const name of names) {
    const title = selection[name]
    if (!title) continue
    const variant = product.variants.find(
      (item) => item.options.some((option) => option.name === name && option.title === title) && variantHasMedia(item),
    )
    if (variant) return packOf(variant.image, variant.gallery ?? [], variant.video)
    const option = product.variations
      .find((variation) => variation.name === name)
      ?.options.find((item) => item.title === title)
    if (option && optionHasMedia(option)) return packOf(option.image, option.gallery, option.video)
  }

  return packOf(product.image, product.gallery, product.video)
}
