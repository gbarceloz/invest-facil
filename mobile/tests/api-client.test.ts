import {
  api,
  ApiError,
  apiFetch,
  setRefreshHandler,
} from "@/services/api/client";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from "@/services/auth/session-tokens";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function emptyResponse(status = 204): Response {
  return new Response(null, { status });
}

describe("api client", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    clearAccessToken();
    setRefreshHandler(null);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("envia autenticaÃ§Ã£o e cabeÃ§alhos padrÃ£o", async () => {
    setAccessToken("token-123");
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));

    const result = await api.get<{ ok: boolean }>("/api/v1/progress/summary");

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(url).toBe("http://localhost:8081/api/v1/progress/summary");
    expect(headers.get("Authorization")).toBe("Bearer token-123");
    expect(headers.get("Accept")).toBe("application/json");
    expect(headers.get("X-Requested-With")).toBe("XMLHttpRequest");
  });

  it("envia corpo JSON em DELETE de exclusão de conta", async () => {
    fetchMock.mockResolvedValue(emptyResponse());

    await api.delete("/api/v1/users/me", {
      password: "Teste@123",
      confirmation: "EXCLUIR",
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("DELETE");
    expect(JSON.parse(String(init.body))).toEqual({
      password: "Teste@123",
      confirmation: "EXCLUIR",
    });
  });

  it("renova a sessÃ£o e repete a requisiÃ§Ã£o uma vez em 401", async () => {
    setAccessToken("token-antigo");

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(
          { status: 401, code: "UNAUTHORIZED", message: "SessÃ£o expirada." },
          401,
        ),
      )
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const refresh = jest.fn(async () => {
      setAccessToken("token-novo");
      return "token-novo";
    });
    setRefreshHandler(refresh);

    const result = await api.get<{ ok: boolean }>("/api/v1/users/me");

    expect(result).toEqual({ ok: true });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const secondHeaders = (fetchMock.mock.calls[1] as [string, RequestInit])[1]
      .headers as Headers;
    expect(secondHeaders.get("Authorization")).toBe("Bearer token-novo");
  });

  it("nÃ£o tenta renovar quando o refresh falha", async () => {
    setAccessToken("token-antigo");

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(
          { status: 401, code: "UNAUTHORIZED", message: "SessÃ£o expirada." },
          401,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          { status: 401, code: "UNAUTHORIZED", message: "SessÃ£o expirada." },
          401,
        ),
      );

    setRefreshHandler(jest.fn(async () => null));

    await expect(api.get("/api/v1/users/me")).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("converte o envelope de erro em ApiError", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          status: 409,
          code: "EMAIL_ALREADY_EXISTS",
          message: "E-mail jÃ¡ cadastrado.",
          details: { email: "duplicado" },
        },
        409,
      ),
    );

    await expect(
      api.post("/api/v1/auth/register", { email: "a@b.com" }),
    ).rejects.toEqual(
      expect.objectContaining({
        name: "ApiError",
        status: 409,
        code: "EMAIL_ALREADY_EXISTS",
        message: "E-mail jÃ¡ cadastrado.",
        details: { email: "duplicado" },
      }),
    );
  });

  it("trata falha de rede sem vazar detalhe tÃ©cnico", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    await expect(api.get("/api/v1/bitcoin/market")).rejects.toEqual(
      expect.objectContaining({
        status: 0,
        code: "NETWORK_ERROR",
      }),
    );
  });

  it("retorna undefined em 204", async () => {
    fetchMock.mockResolvedValue(emptyResponse());

    await expect(api.delete<void>("/api/v1/auth/sessions/1")).resolves.toBeUndefined();
  });

  it("mantÃ©m ApiError como Error", () => {
    const error = new ApiError(400, "BAD_REQUEST", "Dados invÃ¡lidos.");
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("ApiError");
  });

  it("nÃ£o envia Authorization quando auth=false", async () => {
    setAccessToken("token-123");
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));

    await apiFetch("/api/v1/auth/login", { method: "POST", body: "{}" }, { auth: false });

    const headers = (fetchMock.mock.calls[0] as [string, RequestInit])[1]
      .headers as Headers;
    expect(headers.get("Authorization")).toBeNull();
    expect(getAccessToken()).toBe("token-123");
  });
});

