import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Aguarda a reidratação do SecureStore antes de decidir se há sessão.
 * Evita mandar o usuário para o login enquanto a sessão ainda está carregando.
 */
export function useAuthBootstrap(): boolean {
  const [hydrated, setHydrated] = useState(() => useAuthStore.persist.hasHydrated());

  useEffect(() => {
    const unsubscribe = useAuthStore.persist.onFinishHydration(() => setHydrated(true));
    if (useAuthStore.persist.hasHydrated()) setHydrated(true);
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (hydrated) void useAuthStore.getState().bootstrap();
  }, [hydrated]);

  return hydrated;
}
