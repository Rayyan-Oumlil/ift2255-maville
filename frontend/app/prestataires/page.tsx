"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import ApplicationForm from "@/components/application-form"
import ProcessorIcon from "@/components/icons/proccesor"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"
import { useApiQuery } from "@/hooks/use-api-query"
import * as api from "@/lib/api"
import { formatDate } from "@/lib/roles"

export default function PrestatairesPage() {
  const { user } = useAuth()
  const [openId, setOpenId] = useState<number | null>(null)
  const { data, isLoading, error } = useApiQuery(["problemes", "prestataires"], () =>
    api.getPrestatairesProblemes({ page: 0, size: 50 }),
  )
  const problems = data?.data ?? []

  return (
    <ProtectedRoute role="PRESTATAIRE">
      <DashboardPageLayout
        header={{ title: "Problèmes à réparer", description: "Choisissez un problème et proposez vos travaux", icon: ProcessorIcon }}
      >
        <div className="space-y-2">
          {isLoading && <p className="text-sm text-muted-foreground">Chargement...</p>}
          {error && <p className="text-sm text-destructive">{error.message}</p>}
          {!isLoading && !error && problems.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucun problème ouvert.</p>
          )}
          {problems.map((problem) => (
            <article key={problem.id} className="rounded border bg-card p-4 transition-colors hover:border-pop">
              <h2 className="font-medium break-words">{problem.lieu}</h2>
              <p className="mt-1 text-sm text-muted-foreground break-words">{problem.description}</p>
              <p className="mt-1 text-xs text-muted-foreground">Signalé le {formatDate(problem.date)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="outline">{problem.type}</Badge>
                <Badge variant={problem.priorite === "Élevée" ? "destructive" : "secondary"}>Priorité {problem.priorite.toLowerCase()}</Badge>
                {openId !== problem.id && (
                  <Button size="sm" className="ml-auto" onClick={() => setOpenId(problem.id)}>Postuler</Button>
                )}
              </div>
              {openId === problem.id && user?.neq && (
                <ApplicationForm problemId={problem.id} neq={user.neq} onDone={() => setOpenId(null)} />
              )}
            </article>
          ))}
        </div>
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
