"use client"

import { useAuth } from "@/contexts/AuthContext"
import { HOME, type Role } from "@/lib/roles"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export function ProtectedRoute({ role, children }: { role?: Role; children: React.ReactNode }) {
  const { isLoading, userType } = useAuth()
  const router = useRouter()
  const redirectTo = !userType ? "/login" : role && userType !== role ? HOME[userType] : null

  useEffect(() => {
    if (!isLoading && redirectTo) router.replace(redirectTo)
  }, [isLoading, redirectTo, router])

  if (isLoading || redirectTo) {
    return <p role="status" className="p-6 text-muted-foreground">Chargement...</p>
  }
  return <>{children}</>
}
