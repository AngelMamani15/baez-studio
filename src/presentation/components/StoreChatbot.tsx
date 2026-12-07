import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { Send, X } from "lucide-react"
import botAvatar from "../../assets/botcito.png"
import { buildRealTimeCatalogContext } from "../../application/chat/build-chat-context.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { useCart } from "../cart/cart-context.ts"
import { useCatalog } from "../catalog/catalog-context.ts"

type Message = {
  id: string
  role: "user" | "assistant"
  text: string
}

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  text: "¡Hola! Soy el asistente de **Báez Studio**. Pregúntame por productos en stock, precios, ofertas, tallas, horario, ubicación o envíos por Shalom.",
}

const QUICK_PROMPTS = [
  "Horario y ubicación",
  "¿Cómo son los envíos?",
  "¿Qué ofertas tienen?",
]

function renderRichText(text: string, onNavigate: () => void): ReactNode[] {
  const lines = text.split("\n")
  return lines.map((line, lineIdx) => {
    const tokens: ReactNode[] = []
    const regex = /(\[([^\]]+)\]\((\/[^\s)]+)\)|\*\*([^*]+)\*\*)/g
    let lastIndex = 0
    let match: RegExpExecArray | null
    let partIdx = 0

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(line.slice(lastIndex, match.index))
      }
      if (match[2] && match[3]) {
        tokens.push(
          <Link
            key={`l-${lineIdx}-${partIdx}`}
            to={match[3]}
            className="chatbot__product-link"
            onClick={onNavigate}
          >
            {match[2]}
          </Link>,
        )
      } else if (match[4]) {
        tokens.push(<strong key={`b-${lineIdx}-${partIdx}`}>{match[4]}</strong>)
      }
      lastIndex = regex.lastIndex
      partIdx += 1
    }

    if (lastIndex < line.length) {
      tokens.push(line.slice(lastIndex))
    }

    return (
      <p key={`p-${lineIdx}`} className="chatbot__line">
        {tokens.length ? tokens : "\u00A0"}
      </p>
    )
  })
}

export function StoreChatbot() {
  useCatalog()
  const cart = useCart()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE])
  const [loading, setLoading] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const msgSeq = useRef(0)

  function nextId(prefix: string) {
    msgSeq.current += 1
    return `${prefix}-${msgSeq.current}`
  }

  useEffect(() => {
    if (!open) return
    const node = listRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, loading, open])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  async function sendText(rawText: string) {
    const trimmed = rawText.trim()
    if (!trimmed || loading) return

    const userMessage: Message = {
      id: nextId("u"),
      role: "user",
      text: trimmed,
    }
    const nextHistory = [...messages, userMessage]
    setMessages(nextHistory)
    setInput("")
    setLoading(true)

    try {
      const catalogContext = buildRealTimeCatalogContext({
        store: container.getStore(),
        categories: container.listCategories(),
        brands: container.listBrands(),
        products: container.listProducts(),
        userQuery: trimmed,
      })

      const payloadMessages = nextHistory
        .filter((item) => item.id !== "welcome")
        .map(({ role, text }) => ({ role, text }))

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: payloadMessages,
          catalogContext,
        }),
      })

      const data = (await response.json().catch(() => ({}))) as { reply?: string; error?: string }
      if (!response.ok || !data.reply) {
        throw new Error(data.error || "No se pudo obtener respuesta.")
      }

      setMessages((current) => [
        ...current,
        { id: nextId("a"), role: "assistant", text: data.reply! },
      ])
    } catch (error) {
      console.error("Chatbot error:", error)
      setMessages((current) => [
        ...current,
        {
          id: nextId("e"),
          role: "assistant",
          text: "En este momento no pude conectarme. Intenta nuevamente en unos segundos o escríbenos por WhatsApp.",
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    void sendText(input)
  }

  function handleNavigate() {
    if (window.matchMedia("(max-width: 680px)").matches) {
      setOpen(false)
    }
  }

  return (
    <div className={`chatbot ${cart.isOpen ? "is-hidden" : ""}`}>
      {open ? (
        <section className="chatbot__panel" role="dialog" aria-label="Asistente virtual de Báez Studio">
          <header className="chatbot__head">
            <div className="chatbot__identity">
              <img src={botAvatar} alt="Asistente Báez Studio" className="chatbot__avatar" />
              <div>
                <strong>Asistente Báez Studio</strong>
                <span>
                  <i className="chatbot__online" /> En línea · Catálogo en vivo
                </span>
              </div>
            </div>
            <button
              type="button"
              className="chatbot__close"
              aria-label="Cerrar chat"
              onClick={() => setOpen(false)}
            >
              <X size={18} />
            </button>
          </header>

          <div className="chatbot__messages" ref={listRef}>
            {messages.map((message) => (
              <div
                key={message.id}
                className={`chatbot__msg ${message.role === "user" ? "is-user" : "is-bot"}`}
              >
                {message.role === "assistant" ? (
                  <img src={botAvatar} alt="" className="chatbot__msg-avatar" />
                ) : null}
                <div className="chatbot__bubble">{renderRichText(message.text, handleNavigate)}</div>
              </div>
            ))}
            {loading ? (
              <div className="chatbot__msg is-bot">
                <img src={botAvatar} alt="" className="chatbot__msg-avatar" />
                <div className="chatbot__bubble chatbot__typing" aria-label="Escribiendo">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            ) : null}
          </div>

          {messages.length <= 2 ? (
            <div className="chatbot__quick">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendText(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          ) : null}

          <form className="chatbot__form" onSubmit={onSubmit}>
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Pregunta por prendas, tallas, envíos…"
              aria-label="Escribe tu consulta"
              disabled={loading}
            />
            <button
              type="submit"
              className="chatbot__send"
              aria-label="Enviar mensaje"
              disabled={loading || !input.trim()}
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        className={`chatbot__fab ${open ? "is-open" : ""}`}
        aria-label={open ? "Cerrar asistente" : "Abrir asistente virtual"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="chatbot__fab-ring">
          <img src={botAvatar} alt="Asistente Báez Studio" />
        </span>
        {!open ? <span className="chatbot__fab-label">Asistente</span> : null}
      </button>
    </div>
  )
}
