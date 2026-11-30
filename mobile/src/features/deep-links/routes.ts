/**
 * Rotas aceitas em deep links. A lista é fechada para evitar open redirect e
 * navegação para caminhos internos arbitrários.
 */
const ALLOWED_PREFIXES = [
  "/aula/",
  "/modulo/",
  "/quiz/",
  "/biblioteca",
  "/entrar",
  "/cadastro",
  "/recuperar-senha",
  "/redefinir-senha",
  "/verificar-email",
  "/bitcoin",
  "/simulador",
  "/seguranca",
  "/progresso",
  "/aprender",
  "/perfil",
  "/notificacoes",
  "/metas",
  "/paper",
  "/renda-fixa",
  "/excluir-conta",
  "/comecar",
] as const;

/**
 * O site usa /app/...; o app usa as mesmas telas sem o prefixo /app. Os links
 * HTTPS canônicos apontam para o site para preservar o fallback web.
 */
function mapSitePath(pathname: string): string {
  if (pathname === "/app" || pathname === "/app/") return "/";
  if (pathname.startsWith("/app/aprender/aula/")) {
    return pathname.replace("/app/aprender/aula/", "/aula/");
  }
  if (pathname.startsWith("/app/aprender/modulo/")) {
    return pathname.replace("/app/aprender/modulo/", "/modulo/");
  }
  if (pathname.startsWith("/app/aprender/quiz/")) {
    return pathname.replace("/app/aprender/quiz/", "/quiz/");
  }
  if (pathname === "/app/aprender" || pathname === "/app/aprender/") return "/aprender";
  if (pathname.startsWith("/app/biblioteca")) {
    return pathname.replace("/app/biblioteca", "/biblioteca");
  }
  if (pathname === "/app/perfil" || pathname === "/app/perfil/") return "/perfil";
  if (pathname === "/app/progresso" || pathname === "/app/progresso/") return "/progresso";
  if (pathname === "/app/simulador" || pathname === "/app/simulador/") return "/simulador";
  if (pathname === "/app/metas" || pathname === "/app/metas/") return "/metas";
  if (pathname === "/app/paper" || pathname === "/app/paper/") return "/paper";
  if (pathname === "/app/renda-fixa" || pathname === "/app/renda-fixa/") return "/renda-fixa";
  if (pathname === "/app/excluir-conta" || pathname === "/app/excluir-conta/") return "/excluir-conta";
  if (pathname === "/app/mercado-financeiro" || pathname === "/app/mercado-financeiro/") return "/aprender";
  if (pathname === "/app/bitcoin" || pathname === "/app/bitcoin/") return "/bitcoin";
  return pathname;
}

export function isSafeInternalPath(path: string): boolean {
  if (path === "/") return true;
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  if (path.includes("://") || path.includes("\\")) return false;
  if (path.includes("/../") || path.endsWith("/..") || path.includes("/./")) return false;
  return ALLOWED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(prefix),
  );
}

function normalizeCustomScheme(raw: string): string | null {
  const withoutScheme = raw.slice("investfacil://".length);
  if (!withoutScheme) return "/";
  const path = withoutScheme.startsWith("/") ? withoutScheme : `/${withoutScheme}`;
  return path.replace(/^\/+/, "/");
}

/**
 * Converte uma URL recebida (custom scheme ou https) em um caminho interno.
 * Retorna null quando o host/caminho não pertence ao produto.
 */
export function parseIncomingUrl(raw: string, appLinkHosts: string[] = []): string | null {
  const value = raw.trim();
  if (!value) return null;

  if (value.startsWith("investfacil://")) {
    const path = normalizeCustomScheme(value);
    return path && isSafeInternalPath(path) ? path : null;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (appLinkHosts.length > 0 && !appLinkHosts.includes(url.hostname)) return null;

  const path = `${mapSitePath(url.pathname)}${url.search}`;
  return isSafeInternalPath(path) ? path : null;
}
