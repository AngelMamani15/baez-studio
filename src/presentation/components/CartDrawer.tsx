import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { Button } from "@/components/ui/button.tsx"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet.tsx"
import { buildOrderMessage } from "../../domain/ordering/whatsapp-order.ts"
import { formatPen } from "../../domain/catalog/money.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { useAuth } from "../auth/auth-context.ts"
import { useCart } from "../cart/cart-context.ts"
import { useCatalog } from "../catalog/catalog-context.ts"
import { markResumeCheckout } from "../cart/resume-checkout.ts"

export function CartDrawer() {
  useCatalog()
  const cartState = useCart()
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const store = container.getStore()
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState("")
  const message = buildOrderMessage(store.name, cartState.cart, auth.customer?.name)
  const whatsappHref = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(message)}`

  function goToLoginForOrder() {
    markResumeCheckout()
    cartState.closeCart()
    const next = `${location.pathname}${location.search}`
    navigate(`/entrar?siguiente=${encodeURIComponent(next)}&pedido=1`)
  }

  async function sendOrder() {
    const customer = auth.customer
    if (!customer || sending) return
    setSending(true)
    setSendError("")
    const popup = window.open("about:blank", "_blank")
    try {
      await container.recordOrder(cartState.cart, {
        name: customer.name,
        email: customer.email,
      })
      if (popup) popup.location.href = whatsappHref
      else window.location.href = whatsappHref
    } catch (error) {
      console.error("No se pudo registrar el pedido:", error)
      popup?.close()
      setSendError("No se pudo guardar el pedido en el panel. Inténtalo de nuevo.")
    } finally {
      setSending(false)
    }
  }

  const isEmpty = cartState.cart.lines.length === 0

  return (
    <Sheet open={cartState.isOpen} onOpenChange={(open) => { if (!open) cartState.closeCart() }}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[420px]" aria-label="Carrito">
        <SheetHeader className="border-b border-border pr-12">
          <SheetTitle>Carrito</SheetTitle>
          <SheetDescription>
            {isEmpty ? "Todavía no hay artículos." : `${cartState.quantity} en tu pedido`}
          </SheetDescription>
        </SheetHeader>

        {isEmpty ? (
          <div className="drawer__empty">
            <strong>Carrito vacío</strong>
            <p>Explora el catálogo y agrega artículos a tu carrito.</p>
            <Button type="button" variant="outline" onClick={cartState.closeCart}>
              Seguir navegando
            </Button>
          </div>
        ) : (
          <>
            <ul className="cart-lines">
              {cartState.cart.lines.map((line) => (
                <li key={line.lineId}>
                  {line.image ? <img src={line.image} alt="" /> : <span className="cart-lines__fallback" />}
                  <div>
                    <strong>{line.name}</strong>
                    {line.options.length > 0 && (
                      <p>{line.options.map((option) => `${option.name}: ${option.title}`).join(" · ")}</p>
                    )}
                    <p className="cart-lines__price">{formatPen(line.unitPrice)}</p>
                    <div className="qty">
                      <button type="button" onClick={() => cartState.setQuantity(line.lineId, line.quantity - 1)} aria-label="Quitar uno">
                        −
                      </button>
                      <span>{line.quantity}</span>
                      <button type="button" onClick={() => cartState.setQuantity(line.lineId, line.quantity + 1)} aria-label="Agregar uno">
                        +
                      </button>
                    </div>
                  </div>
                  <button type="button" className="cart-lines__remove" onClick={() => cartState.removeLine(line.lineId)}>
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
            <label className="note">
              Observación
              <textarea
                value={cartState.cart.note}
                placeholder="Escribe aquí la observación de tu pedido"
                onChange={(event) => cartState.setNote(event.target.value)}
              />
            </label>
            <SheetFooter className="drawer__footer border-t border-border">
              <div>
                <span>Total</span>
                <strong>{formatPen(cartState.total)}</strong>
              </div>
              {auth.customer ? (
                <>
                  {sendError ? <p className="drawer__error">{sendError}</p> : null}
                  <Button
                    className="w-full bg-[#1faa59] text-white hover:bg-[#188a48]"
                    type="button"
                    onClick={() => void sendOrder()}
                    disabled={sending}
                  >
                    {sending ? "Registrando pedido…" : "Enviar por WhatsApp"}
                  </Button>
                </>
              ) : (
                <>
                  <p className="drawer__login-hint">
                    Entra a tu cuenta para enviar el pedido. Así queda registrado en el panel con tu nombre y correo.
                  </p>
                  <Button
                    className="w-full bg-[#1faa59] text-white hover:bg-[#188a48]"
                    type="button"
                    onClick={goToLoginForOrder}
                  >
                    Entrar para pedir
                  </Button>
                </>
              )}
              <Button type="button" variant="ghost" onClick={cartState.clear}>
                Vaciar carrito
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
