"use client"

import { useAuth } from "@/contexts/AuthContext"
import { HOME, type Role } from "@/lib/roles"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export function ProtectedRoute({ role, children }: { role?: Role; children: React.ReactNode }) {
  const { isAuthenticated, isLoading, userType } = useAuth()
  const router = useRouter()
  const wrongRole = Boolean(role && userType && userType !== role)
  const redirectTo = !isAuthenticated ? "/login" : wrongRole && userType ? HOME[userType] : null

  useEffect(() => {
    if (!isLoading && redirectTo) router.replace(redirectTo)
  }, [isLoading, redirectTo, router])

  if (isLoading || redirectTo) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Chargement...</p>
      </div>
    )
  }

  return <>{children}</>
}
