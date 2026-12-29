"use client"

import { usePathname } from "next/navigation"
import { SidebarProvider } from "@/components/ui/sidebar"
import { MobileHeader } from "@/components/dashboard/mobile-header"
import { DashboardSidebar } from "@/components/dashboard/sidebar"
import { InboxToasts } from "@/components/inbox-toasts"

const WITHOUT_MENU = ["/", "/login"]

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (WITHOUT_MENU.includes(usePathname())) return <>{children}</>

  return (
    <SidebarProvider>
      <InboxToasts />
      <MobileHeader />
      <div className="w-full grid grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)] gap-gap px-4 sm:px-6 lg:px-sides">
        <div className="hidden lg:block">
          <DashboardSidebar />
        </div>
        <main className="w-full">{children}</main>
      </div>
    </SidebarProvider>
  )
}
