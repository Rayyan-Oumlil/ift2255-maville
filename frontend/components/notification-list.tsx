"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { QueryState } from "@/components/query-state"
import { useInbox } from "@/hooks/use-inbox"
import { formatDate } from "@/lib/format"

export default function NotificationList() {
  const { query, notifications = [], unreadCount, markRead, markAllRead, remove } = useInbox()

  return (
    <>
      <QueryState query={query} isEmpty={notifications.length === 0} empty="Aucune notification. Vous serez prévenu ici à chaque étape." />
      {unreadCount > 0 && (
        <Button variant="outline" className="self-start" disabled={markAllRead.isPending} onClick={() => markAllRead.mutate(undefined)}>
          Tout marquer comme lu
        </Button>
      )}
      <ul className="space-y-2">
        {notifications.map((n) => (
          <li key={n.id} className={`rounded border p-3 ${n.lu ? "text-muted-foreground" : "border-success"}`}>
            <p className="text-sm break-words">{n.message}</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatDate(n.date)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {n.problemeId && (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/signalements/${n.problemeId}`} onClick={() => { if (!n.lu) markRead.mutate(n.id) }}>Voir</Link>
                </Button>
              )}
              {!n.lu && (
                <Button size="sm" variant="secondary" disabled={markRead.isPending} onClick={() => markRead.mutate(n.id)}>Marquer comme lue</Button>
              )}
              <Button size="sm" variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate(n.id)}>Supprimer</Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
