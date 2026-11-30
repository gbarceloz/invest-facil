import {
  isSafeInternalPath,
  parseIncomingUrl,
} from "@/features/deep-links/routes";
import { redirectSystemPath } from "@/app/+native-intent";

describe("deep links", () => {
  it("maps the custom scheme to internal routes", () => {
    expect(parseIncomingUrl("investfacil://aula/reserva-de-emergencia")).toBe(
      "/aula/reserva-de-emergencia",
    );
    expect(parseIncomingUrl("investfacil://modulo/primeiros-passos")).toBe(
      "/modulo/primeiros-passos",
    );
    expect(parseIncomingUrl("investfacil://biblioteca/ipca")).toBe("/biblioteca/ipca");
    expect(parseIncomingUrl("investfacil://metas")).toBe("/metas");
    expect(parseIncomingUrl("investfacil://paper")).toBe("/paper");
    expect(parseIncomingUrl("investfacil://renda-fixa")).toBe("/renda-fixa");
    expect(parseIncomingUrl("investfacil://excluir-conta")).toBe("/excluir-conta");
  });

  it("preserves token query parameters for auth flows", () => {
    expect(parseIncomingUrl("investfacil://redefinir-senha?token=abc")).toBe(
      "/redefinir-senha?token=abc",
    );
  });

  it("accepts only known https App Link hosts", () => {
    expect(
      parseIncomingUrl("https://app.investfacil.com/app/aprender/aula/ipca", [
        "app.investfacil.com",
      ]),
    ).toBe("/aula/ipca");
    expect(
      parseIncomingUrl("https://app.investfacil.com/app/biblioteca", [
        "app.investfacil.com",
      ]),
    ).toBe("/biblioteca");
    expect(
      parseIncomingUrl("https://evil.example/aula/ipca", ["app.investfacil.com"]),
    ).toBeNull();
    expect(parseIncomingUrl("http://app.investfacil.com/aula/ipca", [])).toBeNull();
  });

  it("maps site App Link paths before Expo Router resolves them", () => {
    expect(
      redirectSystemPath({ path: "/app/aprender/aula/ipca", initial: true }),
    ).toBe("/aula/ipca");
    expect(
      redirectSystemPath({ path: "/app/biblioteca/ipca", initial: true }),
    ).toBe("/biblioteca/ipca");
    expect(redirectSystemPath({ path: "/app/metas", initial: true })).toBe("/metas");
    expect(redirectSystemPath({ path: "/app/paper", initial: true })).toBe("/paper");
    expect(redirectSystemPath({ path: "/app/renda-fixa", initial: true })).toBe(
      "/renda-fixa",
    );
    expect(redirectSystemPath({ path: "/entrar", initial: false })).toBe("/entrar");
    expect(redirectSystemPath({ path: "/comecar", initial: true })).toBe("/comecar");
    expect(redirectSystemPath({ path: "/admin", initial: true })).toBe("/+not-found");
  });

  it("maps full custom-scheme and HTTPS URLs from Expo Router", () => {
    expect(redirectSystemPath({ path: "investfacil://metas", initial: true })).toBe(
      "/metas",
    );
    expect(
      redirectSystemPath({ path: "investfacil://aula/ipca", initial: false }),
    ).toBe("/aula/ipca");
    expect(
      redirectSystemPath({
        path: "https://invest-facil-beige.vercel.app/app/paper",
        initial: true,
      }),
    ).toBe("/paper");
    expect(
      redirectSystemPath({
        path: "https://invest-facil-beige.vercel.app/app/renda-fixa",
        initial: true,
      }),
    ).toBe("/renda-fixa");
    expect(
      redirectSystemPath({ path: "investfacil://admin/segredo", initial: true }),
    ).toBe("/+not-found");
  });

  it("rejects open redirects and unknown paths", () => {
    expect(parseIncomingUrl("investfacil://https://evil.example")).toBeNull();
    expect(parseIncomingUrl("investfacil://admin/segredo")).toBeNull();
    expect(isSafeInternalPath("//evil.example")).toBe(false);
    expect(isSafeInternalPath("/aula/../admin")).toBe(false);
  });
});
