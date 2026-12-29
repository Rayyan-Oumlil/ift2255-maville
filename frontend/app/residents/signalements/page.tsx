"use client"

import Link from "next/link"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import ReportProgress from "@/components/report-progress"
import AtomIcon from "@/components/icons/atom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"
import { useApiQuery } from "@/hooks/use-api-query"
import * as api from "@/lib/api"
import { formatDate } from "@/lib/roles"

export default function MesSignalementsPage() {
  const { user } = useAuth()
  const email = user?.email
  const { data, isLoading, error } = useApiQuery(
    ["signalements", email ?? ""],
    () => api.getResidentProblemes(email!),
    { enabled: !!email },
  )
  const reports = data?.data ?? []

  return (
    <ProtectedRoute role="RESIDENT">
      <DashboardPageLayout
        header={{ title: "Mes signalements", description: "Suivez chaque problème jusqu'à la réparation", icon: AtomIcon }}
      >
        <div className="space-y-3">
          <Button asChild>
            <Link href="/residents/signaler">Signaler un problème</Link>
          </Button>
          {isLoading && <p className="text-sm text-muted-foreground">Chargement...</p>}
          {error && <p className="text-sm text-destructive">{error.message}</p>}
          {!isLoading && !error && reports.length === 0 && (
            <p className="text-sm text-muted-foreground">Vous n'avez encore rien signalé.</p>
          )}
          {reports.map((report) => (
            <article key={report.id} className="rounded border bg-card p-4 transition-colors hover:border-pop">
              <h2 className="font-medium break-words">{report.lieu}</h2>
              <p className="mt-1 text-sm text-muted-foreground break-words">{report.description}</p>
              <p className="mt-1 text-xs text-muted-foreground">Signalé le {formatDate(report.date)}</p>
              <ReportProgress stage={report.etape} />
            </article>
          ))}
        </div>
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
