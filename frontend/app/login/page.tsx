import type { Metadata } from "next"
import { Landing } from "@/components/landing"

export const metadata: Metadata = { title: "Connexion – MaVille", alternates: { canonical: "/" } }

export default function LoginPage() {
  return <Landing />
}
