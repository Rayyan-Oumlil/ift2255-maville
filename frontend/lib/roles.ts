import type { Session } from "@/lib/api"

export type Role = Session["type"]

export const HOME: Record<Role, string> = {
  RESIDENT: "/residents/signalements",
  PRESTATAIRE: "/prestataires",
  STPM: "/stpm/candidatures",
}

export const DEMO_ACCOUNTS: { role: Role; name: string; identifier: string; password: string }[] = [
  { role: "RESIDENT", name: "résident", identifier: "marie@test.com", password: "password123" },
  { role: "PRESTATAIRE", name: "prestataire", identifier: "ABC123", password: "password123" },
  { role: "STPM", name: "agent de la Ville", identifier: "stpm1", password: "password123" },
]
