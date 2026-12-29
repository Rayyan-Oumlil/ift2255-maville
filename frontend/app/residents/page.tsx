"use client"

import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import AtomIcon from "@/components/icons/atom"
import { Badge } from "@/components/ui/badge"
import { useApiQuery } from "@/hooks/use-api-query"
import * as api from "@/lib/api"
import { formatDate } from "@/lib/roles"

function describe(work: api.Travail) {
  if (work.source !== "Montreal") {
    return { title: work.description || work.titre, place: work.lieu }
  }
  return {
    title: work.organisation || work.categorie_soumissionnaire || "Travaux autorisés",
    place: work.arrondissement || "Arrondissement non précisé",
  }
}

export default function TravauxPage() {
  const { data, isLoading, error } = useApiQuery(["travaux", "ville"], () =>
    api.getResidentsTravaux({ page: 0, size: 60 }),
  )
  const works = data?.data ?? []

  return (
    <ProtectedRoute role="RESIDENT">
      <DashboardPageLayout
        header={{ title: "Travaux dans la ville", description: "Projets MaVille et permis de la Ville (données ouvertes)", icon: AtomIcon }}
      >
        <div className="space-y-2">
          {isLoading && <p className="text-sm text-muted-foreground">Chargement...</p>}
          {error && <p className="text-sm text-destructive">{error.message}</p>}
          {!isLoading && !error && works.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucun travail pour le moment.</p>
          )}
          {works.map((work) => {
            const { title, place } = describe(work)
            return (
              <article key={work.id} className="rounded border bg-card p-4 transition-colors hover:border-pop">
                <h2 className="font-medium break-words">{title}</h2>
                <p className="mt-1 text-sm text-muted-foreground break-words">{place}</p>
                {work.date_debut && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Du {formatDate(work.date_debut)}
                    {work.date_fin ? ` au ${formatDate(work.date_fin)}` : ""}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant="outline">{work.source === "Montreal" ? "Ville de Montréal" : "MaVille"}</Badge>
                  {work.statut && <Badge variant="secondary">{work.statut}</Badge>}
                </div>
              </article>
            )
          })}
        </div>
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
