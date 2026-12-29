"use client"

import { Button } from "@/components/ui/button"
import { useInbox } from "@/hooks/use-inbox"
import { formatDate } from "@/lib/roles"

export default function NotificationList() {
  const { notifications, isLoading, error, markRead, remove } = useInbox()

  if (isLoading) return <p className="text-sm text-muted-foreground">Chargement...</p>
  if (error) return <p className="text-sm text-destructive">{error.message}</p>
  if (notifications.length === 0) return <p className="text-sm text-muted-foreground">Aucune notification.</p>

  return (
    <ul className="space-y-2">
      {notifications.map((n) => (
        <li key={n.id} className={`rounded border p-3 ${n.lu ? "opacity-60" : "border-success"}`}>
          <p className="text-sm break-words">{n.message}</p>
          <p className="mt-1 text-xs text-muted-foreground">{formatDate(n.date)}</p>
          {n.id && (
            <div className="mt-2 flex gap-2">
              {!n.lu && (
                <Button size="sm" variant="secondary" onClick={() => markRead(n.id!)}>Marquer comme lue</Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => remove(n.id!)}>Supprimer</Button>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
