import { ApiError, apiFetch, type ApiRequestOptions } from "./client";
import type {
  LoginResponse,
  MessageResponse,
  RegisterResponse,
} from "@/types/api";

const publicRequest: ApiRequestOptions = { auth: false, retryOn401: false };

/**
 * Tenta o endpoint mobile dedicado e cai para o endpoint web em backends
 * antigos (404). Isso permite atualizar o app antes do servidor sem quebrar.
 */
async function mobileOrLegacy<T>(
  mobilePath: string,
  legacyPath: string,
  init: RequestInit,
): Promise<T> {
  try {
    return await apiFetch<T>(mobilePath, init, publicRequest);
  } catch (error) {
    // Backend antigo sem o endpoint mobile: o Spring Security responde 401
    // "Autenticação necessária" antes de chegar ao controller (não 404).
    const absentOnLegacyBackend =
      error instanceof ApiError &&
      (error.status === 404 ||
        (error.status === 401 &&
          /autentica[cç][aã]o necess[aá]ria/i.test(error.message)));
    if (absentOnLegacyBackend) {
      return apiFetch<T>(legacyPath, init, publicRequest);
    }
    throw error;
  }
}

export function loginRequest(email: string, password: string): Promise<LoginResponse> {
  const init: RequestInit = {
    method: "POST",
    body: JSON.stringify({ email, password }),
  };
  return mobileOrLegacy<LoginResponse>(
    "/api/v1/auth/mobile/login",
    "/api/v1/auth/login",
    init,
  );
}

export function mfaVerifyRequest(
  challengeToken: string,
  code: string,
): Promise<LoginResponse> {
  const init: RequestInit = {
    method: "POST",
    body: JSON.stringify({ challengeToken, code }),
  };
  return mobileOrLegacy<LoginResponse>(
    "/api/v1/auth/mobile/mfa/verify",
    "/api/v1/auth/mfa/verify",
    init,
  );
}

export function refreshRequest(refreshToken: string | null): Promise<LoginResponse> {
  // Sem token explícito, o único caminho é o cookie HttpOnly do endpoint web.
  if (!refreshToken) {
    return apiFetch<LoginResponse>(
      "/api/v1/auth/refresh",
      {
        method: "POST",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      },
      publicRequest,
    );
  }

  return mobileOrLegacy<LoginResponse>(
    "/api/v1/auth/mobile/refresh",
    "/api/v1/auth/refresh",
    {
      method: "POST",
      headers: {
        "X-Refresh-Token": refreshToken,
        "X-Requested-With": "XMLHttpRequest",
      },
    },
  );
}

export function logoutRequest(refreshToken: string | null): Promise<void> {
  return apiFetch<void>(
    "/api/v1/auth/logout",
    {
      method: "POST",
      headers: refreshToken ? { "X-Refresh-Token": refreshToken } : undefined,
    },
    // Logout é público e não deve falhar por access token expirado.
    { auth: false, retryOn401: false },
  );
}

export function registerRequest(input: {
  name: string;
  email: string;
  password: string;
}): Promise<RegisterResponse> {
  return apiFetch<RegisterResponse>(
    "/api/v1/auth/register",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    publicRequest,
  );
}

export function verifyEmailRequest(token: string): Promise<MessageResponse> {
  return apiFetch<MessageResponse>(
    "/api/v1/auth/verify-email",
    {
      method: "POST",
      body: JSON.stringify({ token }),
    },
    publicRequest,
  );
}

export function resendVerificationRequest(email: string): Promise<MessageResponse> {
  return apiFetch<MessageResponse>(
    "/api/v1/auth/resend-verification",
    {
      method: "POST",
      body: JSON.stringify({ email }),
    },
    publicRequest,
  );
}

export function forgotPasswordRequest(email: string): Promise<MessageResponse> {
  return apiFetch<MessageResponse>(
    "/api/v1/auth/forgot-password",
    {
      method: "POST",
      body: JSON.stringify({ email }),
    },
    publicRequest,
  );
}

export function resetPasswordRequest(
  token: string,
  password: string,
): Promise<MessageResponse> {
  return apiFetch<MessageResponse>(
    "/api/v1/auth/reset-password",
    {
      method: "POST",
      body: JSON.stringify({ token, password }),
    },
    publicRequest,
  );
}
