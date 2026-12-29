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
  etape: ReportStage
}

export interface Signalement {
  id: number
  lieu: string
  description: string
  type: string
  date: string
  etape: ReportStage
  note: number | null
}

export interface Position {
  latitude: number
  longitude: number
}

/** La fiche complète d'un signalement, la même pour tous les rôles. */
export interface Fiche extends Probleme {
  declarantEmail: string
  quartier: string
  latitude: number | null
  longitude: number | null
  note: number | null
  avis: string | null
  photos: number[]
  projet: {
    prestataire: string
    description: string
    statut: string
    cout: number | null
    dateDebut: string | null
    dateFin: string | null
    dateFinReelle: string | null
  } | null
  historique: { message: string; date: string }[]
}

export interface PointCarte extends Position {
  id: string
  genre: "PERMIS" | "PROJET" | "SIGNALEMENT"
  titre: string
  lieu: string | null
  statut: string
  organisation: string | null
  problemeId?: number
  date_debut?: string | null
  date_fin?: string | null
}

export type SujetSuivi = "QUARTIER" | "TYPE"

export interface Suivi {
  type: SujetSuivi
  valeur: string
}

export interface Filtres {
  recherche: string
  type: string
  priorite: string
  etape: string
  tri: "recents" | "priorite"
}

export interface Groupe {
  nom: string
  ouverts: number
  termines: number
}

export interface Statistiques {
  aConfier: number
  urgents: number
  enTravaux: number
  termines: number
  delaiMoyenJours: number | null
  noteMoyenne: number | null
  nombreAvis: number
  retards: { problemeId: number; lieu: string; prestataire: string; dateFin: string; jours: number }[]
  parQuartier: Groupe[]
  parType: Groupe[]
}

export interface Travail {
  id: string
  source: "MaVille" | "Montreal"
  problemeId?: number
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
  problemeId: number
  lieux: string[]
  prestataire: string
  statut: "Soumise" | "Approuvée" | "Rejetée" | "Annulée"
  description: string
  cout: number | null
  dateDepot: string
  dateDebut: string | null
  dateFin: string | null
  /** Note des résidents pour cette entreprise, envoyée à la Ville seulement. */
  noteMoyenne?: number | null
  nombreAvis?: number
}

export type EtatProjet = "APPROUVE" | "EN_COURS" | "SUSPENDU" | "TERMINE"

export interface Projet {
  id: number
  problemeId: number
  note: number | null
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
  problemeId: number | null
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
      headers: body === undefined || body instanceof FormData ? undefined : { "Content-Type": "application/json" },
      body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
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

export const signalerProbleme = (data: { residentId: string; lieu: string; description: string; type: string } & Partial<Position>) =>
  call<{ problemeId: number }>("/residents/problemes", "POST", data)

export const getPoints = (recherche: string) =>
  call<{ points: PointCarte[]; avertissement: string | null }>(`/residents/travaux/carte?recherche=${enc(recherche)}`)

const monSignalement = (email: string, id: number) => `/residents/${enc(email)}/problemes/${id}`

export function ajouterPhoto(email: string, id: number, photo: Blob) {
  const form = new FormData()
  form.append("photo", photo, "photo.jpg")
  return call<{ photoId: number }>(`${monSignalement(email, id)}/photos`, "POST", form)
}

export const supprimerPhoto = (email: string, id: number, photo: number) =>
  call(`${monSignalement(email, id)}/photos/${photo}`, "DELETE")

export const donnerAvis = (email: string, id: number, note: number, commentaire: string) =>
  call(`${monSignalement(email, id)}/avis`, "PUT", { note, commentaire })

export const rouvrir = (email: string, id: number, raison: string) =>
  call(`${monSignalement(email, id)}/rouvrir`, "PUT", { raison })

export const getSuivis = (email: string) => call<{ abonnements: Suivi[] }>(`/residents/${enc(email)}/abonnements`)
export const suivre = (email: string, suivi: Suivi) => call(`/residents/${enc(email)}/abonnements`, "POST", suivi)
export const nePlusSuivre = (email: string, { type, valeur }: Suivi) =>
  call(`/residents/${enc(email)}/abonnements?type=${type}&valeur=${enc(valeur)}`, "DELETE")

// Tous les rôles
export const getQuartiers = () => call<string[]>("/quartiers")
export const getFiche = (id: number) => call<Fiche>(`/problemes/${id}`)
export const photoUrl = (id: number) => `${API_BASE_URL}/photos/${id}`

const filtrer = (filtres: Filtres) =>
  Object.entries(filtres).filter(([, valeur]) => valeur).map(([nom, valeur]) => `&${nom}=${enc(valeur)}`).join("")

// Prestataire
export const getProblemesOuverts = (neq: string, filtres: Filtres, size: number) =>
  call<Page<Probleme & { dejaPostule: boolean }>>(`/prestataires/problemes?neq=${enc(neq)}&size=${size}${filtrer(filtres)}`)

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

export const getProblemesVille = (filtres: Filtres, size: number) =>
  call<Page<Probleme>>(`/stpm/problemes?size=${size}${filtrer(filtres)}`)

export const getStatistiques = () => call<Statistiques>("/stpm/statistiques")

export const changerPriorite = (id: number, priorite: Priorite) =>
  call(`/stpm/problemes/${id}/priorite`, "PUT", { priorite })

// Notifications : `boite` est le chemin du compte, par exemple /residents/marie%40test.com
export const getNotifications = (boite: string) => call<{ notifications: Notification[] }>(`${boite}/notifications`)
export const marquerLue = (boite: string, id: string) => call(`${boite}/notifications/${id}/marquer-lu`, "PUT")
export const marquerToutesLues = (boite: string) => call(`${boite}/notifications/marquer-lu`, "PUT")
export const supprimerNotification = (boite: string, id: string) => call(`${boite}/notifications/${id}`, "DELETE")
