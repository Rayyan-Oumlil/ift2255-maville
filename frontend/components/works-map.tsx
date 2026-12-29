"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { QueryState } from "@/components/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import * as api from "@/lib/api"
import { formatPeriod } from "@/lib/format"

const CityMap = dynamic(() => import("@/components/city-map"), { ssr: false, loading: () => <Skeleton className="h-[60vh] w-full rounded" /> })

const LEGEND: Record<api.PointCarte["genre"], { label: string; dot: string }> = {
  PERMIS: { label: "Permis de la Ville", dot: "bg-chart-blue" },
  PROJET: { label: "Travaux MaVille", dot: "bg-chart-green" },
  SIGNALEMENT: { label: "Signalement en attente", dot: "bg-chart-orange" },
}

export function WorksMap({ search }: { search: string }) {
  const [selected, setSelected] = useState<api.PointCarte | null>(null)
  const query = useQuery({ queryKey: ["carte", search], queryFn: () => api.getPoints(search), placeholderData: keepPreviousData })
  const points = query.data?.points ?? []
  const shown = points.find((point) => point.id === selected?.id)

  return (
    <div className="space-y-3">
      {query.data?.avertissement && <p role="alert" className="rounded border border-warning p-3 text-sm">{query.data.avertissement}</p>}
      <QueryState query={query} isEmpty={points.length === 0} empty="Aucun point ne correspond à cette recherche." />
      {query.data && (
        <>
          <p role="status" className="text-xs text-muted-foreground">
            {points.length} {points.length > 1 ? "points" : "point"} sur la carte. Touchez-en un pour le voir en détail.
          </p>
          <div className="relative isolate">
            <CityMap label="Carte des travaux" points={query.data.points} onSelect={setSelected} className="h-[60vh]" />
            <div aria-live="polite" className="pointer-events-none absolute inset-x-2 bottom-7 z-[1] mx-auto max-w-lg">
              {shown && (
                <article className="rounded pointer-events-auto relative border border-pop bg-card p-4 pr-12">
                  <Button size="icon" variant="ghost" className="absolute right-1 top-1" aria-label="Fermer" onClick={() => setSelected(null)}>×</Button>
                  <h2 className="font-medium break-words">{shown.lieu || "Lieu non précisé"}</h2>
                  <p className="mt-1 text-sm text-muted-foreground break-words">{shown.titre}</p>
                  <p className="mt-1 text-xs text-muted-foreground break-words">
                    {[shown.organisation, formatPeriod(shown.date_debut ?? null, shown.date_fin ?? null)].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{LEGEND[shown.genre].label}</Badge>
                    <Badge variant="secondary" className="whitespace-normal">{shown.statut}</Badge>
                    {shown.problemeId && <Link href={`/signalements/${shown.problemeId}`} className="ml-auto text-sm underline underline-offset-4">Voir la fiche</Link>}
                  </div>
                </article>
              )}
            </div>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {Object.values(LEGEND).map(({ label, dot }) => (
              <li key={label} className="flex items-center gap-2"><span className={`size-3 rounded-full ${dot}`} />{label}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
