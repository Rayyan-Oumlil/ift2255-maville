"use client"

import { useState } from "react"
import { REPORT_STEPS } from "@/components/report-progress"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { useDebounced } from "@/hooks/use-debounced"
import type { Filtres } from "@/lib/api"
import { PRIORITIES, WORK_TYPES } from "@/lib/works"

const NONE: Filtres = { recherche: "", type: "", priorite: "", etape: "", tri: "recents" }

export function useReportFilters() {
  const [filters, setFilters] = useState(NONE)
  const recherche = useDebounced(filters.recherche.trim())
  return { filters, setFilters, applied: { ...filters, recherche } }
}

export function ReportFilters({ filters, onChange, total, withStage }: { filters: Filtres; onChange: (filters: Filtres) => void; total?: number; withStage?: boolean }) {
  const set = (field: keyof Filtres) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onChange({ ...filters, [field]: event.target.value })
  const active = Object.keys(NONE).some((field) => filters[field as keyof Filtres] !== NONE[field as keyof Filtres])

  return (
    <search className="space-y-2">
      <Input type="search" aria-label="Chercher une adresse ou un mot" placeholder="Adresse, quartier ou mot" className="h-11" value={filters.recherche} onChange={set("recherche")} />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <NativeSelect aria-label="Type de problème" className="min-w-0" value={filters.type} onChange={set("type")}>
          <option value="">Tous les types</option>
          {WORK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Filtrer par priorité" className="min-w-0 px-2 text-[13px]" value={filters.priorite} onChange={set("priorite")}>
          <option value="">Toute priorité</option>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>Priorité {p.label.toLowerCase()}</option>)}
        </NativeSelect>
        {withStage && (
          <NativeSelect aria-label="Étape" className="min-w-0" value={filters.etape} onChange={set("etape")}>
            <option value="">En cours</option>
            {REPORT_STEPS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </NativeSelect>
        )}
        <NativeSelect aria-label="Trier" className="min-w-0" value={filters.tri} onChange={set("tri")}>
          <option value="recents">Plus récents</option>
          <option value="priorite">Plus urgents</option>
        </NativeSelect>
      </div>
      <div className="flex min-h-10 items-center gap-3">
        {total !== undefined && <p role="status" className="text-xs text-muted-foreground">{total} {total > 1 ? "problèmes" : "problème"}</p>}
        {active && <Button size="sm" variant="ghost" onClick={() => onChange(NONE)}>Effacer les filtres</Button>}
      </div>
    </search>
  )
}
