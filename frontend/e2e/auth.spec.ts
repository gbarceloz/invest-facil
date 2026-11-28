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
});
