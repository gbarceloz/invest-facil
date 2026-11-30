import {
  clamp,
  compactMoney,
  compactUsd,
  dateLong,
  dayCount,
  firstName,
  formatXp,
  initials,
  levelLabel,
  money,
  percent,
  plural,
  signedPercent,
  usd,
  zeroPad,
} from "@/utils/format";

describe("format", () => {
  it("formata moeda brasileira e dólar", () => {
    expect(money(1234.56)).toContain("R$");
    expect(money(1234.56)).toContain("1.234,56");
    expect(usd(1234.56)).toContain("$");
    expect(usd(1234.56)).toContain("1,234.56");
  });

  it("formata valores compactos", () => {
    expect(compactMoney(1_500_000)).toContain("R$");
    expect(compactUsd(1_500_000)).toContain("$");
  });

  it("formata percentuais com sinal", () => {
    expect(signedPercent(2.5)).toBe("+2,50%");
    expect(signedPercent(-1.25)).toBe("-1,25%");
    expect(signedPercent(0)).toBe("0,00%");
    expect(percent(42.345, 1)).toBe("42,3%");
  });

  it("pluraliza dias e textos", () => {
    expect(dayCount(1)).toBe("1 dia");
    expect(dayCount(3)).toBe("3 dias");
    expect(plural(1, "aula", "aulas")).toBe("1 aula");
  });

  it("formata XP", () => {
    expect(formatXp(1200)).toBe("1.200 XP");
    expect(formatXp(null)).toBe("0 XP");
  });

  it("extrai iniciais e primeiro nome", () => {
    expect(initials("Marina Lima")).toBe("ML");
    expect(initials("")).toBe("IF");
    expect(firstName("Marina Lima")).toBe("Marina");
    expect(firstName(null)).toBe("investidor");
  });

  it("normaliza nome de nível", () => {
    expect(levelLabel("curioso")).toBe("Curioso");
    expect(levelLabel("investidor atento")).toBe("Investidor Atento");
  });

  it("normaliza data longa em português", () => {
    const text = dateLong(new Date(2026, 10, 25, 12, 0, 0));
    expect(text.charAt(0)).toBe(text.charAt(0).toUpperCase());
    expect(text).toContain("25");
  });

  it("utilitários numéricos", () => {
    expect(clamp(150, 0, 100)).toBe(100);
    expect(clamp(-5, 0, 100)).toBe(0);
    expect(zeroPad(3)).toBe("03");
  });
});
