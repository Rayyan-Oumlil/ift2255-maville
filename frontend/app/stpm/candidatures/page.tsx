"use client"

import { useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { ApplicationCard } from "@/components/application-card"
import { ConfirmButton } from "@/components/confirm-button"
import DashboardPageLayout from "@/components/dashboard/layout"
import { PAGE_SIZE, QueryState, ShowMore } from "@/components/query-state"
import CuteRobotIcon from "@/components/icons/cute-robot"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"

export default function StpmCandidaturesPage() {
  const [size, setSize] = useState(PAGE_SIZE)
  const query = useQuery({ queryKey: ["candidatures", size], queryFn: () => api.getCandidatures(size), placeholderData: keepPreviousData })
  const decide = useApiMutation(
    ({ id, accept }: { id: number; accept: boolean }) => api.deciderCandidature(id, accept),
    ({ accept }) => toast.success(accept ? "Candidature acceptée, projet créé" : "Candidature refusée"),
  )
  const applications = query.data?.data ?? []
  const waiting = applications.filter((a) => a.statut === "Soumise")
  const answered = applications.filter((a) => a.statut !== "Soumise")

  return (
    <ProtectedRoute role="STPM">
      <DashboardPageLayout header={{ title: "Candidatures", description: "Choisissez l'entreprise qui fera les travaux", icon: CuteRobotIcon }}>
        <QueryState query={query} isEmpty={applications.length === 0} empty="Aucune candidature." />
        {applications.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle role="heading" aria-level={2}>À décider ({waiting.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {waiting.length === 0 && <p className="p-2 text-sm text-muted-foreground">Tout est traité.</p>}
              {waiting.map((application) => (
                <ApplicationCard key={application.id} application={application} company>
                  <Button size="sm" disabled={decide.isPending} onClick={() => decide.mutate({ id: application.id, accept: true })}>Accepter</Button>
                  <ConfirmButton size="sm" variant="destructive" disabled={decide.isPending} onConfirm={() => decide.mutate({ id: application.id, accept: false })}>
                    Refuser
                  </ConfirmButton>
                </ApplicationCard>
              ))}
            </CardContent>
          </Card>
        )}
        {answered.length > 0 && (
          <section className="mt-4 space-y-2">
            <h2 className="text-sm font-bold">Déjà traitées</h2>
            {answered.map((application) => (
              <ApplicationCard key={application.id} application={application} company />
            ))}
          </section>
        )}
        <ShowMore shown={applications.length} total={query.data?.totalItems ?? 0} loading={query.isPlaceholderData} onClick={() => setSize((n) => n + PAGE_SIZE)} />
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
