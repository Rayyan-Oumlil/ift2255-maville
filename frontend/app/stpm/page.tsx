"use client"

import { toast } from "sonner"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import CuteRobotIcon from "@/components/icons/cute-robot"
import { Badge } from "@/components/ui/badge"
import { useApiMutation, useApiQuery } from "@/hooks/use-api-query"
import * as api from "@/lib/api"
import { formatDate } from "@/lib/roles"

type Priority = "FAIBLE" | "MOYENNE" | "ELEVEE"

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "FAIBLE", label: "Faible" },
  { value: "MOYENNE", label: "Moyenne" },
  { value: "ELEVEE", label: "Élevée" },
]

export default function StpmPage() {
  const { data, isLoading, error } = useApiQuery(["problemes", "stpm"], () => api.getStpmProblemes({ page: 0, size: 50 }))
  const problems = data?.data ?? []
  const mutation = useApiMutation(
    ({ id, priority }: { id: number; priority: Priority }) => api.modifierPrioriteProbleme(id, priority),
    { onSuccess: () => toast.success("Priorité modifiée") },
  )

  return (
    <ProtectedRoute role="STPM">
      <DashboardPageLayout header={{ title: "Problèmes", description: "Fixez la priorité de chaque signalement", icon: CuteRobotIcon }}>
        <div className="space-y-2">
          {isLoading && <p className="text-sm text-muted-foreground">Chargement...</p>}
          {error && <p className="text-sm text-destructive">{error.message}</p>}
          {!isLoading && !error && problems.length === 0 && <p className="text-sm text-muted-foreground">Aucun problème.</p>}
          {problems.map((problem) => (
            <article key={problem.id} className="rounded border bg-card p-4 transition-colors hover:border-pop">
              <h2 className="font-medium break-words">{problem.lieu}</h2>
              <p className="mt-1 text-sm text-muted-foreground break-words">{problem.description}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Signalé par {problem.declarant} le {formatDate(problem.date)}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="outline">{problem.type}</Badge>
                <label className="ml-auto flex items-center gap-2 text-sm">
                  Priorité
                  <select
                    className="min-h-11 rounded border bg-background px-2"
                    disabled={mutation.isPending}
                    value={PRIORITIES.find((p) => p.label === problem.priorite)?.value ?? "MOYENNE"}
                    onChange={(e) => mutation.mutate({ id: problem.id, priority: e.target.value as Priority })}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </article>
          ))}
        </div>
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
