import type { Priorite } from "@/lib/api"

export const WORK_TYPES = [
  { value: "TRAVAUX_ROUTIERS", label: "Chaussée, nid-de-poule" },
  { value: "TRAVAUX_SIGNALISATION_ECLAIRAGE", label: "Signalisation ou éclairage" },
  { value: "TRAVAUX_SOUTERRAINS", label: "Eau ou égout" },
  { value: "TRAVAUX_GAZ_ELECTRICITE", label: "Gaz ou électricité" },
  { value: "ENTRETIEN_PAYSAGER", label: "Arbres et espaces verts" },
  { value: "TRAVAUX_TRANSPORTS_COMMUN", label: "Arrêt ou voie de transport en commun" },
  { value: "ENTRETIEN_RESEAUX_TELECOM", label: "Câbles de télécommunication" },
  { value: "CONSTRUCTION_RENOVATION", label: "Trottoir ou construction" },
  { value: "TRAVAUX_RESIDENTIEL", label: "Travaux résidentiels" },
  { value: "ENTRETIEN_URBAIN", label: "Propreté, graffiti ou autre" },
]

export const PRIORITIES: { value: Priorite; label: string }[] = [
  { value: "FAIBLE", label: "Faible" },
  { value: "MOYENNE", label: "Moyenne" },
  { value: "ELEVEE", label: "Élevée" },
]
