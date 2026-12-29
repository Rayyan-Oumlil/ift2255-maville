"use client"

import { useQuery } from "@tanstack/react-query"
import { useAuth } from "@/contexts/AuthContext"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"

function inboxPath({ user, userType }: ReturnType<typeof useAuth>) {
  if (userType === "RESIDENT") return `/residents/${encodeURIComponent(user!.email!)}`
  if (userType === "PRESTATAIRE") return `/prestataires/${encodeURIComponent(user!.neq!)}`
  return userType === "STPM" ? "/stpm" : null
}

export function useInbox() {
  const box = inboxPath(useAuth())
  const query = useQuery({
    queryKey: ["notifications", box],
    queryFn: () => api.getNotifications(box!),
    enabled: box !== null,
    refetchInterval: 15_000,
  })
  const markRead = useApiMutation((id: string) => api.marquerLue(box!, id))
  const markAllRead = useApiMutation(() => api.marquerToutesLues(box!))
  const remove = useApiMutation((id: string) => api.supprimerNotification(box!, id))
  const notifications = query.data?.notifications

  return {
    box,
    query,
    notifications,
    unreadCount: notifications?.filter((n) => !n.lu).length ?? 0,
    markRead,
    markAllRead,
    remove,
  }
}
