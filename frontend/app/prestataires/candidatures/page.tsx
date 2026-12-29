"use client"

import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { ApplicationCard } from "@/components/application-card"
import { ConfirmButton } from "@/components/confirm-button"
import DashboardPageLayout from "@/components/dashboard/layout"
import { QueryState } from "@/components/query-state"
import CuteRobotIcon from "@/components/icons/cute-robot"
import { useAuth } from "@/contexts/AuthContext"
import { useApiMutation } from "@/hooks/use-api-mutation"
import * as api from "@/lib/api"

export default function MesCandidaturesPage() {
  const neq = useAuth().user?.neq
  const query = useQuery({ queryKey: ["mes-candidatures", neq], queryFn: () => api.getMesCandidatures(neq!), enabled: !!neq })
  const withdraw = useApiMutation((id: number) => api.retirerCandidature(neq!, id), () => toast.success("Candidature retirée"))
  const applications = query.data?.candidatures ?? []

  return (
    <ProtectedRoute role="PRESTATAIRE">
      <DashboardPageLayout header={{ title: "Mes candidatures", description: "La réponse de la Ville à vos propositions", icon: CuteRobotIcon }}>
        <QueryState query={query} isEmpty={applications.length === 0} empty="Aucune candidature. Choisissez un problème dans « À réparer »." />
        <div className="space-y-2">
          {applications.map((application) => (
            <ApplicationCard key={application.id} application={application}>
              {application.statut === "Soumise" && (
                <ConfirmButton size="sm" variant="outline" disabled={withdraw.isPending} onConfirm={() => withdraw.mutate(application.id)}>
                  Retirer
                </ConfirmButton>
              )}
            </ApplicationCard>
          ))}
        </div>
      </DashboardPageLayout>
    </ProtectedRoute>
  )
}
