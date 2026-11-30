import { isSafeInternalPath } from "./routes";

let pendingRoute: string | null = null;

/**
 * Guarda o destino de um deep link que chegou sem sessão. O login consome esse
 * valor depois da autenticação, em vez de sempre cair no dashboard.
 */
export function rememberPendingRoute(path: string | null | undefined): void {
  if (!path || !isSafeInternalPath(path)) return;
  pendingRoute = path;
}

export function peekPendingRoute(): string | null {
  return pendingRoute;
}

export function consumePendingRoute(): string | null {
  const value = pendingRoute;
  pendingRoute = null;
  return value;
}

export function clearPendingRoute(): void {
  pendingRoute = null;
}
