"use client"

import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"
import BellIcon from "@/components/icons/bell"
import { useInbox } from "@/hooks/use-inbox"

export function MobileHeader() {
  const { unreadCount } = useInbox()

  return (
    <div className="lg:hidden h-header-mobile sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="flex items-center justify-between px-4 py-3">
        <SidebarTrigger aria-label="Ouvrir le menu" />
        <span className="rounded bg-primary px-3 py-1 text-sm font-display text-primary-foreground">MAVILLE</span>
        <Button asChild variant="secondary" size="icon" className="relative">
          <Link href="/notifications" aria-label={`Notifications (${unreadCount} non lues)`}>
            {unreadCount > 0 && (
              <Badge className="absolute border-2 border-background -top-1 -left-2 h-5 w-5 text-xs p-0 flex items-center justify-center">
                {unreadCount > 9 ? "9+" : unreadCount}
              </Badge>
            )}
            <BellIcon className="size-4" />
          </Link>
        </Button>
      </div>
    </div>
  )
}
