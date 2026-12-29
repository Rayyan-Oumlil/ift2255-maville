import Link from "next/link"
import { Stars } from "@/components/stars"
import { Badge } from "@/components/ui/badge"
import type { Candidature } from "@/lib/api"
import { formatCost, formatDate, formatPeriod } from "@/lib/format"

const TONE = { Soumise: "default", Approuvée: "outline-success", Rejetée: "outline-destructive", Annulée: "secondary" } as const

/** Une candidature, vue par l'entreprise ou par la Ville. `children` reçoit les boutons. */
export function ApplicationCard({ application, company, children }: { application: Candidature; company?: boolean; children?: React.ReactNode }) {
  return (
    <article className="flex flex-col gap-3 rounded border p-4 transition-colors hover:border-pop sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1">
        <h3 className="font-medium break-words"><Link href={`/signalements/${application.problemeId}`} className="hover:underline">{application.lieux.join(", ")}</Link></h3>
        {company && (
          <p className="mt-1 text-sm break-words">
            {application.prestataire}{" "}
            <span className="text-muted-foreground">
              {application.noteMoyenne ? <>(<Stars note={application.noteMoyenne} />, {application.nombreAvis} avis)</> : "(pas encore d'avis)"}
            </span>
          </p>
        )}
        <p className="mt-1 text-sm text-muted-foreground break-words">{application.description}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatPeriod(application.dateDebut, application.dateFin)} · Envoyée le {formatDate(application.dateDepot)}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant={TONE[application.statut]}>{application.statut === "Soumise" ? "En attente" : application.statut}</Badge>
          {application.cout !== null && <Badge variant="outline">{formatCost(application.cout)}</Badge>}
        </div>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </article>
  )
}
