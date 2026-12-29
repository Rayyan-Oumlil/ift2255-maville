"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { DEMO_ACCOUNTS, HOME } from "@/lib/roles"

const STEPS = [
  { who: "Le résident signale", what: "Le lieu et ce qui ne va pas." },
  { who: "Le prestataire postule", what: "Avec un plan, des dates et un coût." },
  { who: "La Ville approuve", what: "Et le résident voit l'avancement." },
]

/** Première page : à quoi sert MaVille, et une entrée en un clic par rôle. */
export function Landing() {
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState<string | null>(null)
  const { login, userType } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (userType) router.replace(HOME[userType])
  }, [userType, router])

  const signIn = async (id: string, secret: string, button: string) => {
    setError("")
    setPending(button)
    try {
      await login(id, secret)
    } catch (e) {
      setError((e as Error).message)
      setPending(null)
    }
  }

  const busy = pending !== null || userType !== null

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl content-center items-start gap-x-10 gap-y-8 bg-background px-4 py-8 lg:grid-cols-2">
      <section aria-labelledby="pitch" className="lg:self-end">
        <p className="inline-block rounded bg-primary px-3 py-1 text-lg font-display text-primary-foreground">MAVILLE</p>
        <h1 id="pitch" className="mt-5 text-4xl font-display leading-none sm:text-6xl">
          Un nid-de-poule? Suivez sa réparation.
        </h1>
        <p className="mt-4 max-w-md text-muted-foreground">
          Signalez un problème de rue, voyez qui s&apos;en occupe et suivez chaque étape jusqu&apos;à la fin des travaux.
        </p>
      </section>

      <Card className="w-full max-w-md justify-self-center lg:row-span-2 lg:self-center">
        <CardHeader className="py-2">
          <CardTitle className="text-center text-xl">Essayez la démo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 rounded bg-card p-4">
          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.role}
                type="button"
                className="h-11 w-full"
                disabled={busy}
                onClick={() => signIn(account.identifier, account.password, account.role)}
              >
                {pending === account.role ? "Ouverture..." : `Entrer comme ${account.name}`}
              </Button>
            ))}
            <p className="text-xs text-muted-foreground">
              Démo partagée : ce que vous ajoutez est visible par les autres visiteurs.
            </p>
          </div>

          {error && (
            <div role="alert" className="p-3 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              signIn(identifier, password, "form")
            }}
            className="space-y-3 border-t pt-4"
          >
            <p className="text-sm text-muted-foreground">Ou connectez-vous avec votre compte</p>
            <div className="space-y-2">
              <Label htmlFor="identifier">Courriel (résident) ou NEQ (prestataire)</Label>
              <Input id="identifier" autoComplete="username" autoCapitalize="none" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required disabled={busy} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={busy} />
            </div>
            <Button type="submit" variant="outline" className="h-11 w-full" disabled={busy}>
              {pending === "form" ? "Connexion..." : "Se connecter"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <section aria-label="Comment ça marche">
        <ol className="space-y-3">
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
          Projet étudiant de l&apos;Université de Montréal. Ce n&apos;est pas un service de la Ville de Montréal.
        </p>
      </section>
    </main>
  )
}
