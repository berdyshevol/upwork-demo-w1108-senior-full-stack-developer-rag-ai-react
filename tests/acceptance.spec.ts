import { test, expect } from "@playwright/test";

test.describe("KnowledgeChat acceptance criteria", () => {
  test("AC1 (FR2, FR3, FR4): clicking a sample question streams a grounded answer with a cited source", async ({
    page,
  }) => {
    await page.goto("/");

    await page
      .getByTestId("sample-chip")
      .filter({ hasText: "What is your refund policy?" })
      .click();

    const assistantMessage = page.getByTestId("message-assistant").last();
    await expect(assistantMessage).toBeVisible();
    await expect(assistantMessage).toContainText(/refund/i, { timeout: 15_000 });

    const sources = assistantMessage.getByTestId("source-item");
    await expect(sources.first()).toBeVisible();
    await expect(sources.first()).toContainText(/refund/i);
  });

  test("AC2 (FR5): a follow-up question is answered using prior conversation context", async ({
    page,
  }) => {
    await page.goto("/");

    await page
      .getByTestId("sample-chip")
      .filter({ hasText: "What is your refund policy?" })
      .click();
    await expect(page.getByTestId("message-assistant").last()).toContainText(/refund/i, {
      timeout: 15_000,
    });

    await page.getByTestId("chat-input").fill("And how long does it take?");
    await page.getByTestId("send-button").click();

    const followUp = page.getByTestId("message-assistant").last();
    await expect(followUp).toContainText(/business day|5-7|days/i, { timeout: 15_000 });

    const sources = followUp.getByTestId("source-item");
    await expect(sources.first()).toBeVisible();
    await expect(followUp.getByTestId("message-sources")).toContainText(/processing|timing|day/i);
  });

  test("AC3 (FR1): layout stays usable at mobile (375px) and desktop widths", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");

    await expect(page.getByTestId("chat-input")).toBeVisible();
    await expect(page.getByTestId("send-button")).toBeVisible();
    await expect(page.getByTestId("sample-chips")).toBeVisible();

    const mobileScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(mobileScrollWidth).toBeLessThanOrEqual(376);

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.getByTestId("chat-input")).toBeVisible();
    await expect(page.getByTestId("send-button")).toBeVisible();
    await expect(page.getByTestId("sample-chips")).toBeVisible();

    const desktopScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(desktopScrollWidth).toBeLessThanOrEqual(1440);
  });

  test("AC4 (FR7): fallback mode answers gracefully without an LLM key, no crash", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByTestId("fallback-banner")).toBeVisible();
    await expect(page.getByTestId("ai-hint")).toContainText(/fallback mode/i);

    await page
      .getByTestId("sample-chip")
      .filter({ hasText: "Is my data secure with Acme SaaS?" })
      .click();

    const assistantMessage = page.getByTestId("message-assistant").last();
    await expect(assistantMessage).toBeVisible();
    await expect(assistantMessage).toContainText(/secur/i, { timeout: 15_000 });
    await expect(assistantMessage.getByTestId("message-mode-badge")).toHaveText(/fallback mode/i);
    await expect(assistantMessage.getByTestId("source-item").first()).toBeVisible();

    // The page must remain a real, populated document — not a blank crash screen.
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.trim().length).toBeGreaterThan(0);
  });

  test("AC5 (FR2): the LLM is only ever reached through /api/chat, never directly from the browser", async ({
    page,
  }) => {
    const externalLlmRequests: string[] = [];
    let sawChatApiRequest = false;

    page.on("request", (request) => {
      const url = request.url();
      if (/api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis\.com/.test(url)) {
        externalLlmRequests.push(url);
      }
      if (url.includes("/api/chat")) {
        sawChatApiRequest = true;
      }
    });

    await page.goto("/");
    await page
      .getByTestId("sample-chip")
      .filter({ hasText: "How much does Acme SaaS cost?" })
      .click();
    await expect(page.getByTestId("message-assistant").last()).toContainText(/\$|plan/i, {
      timeout: 15_000,
    });

    expect(externalLlmRequests).toEqual([]);
    expect(sawChatApiRequest).toBe(true);
  });
});
