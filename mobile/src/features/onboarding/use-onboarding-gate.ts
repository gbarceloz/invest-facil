import { useEffect } from "react";
import { usePathname, useRouter, type Href } from "expo-router";
import { useOnboardingProfile } from "@/features/dashboard/queries";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Gate nativo do onboarding conversacional. Backends antigos (404/401) não
 * bloqueiam o app; usuários sem perfil completo são levados ao fluxo /comecar.
 */
export function OnboardingGate() {
  const router = useRouter();
  const pathname = usePathname();
  const status = useAuthStore((state) => state.status);
  const query = useOnboardingProfile();

  useEffect(() => {
    if (status !== "authenticated" || query.isLoading || query.isError) return;
    const inOnboarding = pathname === "/comecar";
    const tokenFlow = pathname === "/verificar-email" || pathname === "/redefinir-senha";
    if (!query.data?.completed && !inOnboarding && !tokenFlow) {
      router.replace("/comecar" as Href);
    }
  }, [status, query.isLoading, query.isError, query.data, pathname, router]);

  return null;
}
