import { parseIncomingUrl } from "@/features/deep-links/routes";

/**
 * Converte links HTTPS do site (/app/aprender/aula/...) e o custom scheme em
 * rotas internas antes de o Expo Router resolver a navegação. Sem isso, um
 * App Link válido cairia em +not-found e o fallback pós-login não seria usado.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  if (!path) return "/";
  // O Expo Router entrega a URL completa (investfacil://... ou https://...).
  // Tentar o valor cru primeiro preserva o esquema custom; caminhos internos
  // sem esquema são tratados pelo fallback abaixo.
  const direct = parseIncomingUrl(path, []);
  if (direct) return direct;
  const candidate = /^https?:\/\//i.test(path) ? path : `https://app.invalid${path}`;
  return parseIncomingUrl(candidate, []) ?? "/+not-found";
}
