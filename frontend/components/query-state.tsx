import type { UseQueryResult } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

/** Ce qui remplace une liste tant qu'il n'y a rien à montrer : chargement, erreur ou liste vide. */
export function QueryState({ query, isEmpty, empty }: { query: UseQueryResult<unknown>; isEmpty: boolean; empty: string }) {
  if (query.isPending) {
    return (
      <div role="status" aria-label="Chargement" className="space-y-2">
        {[0, 1, 2].map((n) => (
          <Skeleton key={n} className="h-28 w-full rounded" />
        ))}
      </div>
    )
  }
  if (query.isError) {
    return (
      <div role="alert" className="rounded border border-destructive p-4 text-sm">
        <p>{query.error.message}</p>
        <Button className="mt-3" onClick={() => query.refetch()} disabled={query.isFetching}>
          {query.isFetching ? "Nouvel essai..." : "Réessayer"}
        </Button>
      </div>
    )
  }
  return isEmpty ? <p className="text-sm text-muted-foreground">{empty}</p> : null
}

export const PAGE_SIZE = 20

/** L'API envoie au plus 100 éléments à la fois. */
export function ShowMore({ shown, total, onClick, loading }: { shown: number; total: number; onClick: () => void; loading: boolean }) {
  if (shown >= total || shown >= 100) {
    return shown < total ? <p className="text-sm text-muted-foreground">Les {shown} premiers sur {total} sont affichés.</p> : null
  }
  return (
    <Button variant="outline" onClick={onClick} disabled={loading}>
      {loading ? "Chargement..." : `Afficher plus (${total - shown})`}
    </Button>
  )
}
