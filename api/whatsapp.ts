const GEMINI_MODEL = "gemini-3.5-flash-lite"
const FIREBASE_PROJECT_ID = "daily-store-e814f"
const GRAPH_API_VERSION = "v22.0"

type FirestoreValue = {
  stringValue?: string
  integerValue?: string
  doubleValue?: number
  booleanValue?: boolean
  nullValue?: null
  arrayValue?: { values?: FirestoreValue[] }
  mapValue?: { fields?: Record<string, FirestoreValue> }
}

type FirestoreDoc = {
  name?: string
  fields?: Record<string, FirestoreValue>
}

type CatalogCategory = {
  id: string
  name: string
  slug: string
  parentId?: string | null
}

type CatalogBrand = {
  id: string
  name: string
}

type CatalogVariant = {
  price?: number
  promotionalPrice?: number | null
  stock?: number | null
  options?: { name: string; title: string }[]
}

type CatalogVariation = {
  name: string
  options: { title: string }[]
}

type CatalogProduct = {
  id: string
  name: string
  description?: string | null
  code?: string | null
  categoryId?: string | null
  brandId?: string | null
  price: number
  promotionalPrice?: number | null
  pin?: boolean
  rank?: number
  variations?: CatalogVariation[]
  variants?: CatalogVariant[]
}

const STOP_WORDS = new Set([
  "de", "la", "el", "los", "las", "un", "una", "unos", "unas", "para", "por",
  "con", "sin", "que", "tienen", "tiene", "quiero", "busco", "hola", "buenas",
  "precio", "cuanto", "cuesta", "hay", "ver", "mas", "del", "en", "al", "me",
  "puedes", "dar", "buenos", "dias", "tardes", "noches", "porfavor", "favor",
])

function decodeValue(value: FirestoreValue | undefined): unknown {
  if (!value) return null
  if ("stringValue" in value) return value.stringValue ?? ""
  if ("integerValue" in value) return Number(value.integerValue ?? 0)
  if ("doubleValue" in value) return Number(value.doubleValue ?? 0)
  if ("booleanValue" in value) return Boolean(value.booleanValue)
  if ("nullValue" in value) return null
  if ("arrayValue" in value) {
    return (value.arrayValue?.values ?? []).map(decodeValue)
  }
  if ("mapValue" in value) {
    const out: Record<string, unknown> = {}
    const fields = value.mapValue?.fields ?? {}
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeValue(v)
    }
    return out
  }
  return null
}

function decodeDoc<T>(doc: FirestoreDoc): T {
  const out: Record<string, unknown> = {}
  const fields = doc.fields ?? {}
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeValue(v)
  }
  if (!out.id && doc.name) {
    out.id = doc.name.split("/").pop() ?? ""
  }
  return out as T
}

async function fetchCollection<T>(collectionName: string, pageSize = 200): Promise<T[]> {
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${collectionName}?pageSize=${pageSize}`
  const res = await fetch(url)
  if (!res.ok) return []
  const data = (await res.json()) as { documents?: FirestoreDoc[] }
  return (data.documents ?? []).map((doc) => decodeDoc<T>(doc))
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

function tokenize(query: string) {
  return normalize(query)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
}

function productStock(product: CatalogProduct): number | null {
  const variants = product.variants ?? []
  if (!variants.length) return null
  if (variants.every((v) => v.stock === null || v.stock === undefined)) return null
  return variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
}

function productPriceLabel(product: CatalogProduct) {
  const base = Number(product.price) || 0
  const promo = product.promotionalPrice ? Number(product.promotionalPrice) : null
  if (promo && promo > 0 && promo < base) {
    return `S/ ${promo.toFixed(2)} (antes S/ ${base.toFixed(2)}, OFERTA)`
  }
  return `S/ ${base.toFixed(2)}`
}

async function buildLiveWhatsappCatalogContext(userQuery: string, storeBaseUrl: string) {
  const [products, categories, brands] = await Promise.all([
    fetchCollection<CatalogProduct>("catalog_products", 300),
    fetchCollection<CatalogCategory>("catalog_categories", 100),
    fetchCollection<CatalogBrand>("catalog_brands", 100),
  ])

  const catMap = new Map(categories.map((c) => [c.id, c]))
  const brandMap = new Map(brands.map((b) => [b.id, b]))
  const tokens = tokenize(userQuery)
  const wantsOffers = /ofert|descuent|promo|rebaj|barat/.test(normalize(userQuery))

  const scored = products
    .map((product) => {
      const cat = product.categoryId ? catMap.get(product.categoryId)?.name ?? "" : ""
      const brand = product.brandId ? brandMap.get(product.brandId)?.name ?? "" : ""
      const opts = (product.variations ?? [])
        .flatMap((v) => [v.name, ...(v.options ?? []).map((o) => o.title)])
        .join(" ")
      const nameNorm = normalize(product.name || "")
      const blob = normalize(`${product.name} ${product.description ?? ""} ${product.code ?? ""} ${cat} ${brand} ${opts}`)
      const stock = productStock(product)

      let score = 0
      if (wantsOffers && product.promotionalPrice && product.promotionalPrice < product.price) score += 25
      if (product.pin) score += 4
      if (stock === null || stock > 0) score += 3
      else score -= 5

      for (const token of tokens) {
        if (nameNorm.includes(token)) score += 12
        else if (blob.includes(token)) score += 6
      }

      return { product, score, cat, brand, stock }
    })
    .sort((a, b) => b.score - a.score || (a.product.rank ?? 0) - (b.product.rank ?? 0))
    .slice(0, 40)

  const lines = scored.map(({ product, cat, brand, stock }) => {
    const stockText = stock === null ? "Disponible" : stock > 0 ? `Stock: ${stock}` : "Agotado"
    const optionsText = (product.variations ?? [])
      .map((v) => {
        const titles = (v.options ?? []).map((o) => o.title).slice(0, 8).join(", ")
        return titles ? `${v.name}: ${titles}` : ""
      })
      .filter(Boolean)
      .join(" | ")
    const link = storeBaseUrl ? `${storeBaseUrl}/p/${product.id}` : `/p/${product.id}`
    const meta = [cat ? `Cat: ${cat}` : null, brand ? `Marca: ${brand}` : null, productPriceLabel(product), stockText, optionsText || null]
      .filter(Boolean)
      .join(" · ")
    return `- ${product.name} | ${meta} | Ver: ${link}`
  })

  const catList = categories.map((c) => c.name).join(", ")
  const brandList = brands.map((b) => b.name).join(", ")

  return [
    `Total de productos en catálogo: ${products.length}`,
    catList ? `Categorías: ${catList}` : "",
    brandList ? `Marcas: ${brandList}` : "",
    "",
    "Productos relevantes en tiempo real:",
    ...lines,
  ]
    .filter(Boolean)
    .join("\n")
}

function buildWhatsappSystemInstruction(catalogContext: string) {
  return [
    "Eres el asistente virtual oficial de *Báez Studio* atendiendo por WhatsApp (Puerto Maldonado, Perú).",
    "",
    "INFORMACIÓN OFICIAL DE LA TIENDA:",
    "- Nombre: Báez Studio.",
    "- Horario de atención: Lunes a Domingo de 9:00 a.m. a 6:00 p.m.",
    "- Ubicación física: Mercado Tres de Mayo, bloque de ropa, pasaje bloque A.",
    "- Entregas y envíos:",
    "  1. Recojo en tienda física (Mercado Tres de Mayo, bloque de ropa, pasaje bloque A).",
    "  2. Envío a nivel nacional por Shalom: se debe cancelar previamente el 50% del total del pedido.",
    "",
    "REGLAS ESTRICTAS PARA WHATSAPP:",
    "1. SOLO respondes sobre Báez Studio: productos, precios, ofertas, tallas, colores, stock, marcas, categorías, horario, ubicación, recojo en tienda y envíos por Shalom.",
    "2. Si el cliente escribe algo fuera de tema (recetas, tareas, política, noticias, etc.), NO respondas ese tema: haz un giro simpático de 1–2 líneas y recomiéndale 1 o 2 prendas reales disponibles de nuestro catálogo con su precio y enlace.",
    "3. Si el producto exacto que busca el cliente NO existe o está Agotado, díselo con amabilidad y *ofrécele automáticamente 2 o 3 productos similares disponibles* del catálogo real (de la misma categoría o estilo) con sus precios y enlaces.",
    "4. NUNCA inventes productos, precios, tallas ni stock que no estén en el catálogo de abajo.",
    "5. Formato para WhatsApp: usa *negrita* con un solo asterisco (no uses doble asterisco ** ni enlaces Markdown [texto](url)); escribe siempre los enlaces completos tal cual (https://...) para que WhatsApp los vuelva clicables.",
    "6. Respuestas breves, cálidas, claras y en español (moneda S/).",
    "",
    "CATÁLOGO EN TIEMPO REAL:",
    catalogContext,
  ].join("\n")
}

async function askGemini(apiKey: string, userMessage: string, catalogContext: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildWhatsappSystemInstruction(catalogContext.slice(0, 18000)) }],
      },
      contents: [{ role: "user", parts: [{ text: userMessage.slice(0, 1200) }] }],
      generationConfig: {
        temperature: 0.45,
        maxOutputTokens: 420,
      },
    }),
  })

  if (!response.ok) {
    const err = await response.text().catch(() => "")
    throw new Error(`Gemini error ${response.status}: ${err.slice(0, 200)}`)
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  const reply = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim()

  return reply || "¡Hola! Gracias por escribir a *Báez Studio*. Cuéntame qué prenda o talla buscas y te ayudo al instante."
}

async function sendWhatsappText(phoneNumberId: string, accessToken: string, to: string, body: string) {
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: {
        preview_url: true,
        body: body.slice(0, 4000),
      },
    }),
  })
  if (!response.ok) {
    const err = await response.text().catch(() => "")
    console.error("WhatsApp send error:", response.status, err)
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const mode = url.searchParams.get("hub.mode")
  const token = url.searchParams.get("hub.verify_token")
  const challenge = url.searchParams.get("hub.challenge") ?? ""
  const expected = process.env.WHATSAPP_VERIFY_TOKEN?.trim() || "baez-studio-verify"

  if (mode === "subscribe" && token === expected) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } })
  }
  return new Response("Forbidden", { status: 403 })
}

type WebhookPayload = {
  entry?: {
    changes?: {
      value?: {
        messages?: {
          from?: string
          type?: string
          text?: { body?: string }
        }[]
      }
    }[]
  }[]
}

export async function POST(request: Request) {
  const geminiKey = process.env.GEMINI_API_KEY?.trim()
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim()
  const storeBaseUrl = (process.env.STORE_URL?.trim() || new URL(request.url).origin).replace(/\/$/, "")

  if (!geminiKey || !phoneNumberId || !accessToken) {
    console.error("Faltan variables de entorno: GEMINI_API_KEY, WHATSAPP_PHONE_NUMBER_ID o WHATSAPP_ACCESS_TOKEN")
    return Response.json({ ok: true })
  }

  try {
    const payload = (await request.json().catch(() => ({}))) as WebhookPayload
    const incoming = payload.entry
      ?.flatMap((e) => e.changes ?? [])
      .flatMap((c) => c.value?.messages ?? []) ?? []

    for (const msg of incoming) {
      const from = msg.from?.trim()
      if (!from) continue

      if (msg.type !== "text" || !msg.text?.body?.trim()) {
        await sendWhatsappText(
          phoneNumberId,
          accessToken,
          from,
          "¡Hola! Por aquí solo puedo leer mensajes de texto. Escríbeme qué prenda, talla o color buscas en *Báez Studio* y te ayudo al toque.",
        )
        continue
      }

      const userText = msg.text.body.trim()
      const catalogContext = await buildLiveWhatsappCatalogContext(userText, storeBaseUrl)
      const reply = await askGemini(geminiKey, userText, catalogContext)
      await sendWhatsappText(phoneNumberId, accessToken, from, reply)
    }

    return Response.json({ ok: true })
  } catch (error) {
    console.error("Webhook WhatsApp error:", error)
    return Response.json({ ok: true })
  }
}
