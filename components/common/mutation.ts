"use client";

import { errorMessage } from "@/lib/format";
import { toast } from "./toaster";

/**
 * Opciones estándar para `mutation.mutate(vars, notify("Guardado"))`:
 * muestra un toast de éxito/error y ejecuta un callback opcional.
 */
export function notify<T = unknown>(successMessage: string, onSuccess?: (data: T) => void) {
  return {
    onSuccess: (data: T) => {
      toast.success(successMessage);
      onSuccess?.(data);
    },
    onError: (error: unknown) => toast.error(errorMessage(error)),
  };
}
