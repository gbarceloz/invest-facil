import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { queryClient } from "@/services/query/query-client";
import {
  loginRequest,
  logoutRequest,
  mfaVerifyRequest,
  refreshRequest,
} from "@/services/api/auth";
import { setRefreshHandler, ApiError } from "@/services/api/client";
import {
  clearAccessToken,
  setAccessToken,
} from "@/services/auth/session-tokens";
import { secureStorage } from "@/services/storage/secure-storage";
import { unregisterStoredDevice } from "@/services/notifications/push";
import type { LoginResponse, User } from "@/types/api";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthState {
  status: AuthStatus;
  user: User | null;
  refreshToken: string | null;
  challengeToken: string | null;
  bootstrapped: boolean;
  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ mfaRequired: boolean }>;
  verifyMfa: (code: string) => Promise<void>;
  refresh: () => Promise<string | null>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  cancelMfa: () => void;
  clearSession: () => void;
}

let refreshPromise: Promise<string | null> | null = null;

function persistableSession(data: LoginResponse): Partial<AuthState> {
  setAccessToken(data.accessToken);
  return {
    status: "authenticated",
    user: data.user,
    refreshToken: data.refreshToken,
    challengeToken: null,
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      status: "loading",
      user: null,
      refreshToken: null,
      challengeToken: null,
      bootstrapped: false,

      bootstrap: async () => {
        if (get().bootstrapped) return;
        set({ status: "loading", bootstrapped: true });

        // Sem usuário persistido não há sessão para restaurar. Com usuário e sem
        // refresh token (produção), tentamos o cookie HttpOnly do cookie jar nativo.
        if (!get().refreshToken && !get().user) {
          set({ status: "unauthenticated", user: null });
          return;
        }

        const token = await get().refresh();
        set({ status: token ? "authenticated" : "unauthenticated" });
      },

      login: async (email, password) => {
        const data = await loginRequest(email.trim(), password);

        if (data.mfaRequired) {
          set({ challengeToken: data.challengeToken, status: "unauthenticated" });
          return { mfaRequired: true };
        }

        if (!data.accessToken) {
          throw new ApiError(
            500,
            "INVALID_SESSION",
            "A sessão não foi criada. Tente novamente.",
          );
        }

        set(persistableSession(data));
        return { mfaRequired: false };
      },

      verifyMfa: async (code) => {
        const challenge = get().challengeToken;
        if (!challenge) {
          throw new ApiError(
            400,
            "MFA_CHALLENGE_MISSING",
            "O desafio de verificação expirou. Entre novamente.",
          );
        }

        const data = await mfaVerifyRequest(challenge, code);
        if (!data.accessToken) {
          throw new ApiError(
            500,
            "INVALID_SESSION",
            "A sessão não foi criada. Tente novamente.",
          );
        }

        set(persistableSession(data));
      },

      refresh: async () => {
        const token = get().refreshToken;
        if (!token && !get().user) return null;
        if (refreshPromise) return refreshPromise;

        refreshPromise = (async () => {
          try {
            const data = await refreshRequest(token);
            if (!data.accessToken) throw new Error("missing access token");

            // Em desenvolvimento o backend devolve o refresh token rotacionado.
            // Em produção, sem corpo, a próxima restauração depende do cookie
            // HttpOnly persistido pelo cookie jar nativo.
            set({
              user: data.user,
              refreshToken: data.refreshToken,
              status: "authenticated",
              challengeToken: null,
            });
            setAccessToken(data.accessToken);
            return data.accessToken;
          } catch {
            clearAccessToken();
            set({
              status: "unauthenticated",
              user: null,
              refreshToken: null,
              challengeToken: null,
            });
            queryClient.clear();
            return null;
          } finally {
            refreshPromise = null;
          }
        })();

        return refreshPromise;
      },

      logout: async () => {
        try {
          // Remove o token push antes de revogar a sessão que autoriza a chamada.
          await unregisterStoredDevice();
        } catch {
          // Falha de push não impede o logout.
        }
        try {
          await logoutRequest(get().refreshToken);
        } catch {
          // Mesmo que a rede falhe, a sessão local deve ser encerrada.
        } finally {
          get().clearSession();
        }
      },

      setUser: (user) => set({ user }),

      cancelMfa: () => set({ challengeToken: null }),

      clearSession: () => {
        clearAccessToken();
        set({
          status: "unauthenticated",
          user: null,
          refreshToken: null,
          challengeToken: null,
        });
        queryClient.clear();
      },
    }),
    {
      name: "investfacil.auth.v1",
      storage: createJSONStorage(() => secureStorage),
      partialize: (state) => ({
        user: state.user,
        refreshToken: state.refreshToken,
      }),
    },
  ),
);

// O cliente HTTP não importa a store para evitar ciclo: ele recebe o handler.
setRefreshHandler(() => useAuthStore.getState().refresh());
