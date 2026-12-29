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
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-gap px-4 sm:px-6 lg:px-sides">
        <div className="hidden lg:block col-span-2 top-0 relative">
          <DashboardSidebar />
        </div>
        <main className="col-span-1 lg:col-span-10 w-full">{children}</main>
      </div>
    </SidebarProvider>
  )
}
