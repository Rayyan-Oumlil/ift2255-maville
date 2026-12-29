"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

/** Bouton d'une action sans retour : le premier clic demande, le second agit. */
export function ConfirmButton({ children, onConfirm, ...props }: React.ComponentProps<typeof Button> & { onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return <Button {...props} onClick={() => setAsking(true)}>{children}</Button>
  }
  return (
    <span className="flex gap-2">
      <Button {...props} autoFocus onClick={() => { setAsking(false); onConfirm() }}>Confirmer</Button>
      <Button {...props} variant="ghost" onClick={() => setAsking(false)}>Annuler</Button>
    </span>
  )
}
