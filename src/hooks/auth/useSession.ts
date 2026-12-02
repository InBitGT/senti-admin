"use client";

import { logoutFn } from "@/src/service";
import { useAuthStore } from "@/src/store";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";

/** true cuando el store persistido (localStorage) ya fue rehidratado. */
export function useAuthHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useAuthStore.persist.hasHydrated());
  useEffect(() => {
    if (useAuthStore.persist.hasHydrated()) setHydrated(true);
    return useAuthStore.persist.onFinishHydration(() => setHydrated(true));
  }, []);
  return hydrated;
}

/** Estado de sesión: `ready` indica que ya se puede decidir si hay sesión. */
export function useSession() {
  const hydrated = useAuthHydrated();
  const claims = useAuthStore((s) => s.claims);
  return { ready: hydrated, claims, isAuthenticated: !!claims };
}

export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      const claims = useAuthStore.getState().claims;
      if (claims) await logoutFn(claims.sub);
    },
  });
}
