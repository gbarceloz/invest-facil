import { useEffect } from "react";
import * as Linking from "expo-linking";
import Constants from "expo-constants";
import { useAuthStore } from "@/stores/auth-store";
import { rememberPendingRoute } from "./pending-route";
import { parseIncomingUrl } from "./routes";

function appLinkHosts(): string[] {
  const extra = Constants.expoConfig?.extra as { appLinkHosts?: string[] } | undefined;
  return Array.isArray(extra?.appLinkHosts) ? extra.appLinkHosts : [];
}

/**
 * Captura deep links recebidos com o app fechado ou em segundo plano. A
 * navegação em si fica com o Expo Router; aqui só preservamos o destino quando
 * ainda não há sessão, para retomá-lo depois do login.
 */
export function useDeepLinks(): void {
  useEffect(() => {
    const hosts = appLinkHosts();
    let mounted = true;

    void Linking.getInitialURL().then((url) => {
      if (!mounted || !url) return;
      if (useAuthStore.getState().status === "authenticated") return;
      rememberPendingRoute(parseIncomingUrl(url, hosts));
    });

    const subscription = Linking.addEventListener("url", ({ url }) => {
      if (useAuthStore.getState().status === "authenticated") return;
      rememberPendingRoute(parseIncomingUrl(url, hosts));
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
}
