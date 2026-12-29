"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { login as signIn, type Session } from "@/lib/api"

const STORAGE_KEY = "auth"

interface AuthContextType {
  user: Session["user"] | null
  userType: Session["type"] | null
  isLoading: boolean
  login: (identifier: string, password: string) => Promise<Session>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function readSaved(): Session | null {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (!saved) return null
  try {
    const session = JSON.parse(saved) as Session
    if (session.type && session.user) return session
  } catch {
    // contenu illisible : traité comme une session absente
  }
  localStorage.removeItem(STORAGE_KEY)
  return null
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const queryClient = useQueryClient()

  useEffect(() => {
    setSession(readSaved())
    setIsLoading(false)
  }, [])

  const login = async (identifier: string, password: string) => {
    const { type, user } = await signIn(identifier, password)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ type, user }))
    queryClient.clear()
    setSession({ type, user })
    return { type, user }
  }

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY)
    queryClient.clear()
    setSession(null)
  }

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, userType: session?.type ?? null, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider")
  return context
}
