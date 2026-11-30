import type { ApiErrorBody } from "@/types/api";
import { apiUrl } from "@/utils/env";
import { getAccessToken } from "@/services/auth/session-tokens";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string> | null;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string> | null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type RefreshHandler = () => Promise<string | null>;

let refreshHandler: RefreshHandler | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export function setRefreshHandler(handler: RefreshHandler | null): void {
  refreshHandler = handler;
}

function waitForRefresh(): Promise<string | null> {
  if (!refreshHandler) return Promise.resolve(null);
  if (!refreshInFlight) {
    refreshInFlight = refreshHandler().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function parseBody<T>(response: Response): Promise<T | undefined> {
  if (response.status === 204) return undefined;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    const text = await response.text();
    return (text ? text : undefined) as T | undefined;
  }
  return (await response.json()) as T;
}

export interface ApiRequestOptions {
  /** Envia Authorization quando existe access token. Padrão: true. */
  auth?: boolean;
  /** Tenta renovar a sessão e repetir a requisição em 401. Padrão: true. */
  retryOn401?: boolean;
  /** Tempo máximo da requisição em ms. Padrão: 20s. */
  timeoutMs?: number;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  options: ApiRequestOptions = {},
): Promise<T> {
  const { auth = true, retryOn401 = true, timeoutMs = 20_000 } = options;

  const headers = new Headers(init.headers);
  if (init.body && typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");
  headers.set("X-Requested-With", "XMLHttpRequest");

  if (auth) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...init,
      headers,
      // Nativo: o cookie jar da plataforma pode persistir o refresh HttpOnly.
      // Web: necessário para o fluxo de cookie first-party.
      credentials: "include",
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError(0, "TIMEOUT", "A conexão demorou demais. Tente novamente.");
    }
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Não foi possível conectar. Verifique sua internet e tente novamente.",
    );
  } finally {
    clearTimeout(timeout);
  }

  const isAuthCall =
    path.includes("/auth/login") ||
    path.includes("/auth/refresh") ||
    path.includes("/auth/mfa/verify");

  if (response.status === 401 && retryOn401 && !isAuthCall && auth) {
    const renewed = await waitForRefresh();
    if (renewed) {
      return apiFetch<T>(path, init, { ...options, retryOn401: false });
    }
  }

  const body = await parseBody<T | ApiErrorBody>(response);

  if (!response.ok) {
    const errorBody = body as ApiErrorBody | undefined;
    throw new ApiError(
      response.status,
      errorBody?.code ?? "ERROR",
      errorBody?.message ?? "Não foi possível concluir a solicitação.",
      errorBody?.details,
    );
  }

  return body as T;
}

export const api = {
  get: <T>(path: string, options?: ApiRequestOptions) => apiFetch<T>(path, {}, options),
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiFetch<T>(
      path,
      {
        method: "POST",
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      options,
    ),
  postForm: <T>(path: string, form: FormData, options?: ApiRequestOptions) =>
    apiFetch<T>(path, { method: "POST", body: form }, options),
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiFetch<T>(
      path,
      {
        method: "PATCH",
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      options,
    ),
  put: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiFetch<T>(
      path,
      {
        method: "PUT",
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      options,
    ),
  delete: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiFetch<T>(
      path,
      {
        method: "DELETE",
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      },
      options,
    ),
};
