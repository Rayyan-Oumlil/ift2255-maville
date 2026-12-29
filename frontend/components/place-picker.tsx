"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { Position } from "@/lib/api"

const CityMap = dynamic(() => import("@/components/city-map"), { ssr: false, loading: () => <Skeleton className="h-72 w-full rounded" /> })

/** Les mêmes limites que le serveur. */
const inMontreal = ({ latitude, longitude }: Position) =>
  latitude >= 45.35 && latitude <= 45.75 && longitude >= -74.05 && longitude <= -73.35

export function PlacePicker({ value, onChange }: { value: Position | null; onChange: (position: Position | null) => void }) {
  const [locating, setLocating] = useState(false)

  const place = (position: Position) => {
    if (inMontreal(position)) onChange(position)
    else toast.error("Ce point est hors de Montréal.")
  }

  const locate = () => {
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        place(coords)
      },
      () => {
        setLocating(false)
        toast.error("Votre position est indisponible. Touchez la carte à la place.")
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Point sur la carte (facultatif)</legend>
      <CityMap label="Carte : touchez l'endroit du problème" pin={value} onPin={place} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" disabled={locating} onClick={locate}>
          {locating ? "Recherche..." : "Utiliser ma position"}
        </Button>
        {value && <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}>Retirer le point</Button>}
        <p role="status" className="text-xs text-muted-foreground">{value ? "Point placé." : "Touchez la carte pour placer un point."}</p>
      </div>
    </fieldset>
  )
}
