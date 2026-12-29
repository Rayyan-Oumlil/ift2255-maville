"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import { QueryState } from "@/components/query-state"
import ReportProgress from "@/components/report-progress"
import { Stars } from "@/components/stars"
import AtomIcon from "@/components/icons/atom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"
import * as api from "@/lib/api"
import { formatDate } from "@/lib/format"

export default function MesSignalementsPage() {
  const email = useAuth().user?.email
  const query = useQuery({ queryKey: ["signalements", email], queryFn: () => api.getSignalements(email!), enabled: !!email })
  const reports = query.data?.data ?? []

  return (
    <ProtectedRoute role="RESIDENT">
      <DashboardPageLayout
        header={{ title: "Mes signalements", description: "Suivez chaque problème jusqu'à la réparation", icon: AtomIcon }}
      >
        <Button asChild className="self-start">
          <Link href="/residents/signaler">Signaler un problème</Link>
        </Button>
        <QueryState query={query} isEmpty={reports.length === 0} empty="Vous n'avez encore rien signalé." />
        <div className="space-y-3">
          {reports.map((report) => (
            <article key={report.id} className="rounded border bg-card p-4 transition-colors hover:border-pop">
              <h2 className="font-medium break-words"><Link href={`/signalements/${report.id}`} className="hover:underline">{report.lieu}</Link></h2>
              <p className="mt-1 text-sm text-muted-foreground break-words">{report.description}</p>
              <p className="mt-1 text-xs text-muted-foreground">Signalé le {formatDate(report.date)}</p>
              <Badge variant="outline" className="mt-2 whitespace-normal">{report.type}</Badge>
              <ReportProgress stage={report.etape} />
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button asChild size="sm" variant={report.etape === "TERMINE" && report.note === null ? "default" : "outline"}>
                  <Link href={`/signalements/${report.id}`}>{report.etape === "TERMINE" && report.note === null ? "Confirmer la réparation" : "Voir la fiche"}</Link>
                </Button>
                {report.note !== null && <Stars note={report.note} />}
              </div>
            </article>
          ))}
        </div>
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
