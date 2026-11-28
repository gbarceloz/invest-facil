import { expect, test } from "@playwright/test";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=",
  "base64",
);

test.describe("Foto de perfil", () => {
  test("envia, troca e remove a foto", async ({ page }) => {
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const email = `avatar-e2e-${unique}@example.com`;
    const password = "Teste@123";

    const registered = await page.request.post("/api/v1/auth/register", {
      data: { name: "Avatar E2E", email, password },
    });
    expect(registered.ok()).toBeTruthy();

    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: /entrar/i }).last().click();
    await page.waitForURL("**/app", { timeout: 60000 });

    await page.goto("/app/perfil");
    await page.getByTestId("avatar-input").waitFor();

    await page.setInputFiles('[data-testid="avatar-input"]', {
      name: "avatar.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(page.getByText("Foto de perfil atualizada.")).toBeVisible({ timeout: 30000 });
    const first = page.locator('img[alt^="Foto de perfil"]').first();
    await expect(first).toBeVisible();
    const firstSrc = await first.getAttribute("src");
    expect(firstSrc).toContain("/avatar?v=");

    await page.setInputFiles('[data-testid="avatar-input"]', {
      name: "avatar-2.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(page.getByText("Foto de perfil atualizada.")).toBeVisible({ timeout: 30000 });
    await expect
      .poll(async () => page.locator('img[alt^="Foto de perfil"]').first().getAttribute("src"))
      .not.toBe(firstSrc);

    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: /Remover foto/i }).click();
    await expect(page.getByText("Foto de perfil removida.")).toBeVisible({ timeout: 30000 });
    await expect(page.locator('img[alt^="Foto de perfil"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Adicionar foto", exact: true })).toBeVisible();
  });
});
