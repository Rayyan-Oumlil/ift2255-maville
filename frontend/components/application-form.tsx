"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useApiMutation } from "@/hooks/use-api-query"
import * as api from "@/lib/api"

const isoDaysFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)

export default function ApplicationForm({ problemId, neq, onDone }: { problemId: number; neq: string; onDone: () => void }) {
  const [description, setDescription] = useState("")
  const [start, setStart] = useState(isoDaysFromNow(7))
  const [end, setEnd] = useState(isoDaysFromNow(10))
  const [cost, setCost] = useState("")

  const mutation = useApiMutation(api.soumettreCandidature, {
    onSuccess: () => {
      toast.success("Candidature envoyée")
      onDone()
    },
  })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    mutation.mutate({
      prestataireId: neq,
      description: description.trim(),
      dateDebut: start,
      dateFin: end,
      cout: Number(cost),
      problemesVises: [problemId],
    })
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-3 border-t pt-3">
      <div className="space-y-1">
        <Label htmlFor={`desc-${problemId}`}>Votre plan</Label>
        <Textarea id={`desc-${problemId}`} required minLength={10} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor={`start-${problemId}`}>Début</Label>
          <Input id={`start-${problemId}`} type="date" required min={isoDaysFromNow(1)} value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`end-${problemId}`}>Fin</Label>
          <Input id={`end-${problemId}`} type="date" required min={start} value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`cost-${problemId}`}>Coût estimé ($)</Label>
          <Input id={`cost-${problemId}`} type="number" required min={0} value={cost} onChange={(e) => setCost(e.target.value)} />
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Envoi..." : "Envoyer ma candidature"}</Button>
        <Button type="button" variant="outline" onClick={onDone}>Annuler</Button>
      </div>
    </form>
  )
}
