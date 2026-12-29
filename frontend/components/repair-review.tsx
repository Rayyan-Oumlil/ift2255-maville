"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"

const MIN_REASON = 10
const NOTES = [1, 2, 3, 4, 5]

/** Le résident dit si la réparation tient : il la note, ou il rouvre le signalement. */
export function RepairReview({ email, id }: { email: string; id: number }) {
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null)
  const [note, setNote] = useState(0)
  const [text, setText] = useState("")
  const confirm = useApiMutation(() => api.donnerAvis(email, id, note, text.trim()), () => toast.success("Merci pour votre avis"))
  const reopen = useApiMutation(() => api.rouvrir(email, id, text.trim()), () => toast.success("Signalement rouvert. L'entreprise et la Ville sont prévenues."))
  const busy = confirm.isPending || reopen.isPending

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (answer === "yes") confirm.mutate(undefined)
    else reopen.mutate(undefined)
  }

  return (
    <section aria-labelledby="verdict" className="space-y-3 rounded border border-pop p-4">
      <h2 id="verdict" className="font-bold">Le problème est-il réglé ?</h2>
      <div className="flex flex-wrap gap-2">
        <Button variant={answer === "yes" ? "default" : "outline"} aria-pressed={answer === "yes"} disabled={busy} onClick={() => setAnswer("yes")}>Oui, c&apos;est réparé</Button>
        <Button variant={answer === "no" ? "destructive" : "outline"} aria-pressed={answer === "no"} disabled={busy} onClick={() => setAnswer("no")}>Non, pas encore</Button>
      </div>
      {answer && (
        <form onSubmit={submit} className="space-y-3">
          {answer === "yes" && (
            <fieldset>
              <legend className="text-sm">Votre note</legend>
              <div className="flex">
                {NOTES.map((n) => (
                  <label key={n} className="cursor-pointer p-2 text-3xl leading-none has-focus-visible:ring-2 has-focus-visible:ring-ring">
                    <input type="radio" name="note" required className="sr-only" value={n} checked={note === n} aria-label={`${n} sur 5`} onChange={() => setNote(n)} />
                    <span aria-hidden className={n <= note ? "text-warning" : "text-muted-foreground"}>{n <= note ? "★" : "☆"}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="space-y-1">
            <Label htmlFor="commentaire">{answer === "yes" ? "Un commentaire (facultatif)" : "Ce qui ne va pas"}</Label>
            <Textarea id="commentaire" rows={3} maxLength={500} required={answer === "no"} minLength={answer === "no" ? MIN_REASON : undefined} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <Button type="submit" disabled={busy || (answer === "yes" && note === 0)}>
            {busy ? "Envoi..." : answer === "yes" ? "Envoyer mon avis" : "Rouvrir le signalement"}
          </Button>
        </form>
      )}
    </section>
  )
}
