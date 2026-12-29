"use client"

import { useEffect, useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import { PAGE_SIZE, QueryState, ShowMore } from "@/components/query-state"
import AtomIcon from "@/components/icons/atom"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import * as api from "@/lib/api"
import { formatPeriod } from "@/lib/format"

const SEARCH_DELAY_MS = 300

export default function TravauxPage() {
  const [text, setText] = useState("")
  const [search, setSearch] = useState("")
  const [size, setSize] = useState(PAGE_SIZE)
  const query = useQuery({
    queryKey: ["travaux", search, size],
    queryFn: () => api.getTravaux(search, size),
    placeholderData: keepPreviousData,
  })
  const works = query.data?.data ?? []
  const total = query.data?.totalItems ?? 0

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(text.trim())
      setSize(PAGE_SIZE)
    }, SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <ProtectedRoute role="RESIDENT">
      <DashboardPageLayout
        header={{ title: "Travaux dans la ville", description: "Projets MaVille et permis de la Ville (données ouvertes)", icon: AtomIcon }}
      >
        <div className="space-y-2">
          <Label htmlFor="recherche">Chercher une rue, un quartier ou une entreprise</Label>
          <Input id="recherche" type="search" placeholder="Ex. : Villeray" className="h-11" value={text} onChange={(e) => setText(e.target.value)} />
          {query.data && (
            <p role="status" className="text-xs text-muted-foreground">
              {total} {total > 1 ? "chantiers" : "chantier"}
            </p>
          )}
        </div>
        {query.data?.avertissement && (
          <p role="alert" className="rounded border border-warning p-3 text-sm">{query.data.avertissement}</p>
        )}
        <QueryState query={query} isEmpty={works.length === 0} empty="Aucun chantier ne correspond à cette recherche." />
        <div className="space-y-2">
          {works.map((work) => (
            <article key={work.id} className="rounded border bg-card p-4 transition-colors hover:border-pop">
              <h2 className="font-medium break-words">
                {[work.lieu, work.source === "Montreal" && work.quartier].filter(Boolean).join(", ") || "Lieu non précisé"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground break-words">{work.titre}</p>
              <p className="mt-1 text-xs text-muted-foreground break-words">
                {[work.organisation, formatPeriod(work.date_debut, work.date_fin)].filter(Boolean).join(" · ")}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="outline">{work.source === "Montreal" ? "Ville de Montréal" : "MaVille"}</Badge>
                <Badge variant="secondary">{work.statut}</Badge>
              </div>
            </article>
          ))}
        </div>
        <ShowMore shown={works.length} total={total} loading={query.isPlaceholderData} onClick={() => setSize((n) => n + PAGE_SIZE)} />
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
