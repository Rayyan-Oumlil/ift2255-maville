"use client"

import { useRef } from "react"
import { ConfirmButton } from "@/components/confirm-button"
import { Button } from "@/components/ui/button"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"
import { shrinkPhoto } from "@/lib/photo"

export const MAX_PHOTOS = 3

/** Les photos d'un signalement. `email` est donné quand la personne peut en ajouter et en retirer. */
export function ReportPhotos({ report, email }: { report: api.Fiche; email?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const add = useApiMutation(async (file: File) => api.ajouterPhoto(email!, report.id, await shrinkPhoto(file)))
  const remove = useApiMutation((photo: number) => api.supprimerPhoto(email!, report.id, photo))
  if (report.photos.length === 0 && !email) return null

  return (
    <section aria-labelledby="photos" className="space-y-3">
      <h2 id="photos" className="text-sm font-bold">Photos</h2>
      {report.photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {report.photos.map((photo, index) => (
            <li key={photo} className="space-y-2">
              <a href={api.photoUrl(photo)} target="_blank" rel="noreferrer" className="block">
                <img src={api.photoUrl(photo)} alt={`Photo ${index + 1} du problème, ${report.lieu}`} loading="lazy" className="aspect-square w-full rounded border object-cover" />
              </a>
              {email && <ConfirmButton size="sm" variant="ghost" disabled={remove.isPending} onConfirm={() => remove.mutate(photo)}>Retirer</ConfirmButton>}
            </li>
          ))}
        </ul>
      )}
      {email && report.photos.length < MAX_PHOTOS && (
        <>
          <input ref={input} type="file" accept="image/*" aria-label="Ajouter une photo" className="sr-only" tabIndex={-1} onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ""
            if (file) add.mutate(file)
          }} />
          <Button variant="outline" disabled={add.isPending} onClick={() => input.current?.click()}>{add.isPending ? "Envoi..." : "Ajouter une photo"}</Button>
        </>
      )}
      <p className="text-xs text-muted-foreground">Visibles par tous les visiteurs, effacées après 7 jours.</p>
    </section>
  )
}
