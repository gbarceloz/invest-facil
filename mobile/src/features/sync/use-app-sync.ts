import { useEffect } from "react";
import { AppState } from "react-native";
import { useQueryClient } from "@tanstack/react-query";

/**
 * Sincronização ao voltar ao primeiro plano: se o usuário concluiu uma aula no
 * site enquanto o app estava em background, os dados são revalidados sem
 * polling agressivo. As telas de progresso também têm refetchInterval curto.
 */
export function useAppSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;

      void queryClient.invalidateQueries({ queryKey: ["progress"] });
      void queryClient.invalidateQueries({ queryKey: ["gamification"] });
      void queryClient.invalidateQueries({ queryKey: ["users", "me"] });
      void queryClient.invalidateQueries({ queryKey: ["auth", "sessions"] });
      // Renova URLs assinadas de vídeo ao voltar ao app.
      void queryClient.invalidateQueries({ queryKey: ["content", "lesson"] });
    });

    return () => subscription.remove();
  }, [queryClient]);
}
