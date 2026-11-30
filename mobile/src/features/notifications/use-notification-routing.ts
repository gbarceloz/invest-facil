import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import { useRouter, type Href } from "expo-router";
import { isSafeInternalPath } from "@/features/deep-links/routes";

function routeFromResponse(
  response: Notifications.NotificationResponse | null,
): string | null {
  const data = response?.notification.request.content.data;
  const route = data && typeof data.route === "string" ? data.route : null;
  return route && isSafeInternalPath(route) ? route : null;
}

/**
 * Abre a rota interna indicada pela notificação. O payload só pode apontar
 * para caminhos da lista fechada de deep links.
 */
export function useNotificationRouting(): void {
  const router = useRouter();

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const route = routeFromResponse(response);
      if (route) router.push(route as Href);
    });

    void Notifications.getLastNotificationResponseAsync().then((response) => {
      const route = routeFromResponse(response);
      if (route) router.push(route as Href);
    });

    return () => subscription.remove();
  }, [router]);
}
