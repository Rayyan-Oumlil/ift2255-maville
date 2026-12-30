"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import DashboardPageLayout from "@/components/dashboard/layout"
import { QueryState } from "@/components/query-state"
import ProcessorIcon from "@/components/icons/proccesor"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import * as api from "@/lib/api"
import { formatDate } from "@/lib/format"

const oneDecimal = (value: number) => value.toLocaleString("fr-CA", { maximumFractionDigits: 1 })

export default function TableauPage() {
  const query = useQuery({ queryKey: ["statistiques"], queryFn: api.getStatistiques, refetchInterval: 15_000 })
  const stats = query.data

  return (
    <ProtectedRoute role="STPM">
      <DashboardPageLayout header={{ title: "Tableau de bord", description: "Comptés dans les signalements en ce moment", icon: ProcessorIcon }}>
        <QueryState query={query} isEmpty={false} empty="" />
        {stats && (
          <>
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              <Tile label="À confier" value={String(stats.aConfier)} note={`dont ${stats.urgents} de priorité élevée`} />
              <Tile label="En travaux" value={String(stats.enTravaux)} note={`${stats.retards.length} en retard`} />
              <Tile label="Terminés" value={String(stats.termines)} />
              <Tile label="Délai moyen" value={stats.delaiMoyenJours === null ? "–" : `${oneDecimal(stats.delaiMoyenJours)} jours`} note="du signalement à la fin des travaux" />
              <Tile label="Note des résidents" value={stats.noteMoyenne === null ? "–" : `${oneDecimal(stats.noteMoyenne)} sur 5`} note={`${stats.nombreAvis} avis`} />
            </dl>
            <Card>
              <CardHeader><CardTitle role="heading" aria-level={2}>Projets en retard ({stats.retards.length})</CardTitle></CardHeader>
              <CardContent>
                {stats.retards.length === 0 && <p className="p-2 text-sm text-muted-foreground">Aucun projet n&apos;a dépassé sa date de fin.</p>}
                <ul className="divide-y">
                  {stats.retards.map((late) => (
                    <li key={late.problemeId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm">
                      <Link href={`/signalements/${late.problemeId}`} className="min-w-0 break-words underline underline-offset-4">{late.lieu}</Link>
                      <span className="text-xs text-muted-foreground">{late.prestataire} · prévu le {formatDate(late.dateFin)} · {late.jours} {late.jours > 1 ? "jours" : "jour"} de retard</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <div className="grid gap-4 xl:grid-cols-2">
              <Breakdown title="Par quartier" groups={stats.parQuartier} />
              <Breakdown title="Par type de travaux" groups={stats.parType} />
            </div>
          </>
        )}
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col rounded border bg-card p-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-bold sm:text-2xl">{value}</dd>
      {note && <dd className="mt-1 text-xs text-muted-foreground">{note}</dd>}
    </div>
  )
}

/** Un tableau dont chaque ligne porte sa barre : les nombres restent lisibles sans survoler ni voir les couleurs. */
function Breakdown({ title, groups }: { title: string; groups: api.Groupe[] }) {
  const largest = Math.max(1, ...groups.map((g) => g.ouverts + g.termines))
  return (
    <section className="min-w-0 rounded border bg-card p-4">
      <table className="w-full text-sm">
        <caption className="mb-3 text-left font-bold">{title}</caption>
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="text-left font-normal"><span className="sr-only">Nom</span></th>
            <th scope="col" className="w-20 text-right font-normal"><span aria-hidden className="mr-1 inline-block size-2.5 rounded-full bg-chart-blue" />Ouverts</th>
            <th scope="col" className="w-24 text-right font-normal"><span aria-hidden className="mr-1 inline-block size-2.5 rounded-full bg-chart-green" />Terminés</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <tr key={g.nom} className="align-bottom">
              <th scope="row" className="pt-3 text-left font-normal">
                <span className="break-words">{g.nom}</span>
                <span aria-hidden className="mt-1 flex h-2 gap-0.5">
                  {g.ouverts > 0 && <span className="rounded-r bg-chart-blue" style={{ width: `${(g.ouverts / largest) * 100}%` }} />}
                  {g.termines > 0 && <span className="rounded-r bg-chart-green" style={{ width: `${(g.termines / largest) * 100}%` }} />}
                </span>
              </th>
              <td className="text-right tabular-nums">{g.ouverts}</td>
              <td className="text-right tabular-nums">{g.termines}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
