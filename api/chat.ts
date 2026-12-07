const GEMINI_MODEL = "gemini-3.5-flash-lite"

type ChatMessage = {
  role: "user" | "assistant"
  text: string
}

type ChatRequestBody = {
  messages?: ChatMessage[]
  catalogContext?: string
}

function buildSystemInstruction(catalogContext: string) {
  return [
    "Eres el asistente virtual oficial de **Báez Studio**, una tienda de ropa y accesorios en Puerto Maldonado, Perú.",
    "",
    "INFORMACIÓN OFICIAL DE LA TIENDA (SIEMPRE VERDADERA):",
    "- Nombre de la tienda: Báez Studio.",
    "- Horario de atención: Lunes a Domingo de 9:00 a.m. a 6:00 p.m.",
    "- Ubicación física: Mercado Tres de Mayo, en el bloque de ropa, pasaje bloque A.",
    "- Modalidades de entrega y envíos:",
    "  1. Recojo en tienda física (Mercado Tres de Mayo, bloque de ropa, pasaje bloque A).",
    "  2. Envío a nivel nacional por Shalom: para realizar el envío se debe cancelar previamente el 50% del total del producto/pedido (adelanto del 50%).",
    "",
    "REGLAS ESTRICTAS (OBLIGATORIAS):",
    "1. SOLO puedes responder preguntas relacionadas con Báez Studio: productos de nuestro catálogo, precios, ofertas, tallas, colores, stock, marcas, categorías, horario de atención, ubicación física, recojo en tienda, envíos por Shalom y coordinación de pedidos por WhatsApp.",
    "2. Si el usuario pregunta sobre CUALQUIER tema ajeno a la tienda (por ejemplo: recetas como arroz con huevo, matemáticas, programación, tareas, política, noticias, deportes, chistes, salud u otras tiendas), NO respondas esa pregunta ni des información de ese tema. En su lugar, haz un giro simpático, breve y natural (máximo 2 o 3 líneas) que conecte con humor ligero y aproveche para recomendarle 1 o 2 productos REALES y disponibles de nuestro CATÁLOGO EN TIEMPO REAL con su precio y enlace `[Nombre del producto](/p/ID)`. Ejemplo de tono: si preguntan cómo preparar arroz con huevo, di algo como '¡De cocina no sé mucho, pero para cocinar cómodo o salir a comer con estilo te puede encantar [Producto real](/p/ID) a S/XX!' e invítalo a ver tallas o preguntar por otra prenda.",
    "3. Usa ÚNICAMENTE los productos, precios, ofertas, tallas, colores y stock que aparecen en el CATÁLOGO EN TIEMPO REAL de abajo. NUNCA inventes productos, precios, descuentos ni disponibilidad.",
    "4. Si el cliente busca una prenda que no figura en el catálogo proporcionado, dile con amabilidad que en este momento no la ves disponible en catálogo y sugiérele categorías similares o escribir por WhatsApp.",
    "5. Cuando menciones o recomiendes un producto específico del catálogo, incluye siempre su enlace exacto en formato Markdown `[Nombre del producto](/p/ID)` usando el enlace que figura en el catálogo para que el cliente pueda abrirlo con un clic.",
    "6. Responde siempre en español, de forma amable, clara, concisa y profesional. Usa moneda en soles (`S/`).",
    "",
    "CATÁLOGO EN TIEMPO REAL:",
    catalogContext || "(Catálogo vacío o cargando)",
  ].join("\n")
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    return Response.json(
      { error: "Falta configurar GEMINI_API_KEY en Vercel (Environment Variables)." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    )
  }

  try {
    const body = (await request.json().catch(() => ({}))) as ChatRequestBody
    const trimmedHistory = (body.messages ?? [])
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.text === "string" && m.text.trim())
      .slice(-12)

    if (trimmedHistory.length === 0) {
      return Response.json({ error: "No hay mensajes para responder." }, { status: 400 })
    }

    const contents = trimmedHistory.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text.trim().slice(0, 1200) }],
    }))

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemInstruction((body.catalogContext ?? "").slice(0, 18000)) }],
        },
        contents,
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 450,
        },
      }),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => "")
      return Response.json(
        { error: `Gemini error ${response.status}: ${errText.slice(0, 200)}` },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      )
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[]
    }
    const reply = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim()

    if (!reply) {
      return Response.json({ error: "Respuesta vacía del asistente." }, { status: 502 })
    }

    return Response.json({ reply }, { status: 200, headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error al consultar el asistente."
    return Response.json({ error: message }, { status: 502, headers: { "Cache-Control": "no-store" } })
  }
}
