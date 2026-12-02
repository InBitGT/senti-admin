import { useAuthStore } from "@/src/store/useAuthStore";
import { ApiResponse } from "@/src/types";

export class BackofficeError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function unwrap<T>(response: ApiResponse<T>, ok: string[] = ["200"]): T {
  if (!ok.includes(String(response.code))) {
    throw new BackofficeError(String(response.code), response.message);
  }
  return response.data as T;
}

export function withActor<T extends object>(body: T): T & { user_id: number } {
  const claims = useAuthStore.getState().claims;
  if (!claims) {
    throw new BackofficeError("401", "Sesión no iniciada");
  }
  return { ...body, user_id: claims.sub };
}
