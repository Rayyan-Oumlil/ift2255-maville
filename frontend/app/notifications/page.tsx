"use client"

import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import NotificationList from "@/components/notification-list"
import EmailIcon from "@/components/icons/email"

export default function NotificationsPage() {
  return (
    <ProtectedRoute>
      <DashboardPageLayout
      header={{
        title: "Notifications",
        description: "Toutes vos notifications",
        icon: EmailIcon,
      }}
    >
      <NotificationList />
    </DashboardPageLayout>
    </ProtectedRoute>
  )
}
