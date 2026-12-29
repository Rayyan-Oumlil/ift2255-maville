"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"
import { WORK_TYPES } from "@/lib/works"

const nameOf = ({ type, valeur }: api.Suivi) => (type === "TYPE" && WORK_TYPES.find((t) => t.value === valeur)?.label) || valeur

export function FollowPanel({ email }: { email: string }) {
  const [choice, setChoice] = useState("")
  const query = useQuery({ queryKey: ["suivis", email], queryFn: () => api.getSuivis(email) })
  const neighbourhoods = useQuery({ queryKey: ["quartiers"], queryFn: api.getQuartiers, staleTime: Infinity }).data ?? []
  const follow = useApiMutation((suivi: api.Suivi) => api.suivre(email, suivi), (suivi) => {
    setChoice("")
    toast.success(`Vous suivez : ${nameOf(suivi)}`)
  })
  const unfollow = useApiMutation((suivi: api.Suivi) => api.nePlusSuivre(email, suivi))
  const followed = query.data?.abonnements ?? []
  const isFollowed = (type: api.SujetSuivi, valeur: string) => followed.some((s) => s.type === type && s.valeur === valeur)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const [type, valeur] = choice.split(":")
    follow.mutate({ type: type as api.SujetSuivi, valeur })
  }

  return (
    <section aria-labelledby="suivis" className="space-y-3 rounded border p-4">
      <div>
        <h2 id="suivis" className="text-sm font-bold">Être prévenu des nouveaux travaux</h2>
        <p className="mt-1 text-xs text-muted-foreground">Suivez un quartier ou un type de travaux : une notification arrive quand un chantier y est prévu, puis quand il commence.</p>
      </div>
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <NativeSelect aria-label="Quartier ou type de travaux à suivre" required className="min-w-0 flex-1" value={choice} onChange={(e) => setChoice(e.target.value)}>
          <option value="" disabled>Choisissez</option>
          <optgroup label="Quartiers">
            {neighbourhoods.map((name) => <option key={name} value={`QUARTIER:${name}`} disabled={isFollowed("QUARTIER", name)}>{name}</option>)}
          </optgroup>
          <optgroup label="Types de travaux">
            {WORK_TYPES.map((t) => <option key={t.value} value={`TYPE:${t.value}`} disabled={isFollowed("TYPE", t.value)}>{t.label}</option>)}
          </optgroup>
        </NativeSelect>
        <Button type="submit" className="h-11" disabled={follow.isPending}>Suivre</Button>
      </form>
      {followed.length > 0 && (
        <ul aria-label="Vos suivis" className="flex flex-wrap gap-2">
          {followed.map((suivi) => (
            <li key={`${suivi.type}:${suivi.valeur}`} className="flex items-center rounded border border-primary bg-primary/10 pl-3 text-sm">
              {nameOf(suivi)}
              <Button size="sm" variant="ghost" aria-label={`Ne plus suivre ${nameOf(suivi)}`} disabled={unfollow.isPending} onClick={() => unfollow.mutate(suivi)}>×</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
