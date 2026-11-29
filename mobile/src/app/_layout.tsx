import { useEffect } from "react";
import { Stack, usePathname, useRouter, useSegments, type Href } from "expo-router";






import { QueryClientProvider } from "@tanstack/react-query";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAuthBootstrap } from "@/features/auth/use-auth-bootstrap";
import {
  consumePendingRoute,
  rememberPendingRoute,
} from "@/features/deep-links/pending-route";
import { useDeepLinks } from "@/features/deep-links/use-deep-links";
import { OnboardingGate } from "@/features/onboarding/use-onboarding-gate";
import { useNotificationRouting } from "@/features/notifications/use-notification-routing";
import { usePushRegistration } from "@/features/notifications/use-push-registration";
import { useAppSync } from "@/features/sync/use-app-sync";
import {
  configureNotificationHandler,
  ensureAndroidChannels,
} from "@/services/notifications/push";
import { queryClient } from "@/services/query/query-client";
import { useAuthStore } from "@/stores/auth-store";
import { palette } from "@/theme";

void SplashScreen.preventAutoHideAsync().catch(() => {
  // Em web o splash nativo não existe; o app segue normalmente.
});

// Garante que a abertura a frio sem URL comece nas abas, e não na rota de
// autenticação (o gate abaixo decide se o usuário precisa entrar).
export const unstable_settings = { initialRouteName: "(tabs)" };

configureNotificationHandler();

function AppSync() {
  useAppSync();
  return null;
}

export default function RootLayout() {
  const hydrated = useAuthBootstrap();
  useDeepLinks();
  useNotificationRouting();
  usePushRegistration();
  const status = useAuthStore((state) => state.status);
  const router = useRouter();
  const pathname = usePathname();
  const segments = useSegments();

  const ready = hydrated && status !== "loading";

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync().catch(() => {
        // idem
      });
    }
  }, [ready]);

  useEffect(() => {
    void ensureAndroidChannels().catch(() => {
      // Canais são opcionais; Android < 8 e web não os utilizam.
    });
  }, []);

  useEffect(() => {
    if (!ready) return;

    const segmentList = segments as string[];
    const inAuthGroup = segmentList[0] === "(auth)";
    const tokenFlow =
      inAuthGroup &&
      (segmentList[1] === "verificar-email" || segmentList[1] === "redefinir-senha");

    if (status === "unauthenticated" && !inAuthGroup) {
      // Preserva o destino de um deep link antes de mandar para o login.
      rememberPendingRoute(pathname);
      router.replace("/(auth)/entrar");
      return;
    }

    // Links de token continuam acessíveis mesmo com uma sessão ativa.
    if (status === "authenticated" && inAuthGroup && !tokenFlow) {
      const destination = consumePendingRoute();
      router.replace((destination ?? "/(tabs)") as Href);
    }
  }, [ready, status, segments, pathname, router]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AppSync />
        <OnboardingGate />
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: palette.background },
          }}
        >
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="modulo/[slug]" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="aula/[slug]" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="quiz/[slug]" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="biblioteca/index" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="biblioteca/[slug]" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="bitcoin" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="simulador" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="seguranca" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="notificacoes" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="comecar" options={{ animation: "fade" }} />
          <Stack.Screen name="excluir-conta" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="metas" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="renda-fixa" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="paper" options={{ animation: "slide_from_right" }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
