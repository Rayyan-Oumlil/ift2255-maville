"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useInbox } from "@/hooks/use-inbox"

/** Annonce les notifications arrivées pendant la visite, pas celles qui attendaient déjà. */
export function InboxToasts() {
  const { box, notifications } = useInbox()
  const router = useRouter()
  const seen = useRef<{ box: string; ids: Set<string> } | null>(null)

  useEffect(() => {
    if (!box || !notifications) return
    if (seen.current?.box === box) {
      const { ids } = seen.current
      notifications
        .filter((n) => !n.lu && !ids.has(n.id))
        .forEach((n) => toast(n.message, { action: { label: "Voir", onClick: () => router.push(n.problemeId ? `/signalements/${n.problemeId}` : "/notifications") } }))
    }
    seen.current = { box, ids: new Set(notifications.map((n) => n.id)) }
  }, [box, notifications, router])

  return null
}
