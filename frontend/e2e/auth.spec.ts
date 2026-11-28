import { expect, test } from "@playwright/test";
import { createVerifiedUser, loginThroughUi } from "./helpers";

test.describe("Jornada A — login, dashboard e logout", () => {
  test("entra com conta criada pela API, acessa o painel e sai", async ({ page, request }) => {
    const credentials = await createVerifiedUser(request, "login-ui");

    await loginThroughUi(page, credentials);

    await page.goto("/app/perfil");
    await expect(page.getByRole("heading", { name: "Perfil", exact: true })).toBeVisible();
    await page.getByRole("button", { name: /^Sair$/ }).first().click();

    await expect(page).toHaveURL(/\/(entrar)?(\?|$)/);
    await expect(page.getByRole("button", { name: /^Entrar/ })).toBeVisible();
  });

  test("login sem conta é negado e direciona ao cadastro", async ({ page }) => {
    const missingEmail = `sem-conta-${Date.now()}@example.com`;

    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(missingEmail);
    await page.getByLabel("Senha", { exact: true }).fill("Teste@123");
    await page.getByRole("button", { name: /^Entrar/ }).click();

    await expect(page.getByText("Conta não encontrada")).toBeVisible();
    await expect(page.getByText(missingEmail)).toBeVisible();
    await expect(page.getByRole("link", { name: /Criar minha conta/ })).toHaveAttribute(
      "href",
      `/comecar?email=${encodeURIComponent(missingEmail)}`,
    );
    await expect(page).toHaveURL(/\/entrar$/);
  });

  test("avisa quando o servidor está acordando", async ({ page }) => {
    await page.route("**/api/v1/auth/login", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 6_500));
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          code: "UNAUTHORIZED",
          message: "E-mail ou senha inválidos.",
        }),
      });
    });

    const warmup = page.waitForRequest("**/api/v1/content/categories");
    await page.goto("/entrar");
    await warmup;

    await page.getByLabel("E-mail").fill("qa.auth@investfacil-qa.com");
    await page.getByLabel("Senha", { exact: true }).fill("Teste@123");
    await page.getByRole("button", { name: /^Entrar/ }).click();

    await expect(page.getByText(/Acordando o servidor/)).toBeVisible({ timeout: 10_000 });
  });

  test("dashboard carrega o plano antes de decidir se o onboarding existe", async ({ page, request }) => {
    const credentials = await createVerifiedUser(request, "dashboard-loading");
    await loginThroughUi(page, credentials);

    await page.route("**/api/v1/onboarding/me", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 5_000));
      await route.continue();
    });

    await page.goto("/app");
    await expect(page.getByText("Carregando seu plano")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Vamos montar seu plano")).toHaveCount(0);
  });
});
