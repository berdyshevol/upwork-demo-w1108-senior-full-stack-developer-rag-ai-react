import { test, expect } from "@playwright/test";

test.describe("BYOK settings gate", () => {
  test("without a key, the AI hint is visible and Settings can save then clear a key", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByTestId("ai-hint")).toContainText(
      /choose a provider and paste your api key/i,
    );

    await page.getByTestId("settings-button").click();
    const dialog = page.getByTestId("settings-dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByTestId("settings-provider").selectOption("openai");
    await expect(dialog.getByTestId("settings-model")).toContainText("GPT-4o mini");
    await dialog.getByTestId("settings-apikey").fill("sk-test-demo-key");
    await dialog.getByTestId("settings-save").click();

    await expect(dialog).not.toBeVisible();
    await expect(page.getByTestId("fallback-banner")).not.toBeVisible();

    const stored = await page.evaluate(() => window.localStorage.getItem("byok"));
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored as string)).toMatchObject({
      provider: "openai",
      apiKey: "sk-test-demo-key",
    });

    await page.getByTestId("settings-button").click();
    await page.getByTestId("settings-clear").click();

    await expect(page.getByTestId("fallback-banner")).toBeVisible();
    const clearedStored = await page.evaluate(() => window.localStorage.getItem("byok"));
    expect(clearedStored).toBeNull();
  });

  test("with a key configured, chat responses flow through the AI code path instead of fallback", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "byok",
        JSON.stringify({ provider: "mock", apiKey: "test", model: "mock" }),
      );
    });

    await page.goto("/");
    await expect(page.getByTestId("fallback-banner")).not.toBeVisible();

    await page
      .getByTestId("sample-chip")
      .filter({ hasText: "What is your refund policy?" })
      .click();

    const assistantMessage = page.getByTestId("message-assistant").last();
    await expect(assistantMessage).toContainText(/refund/i, { timeout: 15_000 });
    await expect(assistantMessage.getByTestId("message-mode-badge")).toHaveText(/ai mode/i);
    await expect(assistantMessage.getByTestId("source-item").first()).toBeVisible();
  });

  test("edge case: an unrelated question still returns a graceful response, no crash", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByTestId("chat-input").fill("What's the weather like today?");
    await page.getByTestId("send-button").click();

    const assistantMessage = page.getByTestId("message-assistant").last();
    await expect(assistantMessage).toBeVisible();
    await expect(assistantMessage).not.toHaveText("", { timeout: 15_000 });

    const bodyText = await page.locator("body").innerText();
    expect(bodyText.trim().length).toBeGreaterThan(0);
  });
});
