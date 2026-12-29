/** Une date seule (2027-01-02) est un jour, pas un instant : lue à midi, elle ne recule pas d'un jour à Montréal. */
export function formatDate(value: string) {
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  return date.toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" })
}

export function formatPeriod(start: string | null, end: string | null) {
  if (start && end) return `Du ${formatDate(start)} au ${formatDate(end)}`
  return start ? `À partir du ${formatDate(start)}` : ""
}

export function formatCost(value: number) {
  return value.toLocaleString("fr-CA", { style: "currency", currency: "CAD", trailingZeroDisplay: "stripIfInteger" })
}

/** Jour local au format attendu par un champ date. */
export function dayFromNow(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-")
}
