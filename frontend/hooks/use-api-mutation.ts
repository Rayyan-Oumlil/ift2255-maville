"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

/** Une action : l'erreur s'affiche, puis toutes les listes se rechargent, car une étape en change souvent plusieurs. */
export function useApiMutation<TVariables>(action: (variables: TVariables) => Promise<unknown>, onSuccess?: (variables: TVariables) => void) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: action,
    onSuccess: (_data, variables) => onSuccess?.(variables),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries(),
  })
}
