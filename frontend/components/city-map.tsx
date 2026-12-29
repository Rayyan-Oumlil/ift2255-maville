"use client"

import { useEffect, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import type { PointCarte, Position } from "@/lib/api"

const COLORS: Record<PointCarte["genre"], string> = { PERMIS: "#3987e5", PROJET: "#199e70", SIGNALEMENT: "#c98500" }

const MONTREAL: L.LatLngTuple = [45.53, -73.62]
const STREET_ZOOM = 15
/** Un doigt est moins précis qu'un point de 7 pixels. */
const TAP_MARGIN = 8
const NO_POINTS: PointCarte[] = []

interface Props {
  label: string
  points?: PointCarte[]
  onSelect?: (point: PointCarte) => void
  pin?: Position | null
  onPin?: (position: Position) => void
  className?: string
}

/** Des points à consulter, ou une seule épingle à montrer ou à placer. Leaflet a besoin du navigateur : à charger sans rendu serveur. */
export default function CityMap({ label, points = NO_POINTS, onSelect, pin, onPin, className = "h-72" }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<L.Map | null>(null)
  const actions = useRef({ onSelect, onPin })

  useEffect(() => {
    actions.current = { onSelect, onPin }
  })

  useEffect(() => {
    const created = L.map(box.current!, { renderer: L.canvas({ tolerance: TAP_MARGIN }), center: MONTREAL, zoom: 11, minZoom: 10, scrollWheelZoom: false })
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
    }).addTo(created)
    // La molette fait défiler la page, et ne zoome qu'une fois la carte choisie.
    created.on("focus", () => created.scrollWheelZoom.enable())
    created.on("blur", () => created.scrollWheelZoom.disable())
    created.on("click", ({ latlng }) => actions.current.onPin?.({ latitude: latlng.lat, longitude: latlng.lng }))
    setMap(created)
    return () => {
      created.remove()
    }
  }, [])

  useEffect(() => {
    if (!map || points.length === 0) return
    const layer = L.featureGroup(
      points.map((point) =>
        L.circleMarker([point.latitude, point.longitude], { radius: 7, weight: 2, color: "#0d0d0d", fillColor: COLORS[point.genre], fillOpacity: 1 })
          .on("click", () => actions.current.onSelect?.(point)),
      ),
    ).addTo(map)
    map.fitBounds(layer.getBounds(), { padding: [24, 24], maxZoom: STREET_ZOOM, animate: false })
    return () => {
      layer.remove()
    }
  }, [map, points])

  const latitude = pin?.latitude
  const longitude = pin?.longitude
  useEffect(() => {
    if (!map || latitude === undefined || longitude === undefined) return
    const marker = L.circleMarker([latitude, longitude], { radius: 10, weight: 3, color: "#ffffff", fillColor: COLORS.SIGNALEMENT, fillOpacity: 1 }).addTo(map)
    map.setView([latitude, longitude], Math.max(map.getZoom(), STREET_ZOOM))
    return () => {
      marker.remove()
    }
  }, [map, latitude, longitude])

  return <div ref={box} role="application" aria-label={label} className={`isolate w-full rounded border ${className}`} />
}
