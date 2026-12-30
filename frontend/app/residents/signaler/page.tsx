"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { useAuth } from "@/contexts/AuthContext"
import DashboardPageLayout from "@/components/dashboard/layout"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"
import { shrinkPhoto } from "@/lib/photo"
import { WORK_TYPES } from "@/lib/works"
import { PlacePicker } from "@/components/place-picker"
import { MAX_PHOTOS } from "@/components/report-photos"
import PlusIcon from "@/components/icons/plus"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"

const MIN_PLACE = 3
const MIN_DESCRIPTION = 10

/** « 123 rue Jarry, Villeray » suivi du quartier choisi ne doit pas le répéter. */
const placeIn = (lieu: string, quartier: string) => {
  const address = lieu.trim()
  const comma = address.lastIndexOf(",")
  const typed = address.slice(comma + 1).trim().toLocaleLowerCase("fr-CA")
  return `${comma >= 0 && typed === quartier.toLocaleLowerCase("fr-CA") ? address.slice(0, comma).trim() : address}, ${quartier}`
}

export default function SignalerProblemePage() {
  const [type, setType] = useState("")
  const [lieu, setLieu] = useState("")
  const [quartier, setQuartier] = useState("")
  const [position, setPosition] = useState<api.Position | null>(null)
  const [photos, setPhotos] = useState<File[]>([])
  const [description, setDescription] = useState("")
  const [checked, setChecked] = useState(false)
  const { user } = useAuth()
  const router = useRouter()
  const neighbourhoods = useQuery({ queryKey: ["quartiers"], queryFn: api.getQuartiers, staleTime: Infinity })
  const mutation = useApiMutation(async (data: Parameters<typeof api.signalerProbleme>[0]) => {
    const { problemeId } = await api.signalerProbleme(data)
    toast.success("Problème signalé")
    router.push(`/signalements/${problemeId}`)
    // Le signalement est déjà enregistré : une photo refusée se dit, et s'ajoute de nouveau depuis la fiche.
    for (const photo of photos) await api.ajouterPhoto(data.residentId, problemeId, await shrinkPhoto(photo))
  })

  const errors = {
    type: type ? "" : "Choisissez un type de problème.",
    lieu: lieu.trim().length >= MIN_PLACE ? "" : "Indiquez l'adresse ou l'intersection.",
    quartier: quartier ? "" : "Choisissez un quartier.",
    description: description.trim().length >= MIN_DESCRIPTION ? "" : `Décrivez le problème en ${MIN_DESCRIPTION} caractères ou plus.`,
  }
  const shown = checked ? errors : { type: "", lieu: "", quartier: "", description: "" }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setChecked(true)
    const firstWrong = (Object.keys(errors) as (keyof typeof errors)[]).find((field) => errors[field])
    if (firstWrong) {
      document.getElementById(firstWrong)?.focus()
      return
    }
    mutation.mutate({ residentId: user!.email!, type, lieu: placeIn(lieu, quartier), description: description.trim(), ...position })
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
                  {WORK_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </NativeSelect>
              </Field>
              <Field id="lieu" label="Lieu du problème" error={shown.lieu} hint="L'adresse ou l'intersection.">
                <Input id="lieu" className="h-11" placeholder="Ex. : 123 rue Saint-Denis" maxLength={170} value={lieu} disabled={busy} onChange={(e) => setLieu(e.target.value)} aria-invalid={!!shown.lieu} aria-describedby="lieu-aide" />
              </Field>
              <Field id="quartier" label="Quartier" error={shown.quartier || (neighbourhoods.error?.message ?? "")}>
                <NativeSelect id="quartier" className="w-full" value={quartier} disabled={busy} onChange={(e) => setQuartier(e.target.value)} aria-invalid={!!shown.quartier} aria-describedby="quartier-aide">
                  <option value="" disabled>Choisissez</option>
                  {neighbourhoods.data?.map((name) => <option key={name}>{name}</option>)}
                </NativeSelect>
              </Field>
              <PlacePicker value={position} onChange={setPosition} />
              <Field id="description" label="Description du problème" error={shown.description} hint="Ce qui ne va pas, sa taille, le danger s'il y en a un.">
                <Textarea id="description" rows={5} placeholder="Ex. : trou d'un mètre au milieu de la voie" maxLength={2000} value={description} disabled={busy} onChange={(e) => setDescription(e.target.value)} aria-invalid={!!shown.description} aria-describedby="description-aide" />
              </Field>
              <Field id="photos" label={`Photos (facultatif, ${MAX_PHOTOS} au plus)`} error="" hint="Visibles par tous les visiteurs, effacées après 7 jours.">
                <Input id="photos" type="file" accept="image/*" multiple className="h-11 file:mr-3 file:text-foreground" disabled={busy} aria-describedby="photos-aide" onChange={(e) => {
                  const chosen = [...(e.target.files ?? [])]
                  if (chosen.length > MAX_PHOTOS) {
                    e.target.value = ""
                    toast.error(`Choisissez au plus ${MAX_PHOTOS} photos.`)
                  }
                  setPhotos(chosen.length > MAX_PHOTOS ? [] : chosen)
                }} />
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
