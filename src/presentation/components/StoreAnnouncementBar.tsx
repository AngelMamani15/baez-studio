import { useEffect, useState } from "react"
import { normalizeStoreProfile } from "../../domain/catalog/store-media.ts"
import { container } from "../../infrastructure/composition/container.ts"
import { useCatalog } from "../catalog/catalog-context.ts"
import "./StoreAnnouncementBar.css"

const ROTATE_MS = 4500

export function StoreAnnouncementBar() {
  useCatalog()
  const notices = normalizeStoreProfile(container.getStore()).home.announcements.map((item) => item.trim()).filter(Boolean)
  const [index, setIndex] = useState(0)
  const notice = notices[index] ?? notices[0] ?? ""

  const signature = notices.join("\n")

  useEffect(() => {
    if (notices.length < 2) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % notices.length)
    }, ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [signature, notices.length])

  if (!notice) return null

  return (
    <div className="store-announcement" role="region" aria-label="Avisos de la tienda">
      <p key={notice} className="store-announcement__text" aria-live="polite">
        {notice}
      </p>
    </div>
  )
}
