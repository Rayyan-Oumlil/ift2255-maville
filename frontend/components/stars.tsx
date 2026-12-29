/** Une note sur 5, lisible aussi sans voir les étoiles. */
export function Stars({ note }: { note: number }) {
  const full = Math.round(note)
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <span aria-hidden className="text-warning">{"★".repeat(full)}{"☆".repeat(5 - full)}</span>
      <span>{note.toLocaleString("fr-CA", { maximumFractionDigits: 1 })} sur 5</span>
    </span>
  )
}
