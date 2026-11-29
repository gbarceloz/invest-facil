import { parseIncomingUrl } from "@/features/deep-links/routes";

/**
 * Converte links HTTPS do site (/app/aprender/aula/...) e o custom scheme em
 * rotas internas antes de o Expo Router resolver a navegação. Sem isso, um
 * App Link válido cairia em +not-found e o fallback pós-login não seria usado.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  if (!path) return "/";
  const candidate = /^https?:\/\//i.test(path) ? path : `https://app.invalid${path}`;
  return parseIncomingUrl(candidate, []) ?? "/+not-found";
}
