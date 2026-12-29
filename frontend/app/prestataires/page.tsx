"use client"

import { useState } from "react"
import Link from "next/link"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import ApplicationForm from "@/components/application-form"
import { ReportFilters, useReportFilters } from "@/components/report-filters"
import { PAGE_SIZE, QueryState, ShowMore } from "@/components/query-state"
import ProcessorIcon from "@/components/icons/proccesor"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"
import * as api from "@/lib/api"
import { formatDate } from "@/lib/format"

export default function PrestatairesPage() {
  const neq = useAuth().user?.neq
  const [openId, setOpenId] = useState<number | null>(null)
  const [size, setSize] = useState(PAGE_SIZE)
  const { filters, setFilters, applied } = useReportFilters()
  const query = useQuery({
    queryKey: ["problemes-ouverts", neq, applied, size],
    queryFn: () => api.getProblemesOuverts(neq!, applied, size),
    enabled: !!neq,
    placeholderData: keepPreviousData,
  })
  const problems = query.data?.data ?? []

  return (
    <ProtectedRoute role="PRESTATAIRE">
      <DashboardPageLayout
        header={{ title: "Problèmes à réparer", description: "Choisissez un problème et proposez vos travaux", icon: ProcessorIcon }}
      >
        <ReportFilters filters={filters} total={query.data?.totalItems} onChange={(next) => { setFilters(next); setSize(PAGE_SIZE) }} />
        <QueryState query={query} isEmpty={problems.length === 0} empty="Aucun problème à réparer ici." />
        <div className="space-y-2">
          {problems.map((problem) => (
            <article key={problem.id} className="rounded border bg-card p-4 transition-colors hover:border-pop">
              <h2 className="font-medium break-words"><Link href={`/signalements/${problem.id}`} className="hover:underline">{problem.lieu}</Link></h2>
              <p className="mt-1 text-sm text-muted-foreground break-words">{problem.description}</p>
              <p className="mt-1 text-xs text-muted-foreground">Signalé le {formatDate(problem.date)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="whitespace-normal">{problem.type}</Badge>
                <Badge variant={problem.priorite === "Élevée" ? "destructive" : "secondary"}>Priorité {problem.priorite.toLowerCase()}</Badge>
                {problem.dejaPostule ? (
                  <Badge variant="outline-success" className="ml-auto">Candidature envoyée</Badge>
                ) : (
                  openId !== problem.id && (
                    <Button size="sm" className="ml-auto" onClick={() => setOpenId(problem.id)}>Postuler</Button>
                  )
                )}
              </div>
              {openId === problem.id && !problem.dejaPostule && neq && (
                <ApplicationForm problemId={problem.id} neq={neq} onDone={() => setOpenId(null)} />
              )}
            </article>
          ))}
        </div>
        <ShowMore shown={problems.length} total={query.data?.totalItems ?? 0} loading={query.isPlaceholderData} onClick={() => setSize((n) => n + PAGE_SIZE)} />
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
