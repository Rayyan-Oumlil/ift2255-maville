"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import { QueryState } from "@/components/query-state"
import { RepairReview } from "@/components/repair-review"
import { ReportPhotos } from "@/components/report-photos"
import ReportProgress from "@/components/report-progress"
import { Stars } from "@/components/stars"
import AtomIcon from "@/components/icons/atom"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/AuthContext"
import * as api from "@/lib/api"
import { formatCost, formatDate, formatPeriod } from "@/lib/format"
import { HOME } from "@/lib/roles"

const CityMap = dynamic(() => import("@/components/city-map"), { ssr: false, loading: () => <Skeleton className="h-72 w-full rounded" /> })

export default function SignalementPage() {
  const id = Number(useParams<{ id: string }>().id)
  const { user, userType } = useAuth()
  const query = useQuery({ queryKey: ["fiche", id], queryFn: () => api.getFiche(id), refetchInterval: 15_000 })

  return (
    <ProtectedRoute>
      <DashboardPageLayout header={{ title: "Signalement", description: Number.isInteger(id) ? `Numéro ${id}` : undefined, icon: AtomIcon }}>
        <Link href={HOME[userType ?? "RESIDENT"]} className="self-start py-1 text-sm underline underline-offset-4">Retour à la liste</Link>
        <QueryState query={query} isEmpty={false} empty="" />
        {query.data && <Report report={query.data} ownerEmail={user?.email === query.data.declarantEmail ? user.email : undefined} />}
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}

function Report({ report, ownerEmail }: { report: api.Fiche; ownerEmail?: string }) {
  const { projet, latitude, longitude } = report
  return (
    <article className="space-y-6">
      <header>
        <h2 className="text-lg font-medium break-words">{report.lieu}</h2>
        <p className="mt-1 text-sm break-words">{report.description}</p>
        <p className="mt-1 text-xs text-muted-foreground">Signalé par {report.declarant} le {formatDate(report.date)}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="outline" className="whitespace-normal">{report.type}</Badge>
          <Badge variant={report.priorite === "Élevée" ? "destructive" : "secondary"}>Priorité {report.priorite.toLowerCase()}</Badge>
        </div>
        <ReportProgress stage={report.etape} />
      </header>

      {ownerEmail && report.etape === "TERMINE" && report.note === null && <RepairReview email={ownerEmail} id={report.id} />}
      {report.note !== null && (
        <section aria-labelledby="avis" className="rounded border p-4">
          <h2 id="avis" className="text-sm font-bold">Avis du résident</h2>
          <Stars note={report.note} />
          {report.avis && <p className="mt-1 text-sm text-muted-foreground break-words">{report.avis}</p>}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="travaux">
            <h2 id="travaux" className="text-sm font-bold">Travaux</h2>
            {projet ? (
              <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm [&_dt]:text-muted-foreground [&_dd]:break-words">
                <dt>Entreprise</dt><dd>{projet.prestataire}</dd>
                <dt>État</dt><dd>{projet.statut}</dd>
                <dt>Plan</dt><dd>{projet.description}</dd>
                {projet.cout !== null && <><dt>Coût</dt><dd>{formatCost(projet.cout)}</dd></>}
                <dt>Prévu</dt><dd>{formatPeriod(projet.dateDebut, projet.dateFin)}</dd>
                {projet.dateFinReelle && <><dt>Terminé</dt><dd>{formatDate(projet.dateFinReelle)}</dd></>}
              </dl>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">La Ville n&apos;a pas encore choisi d&apos;entreprise.</p>
            )}
          </section>
          <section aria-labelledby="historique">
            <h2 id="historique" className="text-sm font-bold">Historique</h2>
            <ol className="mt-3 space-y-4 border-l-2 border-pop pl-4">
              {report.historique.map((step, index) => (
                <li key={index} className="text-sm">
                  <p className="break-words">{step.message}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(step.date)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div className="min-w-0 space-y-6">
          <ReportPhotos report={report} email={ownerEmail} />
          {latitude !== null && longitude !== null && <CityMap label={`Carte : ${report.lieu}`} pin={{ latitude, longitude }} />}
        </div>
      </div>
    </article>
  )
}
