import type { ReportStage } from "@/components/report-progress"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:7000/api"

/** Erreur dont le message peut être montré tel quel. `status` vaut 0 si le serveur n'a pas répondu. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export interface Page<T> {
  data: T[]
  totalItems: number
  avertissement?: string | null
}

export interface Probleme {
  id: number
  lieu: string
  description: string
  type: string
  priorite: string
  declarant: string
  date: string
}

export interface Signalement {
  id: number
  lieu: string
  description: string
  type: string
  date: string
  etape: ReportStage
}

export interface Travail {
  id: string
  source: "MaVille" | "Montreal"
  titre: string
  lieu: string | null
  quartier: string | null
  organisation: string | null
  statut: string
  date_debut: string | null
  date_fin: string | null
}

export interface Candidature {
  id: number
  lieux: string[]
  prestataire: string
  statut: "Soumise" | "Approuvée" | "Rejetée" | "Annulée"
  description: string
  cout: number | null
  dateDepot: string
  dateDebut: string | null
  dateFin: string | null
}

export type EtatProjet = "APPROUVE" | "EN_COURS" | "SUSPENDU" | "TERMINE"

export interface Projet {
  id: number
  description: string
  statut: string
  localisation: string
  cout: number | null
  dateDebut: string | null
  dateFin: string | null
  dateFinReelle: string | null
}

export interface Notification {
  id: string
  message: string
  lu: boolean
  date: string
}

export type Priorite = "FAIBLE" | "MOYENNE" | "ELEVEE"

export interface Session {
  type: "RESIDENT" | "PRESTATAIRE" | "STPM"
  user: { id: number; email?: string; neq?: string; nom: string }
}

async function call<T>(path: string, method: "GET" | "POST" | "PUT" | "DELETE" = "GET", body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError("Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.", 0)
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    throw new ApiError(data?.message ?? "Le serveur ne répond pas correctement. Réessayez dans un instant.", response.status)
  }
  return data
}

const enc = encodeURIComponent

export const login = (identifier: string, password: string) =>
  call<Session>("/auth/login", "POST", { identifier, password })

// Résident
export const getTravaux = (recherche: string, size: number) =>
  call<Page<Travail>>(`/residents/travaux?recherche=${enc(recherche)}&size=${size}`)

export const getSignalements = (email: string) => call<{ data: Signalement[] }>(`/residents/${enc(email)}/problemes`)

export const signalerProbleme = (data: { residentId: string; lieu: string; description: string; type: string }) =>
  call<{ problemeId: number }>("/residents/problemes", "POST", data)

// Prestataire
export const getProblemesOuverts = (neq: string, size: number) =>
  call<Page<Probleme & { dejaPostule: boolean }>>(`/prestataires/problemes?neq=${enc(neq)}&size=${size}`)

export const postuler = (data: {
  prestataireId: string
  description: string
  dateDebut: string
  dateFin: string
  cout: number
  problemesVises: number[]
}) => call<{ candidatureId: number }>("/prestataires/candidatures", "POST", data)

export const getMesCandidatures = (neq: string) =>
  call<{ candidatures: Candidature[] }>(`/prestataires/${enc(neq)}/candidatures`)

export const retirerCandidature = (neq: string, id: number) =>
  call(`/prestataires/${enc(neq)}/candidatures/${id}/annuler`, "PUT")

export const getProjets = (neq: string) => call<{ projets: Projet[] }>(`/prestataires/${enc(neq)}/projets`)

export const avancerProjet = (id: number, statut: EtatProjet) => call(`/prestataires/projets/${id}`, "PUT", { statut })

// Agent de la Ville
export const getCandidatures = (size: number) => call<Page<Candidature>>(`/stpm/candidatures?size=${size}`)

export const deciderCandidature = (id: number, accepter: boolean) =>
  call(`/stpm/candidatures/${id}/valider`, "PUT", { accepter })

export const getProblemesVille = (size: number) =>
  call<Page<Probleme & { etape: ReportStage }>>(`/stpm/problemes?size=${size}`)

export const changerPriorite = (id: number, priorite: Priorite) =>
  call(`/stpm/problemes/${id}/priorite`, "PUT", { priorite })

// Notifications : `boite` est le chemin du compte, par exemple /residents/marie%40test.com
export const getNotifications = (boite: string) => call<{ notifications: Notification[] }>(`${boite}/notifications`)
export const marquerLue = (boite: string, id: string) => call(`${boite}/notifications/${id}/marquer-lu`, "PUT")
export const marquerToutesLues = (boite: string) => call(`${boite}/notifications/marquer-lu`, "PUT")
export const supprimerNotification = (boite: string, id: string) => call(`${boite}/notifications/${id}`, "DELETE")
