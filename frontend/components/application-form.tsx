"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"
import { dayFromNow } from "@/lib/format"

const MIN_PLAN = 10

export default function ApplicationForm({ problemId, neq, onDone }: { problemId: number; neq: string; onDone: () => void }) {
  const [description, setDescription] = useState("")
  const [start, setStart] = useState(() => dayFromNow(7))
  const [end, setEnd] = useState(() => dayFromNow(10))
  const [cost, setCost] = useState("")
  const mutation = useApiMutation(api.postuler, () => {
    toast.success("Candidature envoyée")
    onDone()
  })

  const changeStart = (day: string) => {
    setStart(day)
    if (day > end) setEnd(day)
  }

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
        <Textarea
          id={`desc-${problemId}`}
          autoFocus
          required
          maxLength={2000}
          rows={3}
          placeholder="Ce que vous ferez et comment"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
            const short = e.target.value.trim().length < MIN_PLAN
            e.target.setCustomValidity(short ? `Décrivez votre plan en ${MIN_PLAN} caractères ou plus.` : "")
          }}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor={`start-${problemId}`}>Début</Label>
          <Input id={`start-${problemId}`} type="date" required min={dayFromNow(1)} value={start} onChange={(e) => changeStart(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`end-${problemId}`}>Fin</Label>
          <Input id={`end-${problemId}`} type="date" required min={start} value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`cost-${problemId}`}>Coût estimé ($)</Label>
          <Input id={`cost-${problemId}`} type="number" inputMode="decimal" required min={0} max={100_000_000} step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Envoi..." : "Envoyer ma candidature"}</Button>
        <Button type="button" variant="outline" onClick={onDone} disabled={mutation.isPending}>Annuler</Button>
      </div>
    </form>
  )
}
