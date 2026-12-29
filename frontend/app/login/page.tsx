"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { DEMO_ACCOUNTS } from "@/lib/roles"

const STEPS = [
  { who: "Le résident signale", what: "Le lieu et ce qui ne va pas." },
  { who: "Le prestataire postule", what: "Avec un plan, des dates et un coût." },
  { who: "La Ville approuve", what: "Et le résident voit l'avancement." },
]

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const { login, isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  // Rediriger vers le dashboard si déjà authentifié
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push("/")
    }
  }, [isAuthenticated, isLoading, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await signIn(identifier, password)
  }

  const signIn = async (identifier: string, password: string) => {
    setError("")
    setLoading(true)
    
    try {
      const success = await login(identifier, password)
      if (success) {
        router.push("/")
      } else {
        setError("Identifiants invalides")
      }
    } catch (err) {
      setError("Erreur lors de la connexion. Veuillez réessayer.")
    } finally {
      setLoading(false)
    }
  }

  // Afficher un loader pendant le chargement initial
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <p className="text-muted-foreground">Chargement...</p>
      </div>
    )
  }

  // Ne rien afficher si déjà authentifié (redirection en cours)
  if (isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <p className="text-muted-foreground">Redirection vers le tableau de bord...</p>
      </div>
    )
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 bg-background px-4 py-10 lg:grid-cols-2">
      <section aria-labelledby="pitch">
        <p className="inline-block rounded bg-primary px-3 py-1 text-lg font-display text-primary-foreground">MAVILLE</p>
        <h1 id="pitch" className="mt-5 text-4xl font-display leading-none sm:text-6xl">
          Un nid-de-poule? Suivez sa réparation.
        </h1>
        <p className="mt-4 max-w-md text-muted-foreground">
          Signalez un problème de rue, voyez qui s'en occupe et suivez chaque étape jusqu'à la fin des travaux.
        </p>
        <ol className="mt-8 space-y-3">
          {STEPS.map((step, index) => (
            <li key={step.who} className="flex items-center gap-3 rounded border-2 border-pop p-3">
              <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded bg-pop font-display text-lg text-accent-foreground">
                {index + 1}
              </span>
              <span className="text-sm">
                <strong className="block">{step.who}</strong>
                <span className="text-muted-foreground">{step.what}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-xs text-muted-foreground">
          Projet étudiant de l'Université de Montréal. Ce n'est pas un service de la Ville de Montréal.
        </p>
      </section>

      <Card className="w-full max-w-md justify-self-center">
        <CardHeader className="h-auto py-2">
          <CardTitle className="text-center text-xl font-bold text-accent-foreground">Essayez la démo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 rounded bg-card p-4">
          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.identifier}
                type="button"
                className="h-11 w-full"
                disabled={loading}
                onClick={() => signIn(account.identifier, account.password)}
              >
                {account.label}
              </Button>
            ))}
          </div>

          {error && (
            <div role="alert" className="p-3 text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 border-t pt-4">
            <p className="text-sm text-muted-foreground">Ou connectez-vous avec votre compte</p>
            <div className="space-y-2">
              <Label htmlFor="identifier">Courriel (résident) ou NEQ (prestataire)</Label>
              <Input id="identifier" type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required disabled={loading} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={loading} />
            </div>
            <Button type="submit" variant="outline" className="h-11 w-full" disabled={loading}>
              {loading ? "Connexion..." : "Se connecter"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
