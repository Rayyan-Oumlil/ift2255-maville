import type { UserType } from "@/contexts/AuthContext"

export type Role = NonNullable<UserType>

export const HOME: Record<Role, string> = {
  RESIDENT: "/residents/signalements",
  PRESTATAIRE: "/prestataires",
  STPM: "/stpm/candidatures",
}

export const DEMO_ACCOUNTS: { label: string; identifier: string; password: string }[] = [
  { label: "Entrer comme résident", identifier: "marie@test.com", password: "password123" },
  { label: "Entrer comme prestataire", identifier: "ABC123", password: "password123" },
  { label: "Entrer comme agent de la Ville", identifier: "stpm1", password: "password123" },
]

export function formatDate(value?: string) {
  if (!value) return ""
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  return date.toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" })
}
