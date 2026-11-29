import { Platform } from "react-native";

export type AppEnvironment = "development" | "staging" | "production";

const rawEnvironment = (process.env.EXPO_PUBLIC_APP_ENV ?? "development").trim().toLowerCase();
export const APP_ENV: AppEnvironment =
  rawEnvironment === "production" || rawEnvironment === "staging"
    ? rawEnvironment
    : "development";

/**
 * URL base da API.
 *
 * Desenvolvimento:
 * - emulador Android usa 10.0.2.2 (localhost aponta para o próprio emulador);
 * - iOS/web usam localhost;
 * - dispositivo físico usa EXPO_PUBLIC_API_URL com o IP da máquina.
 *
 * Staging/produção (fail-closed):
 * - exigem EXPO_PUBLIC_API_URL absoluta em HTTPS;
 * - nenhum fallback para localhost/IP local/HTTP é aceito.
 */
export function resolveApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

  if (APP_ENV !== "development") {
    if (!configured) {
      throw new Error(
        `EXPO_PUBLIC_API_URL é obrigatória no ambiente ${APP_ENV}; nenhum backend local é permitido.`,
      );
    }
    let parsed: URL;
    try {
      parsed = new URL(configured);
    } catch {
      throw new Error("EXPO_PUBLIC_API_URL deve ser uma URL absoluta em HTTPS.");
    }
    if (parsed.protocol !== "https:") {
      throw new Error("EXPO_PUBLIC_API_URL deve usar HTTPS fora de development.");
    }
    return configured;
  }

  if (configured) return configured;
  if (Platform.OS === "android") return "http://10.0.2.2:8081";
  return "http://localhost:8081";
}

export const API_BASE_URL = resolveApiBaseUrl();

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
