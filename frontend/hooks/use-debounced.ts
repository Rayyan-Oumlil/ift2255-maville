import { useEffect, useState } from "react"

const DELAY_MS = 300

/** La valeur, une fois que la personne a fini de taper. */
export function useDebounced<T>(value: T) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), DELAY_MS)
    return () => clearTimeout(timer)
  }, [value])
  return settled
}
