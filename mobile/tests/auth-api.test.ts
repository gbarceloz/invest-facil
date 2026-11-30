import { loginRequest, refreshRequest } from "@/services/api/auth";
import { clearAccessToken } from "@/services/auth/session-tokens";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const authBody = {
  accessToken: "access",
  expiresIn: 900,
  user: {
    id: "u1",
    name: "Aluno",
    email: "aluno@example.com",
    role: "USER",
    emailVerified: true,
    mfaEnabled: false,
    avatarUrl: null,
    createdAt: "2026-11-25T00:00:00Z",
  },
  mfaRequired: false,
  challengeToken: null,
  refreshToken: "refresh-1",
  message: null,
};

describe("auth api mobile endpoints", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    clearAccessToken();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("usa o login mobile dedicado", async () => {
    fetchMock.mockResolvedValue(jsonResponse(authBody));

    const result = await loginRequest("aluno@example.com", "senha123");

    expect(result.refreshToken).toBe("refresh-1");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8081/api/v1/auth/mobile/login");
    expect(init.credentials).toBe("include");
  });

  it("cai para o login legado quando o endpoint mobile não existe", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(
          { status: 404, code: "NOT_FOUND", message: "Não encontrado." },
          404,
        ),
      )
      .mockResolvedValueOnce(jsonResponse(authBody));

    const result = await loginRequest("aluno@example.com", "senha123");

    expect(result.accessToken).toBe("access");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((fetchMock.mock.calls[1] as [string])[0]).toBe(
      "http://localhost:8081/api/v1/auth/login",
    );
  });

  it("cai para o login legado quando backend antigo protege a rota mobile", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 401,
            code: "UNAUTHORIZED",
            message: "Autenticação necessária.",
          },
          401,
        ),
      )
      .mockResolvedValueOnce(jsonResponse(authBody));

    const result = await loginRequest("aluno@example.com", "senha123");

    expect(result.accessToken).toBe("access");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((fetchMock.mock.calls[1] as [string])[0]).toBe(
      "http://localhost:8081/api/v1/auth/login",
    );
  });

  it("renova com o endpoint mobile quando há refresh token", async () => {
    fetchMock.mockResolvedValue(jsonResponse(authBody));

    await refreshRequest("refresh-old");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(url).toBe("http://localhost:8081/api/v1/auth/mobile/refresh");
    expect(headers.get("X-Refresh-Token")).toBe("refresh-old");
  });

  it("usa o cookie no refresh quando não há token explícito", async () => {
    fetchMock.mockResolvedValue(jsonResponse(authBody));

    await refreshRequest(null);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(url).toBe("http://localhost:8081/api/v1/auth/refresh");
    expect(headers.get("X-Refresh-Token")).toBeNull();
    expect(headers.get("X-Requested-With")).toBe("XMLHttpRequest");
  });
});
