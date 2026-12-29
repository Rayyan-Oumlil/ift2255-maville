"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { HOME } from "@/lib/roles"

export default function IndexPage() {
  const { userType, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading) router.replace(userType ? HOME[userType] : "/login")
  }, [isLoading, userType, router])

  return <p className="p-6 text-muted-foreground">Chargement...</p>
}
