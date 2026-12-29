"use client"

import { useAuth } from "@/contexts/AuthContext"
import { useApiMutation, useApiQuery } from "@/hooks/use-api-query"
import * as api from "@/lib/api"

export function useInbox() {
  const { user, userType } = useAuth()

  const base =
    userType === "RESIDENT" && user?.email
      ? `/residents/${encodeURIComponent(user.email)}`
      : userType === "PRESTATAIRE" && user?.neq
        ? `/prestataires/${encodeURIComponent(user.neq)}`
        : userType === "STPM"
          ? "/stpm"
          : null

  const query = useApiQuery(
    ["notifications", base ?? ""],
    () => {
      if (userType === "RESIDENT") return api.getResidentNotifications(user!.email!)
      if (userType === "PRESTATAIRE") return api.getPrestataireNotifications(user!.neq!)
      return api.getStpmNotifications()
    },
    { enabled: base !== null, refetchInterval: 30_000 },
  )

  const notifications = [...(query.data?.notifications ?? [])].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  )

  const markRead = useApiMutation((id: string) => api.markNotificationRead(base!, id))
  const remove = useApiMutation((id: string) => api.deleteNotification(base!, id))

  return {
    notifications,
    unreadCount: notifications.filter((n) => !n.lu).length,
    isLoading: query.isLoading,
    error: query.error,
    markRead: markRead.mutate,
    remove: remove.mutate,
  }
}
