"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { ConfirmButton } from "@/components/confirm-button"
import DashboardPageLayout from "@/components/dashboard/layout"
import { QueryState } from "@/components/query-state"
import { Stars } from "@/components/stars"
import ProcessorIcon from "@/components/icons/proccesor"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"
import { formatCost, formatDate, formatPeriod } from "@/lib/format"

const NEXT_STEPS: Record<string, { to: api.EtatProjet; label: string }[]> = {
  "Approuvé": [{ to: "EN_COURS", label: "Démarrer" }],
  "En cours": [{ to: "TERMINE", label: "Terminer" }, { to: "SUSPENDU", label: "Suspendre" }],
  "Suspendu": [{ to: "EN_COURS", label: "Reprendre" }],
}

export default function PrestatairesProjetsPage() {
  const neq = useAuth().user?.neq
  const query = useQuery({ queryKey: ["projets", neq], queryFn: () => api.getProjets(neq!), enabled: !!neq })
  const advance = useApiMutation(
    ({ id, to }: { id: number; to: api.EtatProjet }) => api.avancerProjet(id, to),
    () => toast.success("Projet mis à jour. Le résident est prévenu."),
  )
  const projects = query.data?.projets ?? []

  return (
    <ProtectedRoute role="PRESTATAIRE">
      <DashboardPageLayout header={{ title: "Mes projets", description: "Faites avancer vos travaux, le résident suit chaque étape", icon: ProcessorIcon }}>
        <QueryState query={query} isEmpty={projects.length === 0} empty="Aucun projet. Il en naît un quand la Ville accepte votre candidature." />
        <div className="space-y-2">
          {projects.map((project) => (
            <article key={project.id} className="flex flex-col gap-3 rounded border bg-card p-4 transition-colors hover:border-pop sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <h2 className="font-medium break-words"><Link href={`/signalements/${project.problemeId}`} className="hover:underline">{project.localisation}</Link></h2>
                <p className="mt-1 text-sm text-muted-foreground break-words">{project.description}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {project.dateFinReelle ? `Terminé le ${formatDate(project.dateFinReelle)}` : formatPeriod(project.dateDebut, project.dateFin)}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant={project.statut === "En cours" ? "default" : project.statut === "Terminé" ? "outline-success" : "secondary"}>{project.statut}</Badge>
                  {project.cout !== null && <Badge variant="outline">{formatCost(project.cout)}</Badge>}
                  {project.note !== null && <Stars note={project.note} />}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {NEXT_STEPS[project.statut]?.map(({ to, label }) =>
                  to === "TERMINE" ? (
                    <ConfirmButton key={to} size="sm" disabled={advance.isPending} onConfirm={() => advance.mutate({ id: project.id, to })}>{label}</ConfirmButton>
                  ) : (
                    <Button key={to} size="sm" variant={to === "SUSPENDU" ? "outline" : "default"} disabled={advance.isPending} onClick={() => advance.mutate({ id: project.id, to })}>{label}</Button>
                  ),
                )}
              </div>
            </article>
          ))}
        </div>
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
