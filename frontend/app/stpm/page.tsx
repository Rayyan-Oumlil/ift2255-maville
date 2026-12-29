"use client"

import { useState } from "react"
import Link from "next/link"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import { ReportFilters, useReportFilters } from "@/components/report-filters"
import { PAGE_SIZE, QueryState, ShowMore } from "@/components/query-state"
import { stageLabel } from "@/components/report-progress"
import CuteRobotIcon from "@/components/icons/cute-robot"
import { Badge } from "@/components/ui/badge"
import { NativeSelect } from "@/components/ui/native-select"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"
import { formatDate } from "@/lib/format"
import { PRIORITIES } from "@/lib/works"

export default function StpmPage() {
  const [size, setSize] = useState(PAGE_SIZE)
  const { filters, setFilters, applied } = useReportFilters()
  const query = useQuery({
    queryKey: ["problemes-ville", applied, size],
    queryFn: () => api.getProblemesVille(applied, size),
    placeholderData: keepPreviousData,
  })
  const change = useApiMutation(
    ({ id, priority }: { id: number; priority: api.Priorite }) => api.changerPriorite(id, priority),
    () => toast.success("Priorité modifiée"),
  )
  const problems = query.data?.data ?? []

  return (
    <ProtectedRoute role="STPM">
      <DashboardPageLayout header={{ title: "Problèmes", description: "Fixez la priorité de chaque signalement", icon: CuteRobotIcon }}>
        <ReportFilters withStage filters={filters} total={query.data?.totalItems} onChange={(next) => { setFilters(next); setSize(PAGE_SIZE) }} />
        <QueryState query={query} isEmpty={problems.length === 0} empty="Aucun problème ici." />
        <div className="space-y-2">
          {problems.map((problem) => (
            <article key={problem.id} className="rounded border bg-card p-4 transition-colors hover:border-pop">
              <h2 className="font-medium break-words"><Link href={`/signalements/${problem.id}`} className="hover:underline">{problem.lieu}</Link></h2>
              <p className="mt-1 text-sm text-muted-foreground break-words">{problem.description}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Signalé par {problem.declarant} le {formatDate(problem.date)}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="whitespace-normal">{problem.type}</Badge>
                <Badge variant="secondary">{stageLabel(problem.etape)}</Badge>
                <label className="ml-auto flex items-center gap-2 text-sm">
                  Priorité
                  <NativeSelect
                    aria-label={`Priorité : ${problem.lieu}`}
                    disabled={change.isPending}
                    value={
                      change.isPending && change.variables.id === problem.id
                        ? change.variables.priority
                        : PRIORITIES.find((p) => p.label === problem.priorite)?.value
                    }
                    onChange={(e) => change.mutate({ id: problem.id, priority: e.target.value as api.Priorite })}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </NativeSelect>
                </label>
              </div>
            </article>
          ))}
        </div>
        <ShowMore shown={problems.length} total={query.data?.totalItems ?? 0} loading={query.isPlaceholderData} onClick={() => setSize((n) => n + PAGE_SIZE)} />
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
