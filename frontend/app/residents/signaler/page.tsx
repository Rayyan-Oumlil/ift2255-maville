"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { useAuth } from "@/contexts/AuthContext"
import DashboardPageLayout from "@/components/dashboard/layout"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"
import PlusIcon from "@/components/icons/plus"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"

const TYPES = [
  { value: "TRAVAUX_ROUTIERS", label: "Chaussée, nid-de-poule" },
  { value: "TRAVAUX_SIGNALISATION_ECLAIRAGE", label: "Signalisation ou éclairage" },
  { value: "TRAVAUX_SOUTERRAINS", label: "Eau ou égout" },
  { value: "TRAVAUX_GAZ_ELECTRICITE", label: "Gaz ou électricité" },
  { value: "ENTRETIEN_PAYSAGER", label: "Arbres et espaces verts" },
  { value: "TRAVAUX_TRANSPORTS_COMMUN", label: "Arrêt ou voie de transport en commun" },
  { value: "ENTRETIEN_RESEAUX_TELECOM", label: "Câbles de télécommunication" },
  { value: "CONSTRUCTION_RENOVATION", label: "Trottoir ou construction" },
  { value: "TRAVAUX_RESIDENTIEL", label: "Travaux résidentiels" },
  { value: "ENTRETIEN_URBAIN", label: "Propreté, graffiti ou autre" },
]
const MIN_PLACE = 3
const MIN_DESCRIPTION = 10

export default function SignalerProblemePage() {
  const [type, setType] = useState("")
  const [lieu, setLieu] = useState("")
  const [description, setDescription] = useState("")
  const [checked, setChecked] = useState(false)
  const { user } = useAuth()
  const router = useRouter()
  const mutation = useApiMutation(api.signalerProbleme, () => {
    toast.success("Problème signalé")
    router.push("/residents/signalements")
  })

  const errors = {
    type: type ? "" : "Choisissez un type de problème.",
    lieu: lieu.trim().length >= MIN_PLACE ? "" : "Indiquez l'adresse ou l'intersection.",
    description: description.trim().length >= MIN_DESCRIPTION ? "" : `Décrivez le problème en ${MIN_DESCRIPTION} caractères ou plus.`,
  }
  const shown = checked ? errors : { type: "", lieu: "", description: "" }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setChecked(true)
    const firstWrong = (Object.keys(errors) as (keyof typeof errors)[]).find((field) => errors[field])
    if (firstWrong) {
      document.getElementById(firstWrong)?.focus()
      return
    }
    mutation.mutate({ residentId: user!.email!, type, lieu: lieu.trim(), description: description.trim() })
  }

  const busy = mutation.isPending || mutation.isSuccess

  return (
    <ProtectedRoute role="RESIDENT">
      <DashboardPageLayout
        header={{ title: "Signaler un problème", description: "Signalez un problème routier ou urbain", icon: PlusIcon }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Formulaire de signalement</CardTitle>
            <CardDescription>Une entreprise pourra proposer de le réparer, puis la Ville décidera.</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <Field id="type" label="Type de problème" error={shown.type}>
                <NativeSelect id="type" className="w-full" value={type} disabled={busy} onChange={(e) => setType(e.target.value)} aria-invalid={!!shown.type} aria-describedby="type-aide">
                  <option value="" disabled>Choisissez</option>
                  {TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </NativeSelect>
              </Field>
              <Field id="lieu" label="Lieu du problème" error={shown.lieu} hint="L'adresse ou l'intersection, avec le quartier.">
                <Input id="lieu" className="h-11" placeholder="Ex. : 123 rue Saint-Denis, Plateau-Mont-Royal" maxLength={200} value={lieu} disabled={busy} onChange={(e) => setLieu(e.target.value)} aria-invalid={!!shown.lieu} aria-describedby="lieu-aide" />
              </Field>
              <Field id="description" label="Description du problème" error={shown.description} hint="Ce qui ne va pas, sa taille, le danger s'il y en a un.">
                <Textarea id="description" rows={5} placeholder="Ex. : trou d'un mètre au milieu de la voie" maxLength={2000} value={description} disabled={busy} onChange={(e) => setDescription(e.target.value)} aria-invalid={!!shown.description} aria-describedby="description-aide" />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy} className="flex-1">
                  {busy ? "Envoi en cours..." : "Signaler le problème"}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.push("/residents/signalements")} disabled={busy}>
                  Annuler
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      <p id={`${id}-aide`} className={`text-xs ${error ? "text-red-400" : "text-muted-foreground"}`}>{error || hint}</p>
    </div>
  )
}
