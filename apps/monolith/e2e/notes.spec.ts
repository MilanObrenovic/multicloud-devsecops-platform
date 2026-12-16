import { expect, test } from "./fixtures";

const noteTitles = (page: import("@playwright/test").Page) =>
  page.getByRole("region", { name: "Notes" }).getByRole("listitem").locator('[data-slot="card-title"]');

test.describe("notes", () => {
  test("shows an empty state when there are no notes", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByText("No notes yet")).toBeVisible();
  });

  test("creates a note and shows it at the top of the list", async ({ page, createNote }) => {
    await createNote("Older note");
    await page.goto("/");

    await page.getByLabel("Title").fill("Groceries");
    await page.getByLabel("Content").fill("Milk, eggs, coffee");
    await page.getByRole("button", { name: "Add note" }).click();

    await expect(page.getByText("Note saved")).toBeVisible();
    await expect(noteTitles(page)).toHaveText(["Groceries", "Older note"]);
    await expect(page.getByLabel("Title")).toHaveValue("");
  });

  test("keeps notes after a reload", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Title").fill("Persistent");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(noteTitles(page)).toHaveText(["Persistent"]);

    await page.reload();

    await expect(noteTitles(page)).toHaveText(["Persistent"]);
  });

  test("shows validation errors next to the field", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Add note" }).click();

    await expect(page.getByText("Title is required.")).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveAttribute("aria-invalid", "true");
  });

  test("deletes a note only after confirmation", async ({ page, createNote }) => {
    await createNote("Keep me");
    await createNote("Delete me");
    await page.goto("/");

    await page.getByRole("button", { name: "Delete Delete me" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
    await expect(noteTitles(page)).toHaveText(["Delete me", "Keep me"]);

    await page.getByRole("button", { name: "Delete Delete me" }).click();
    const deleted = page.waitForResponse(
      (response) => response.request().method() === "DELETE" && response.url().includes("/api/v1/notes/"),
    );
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();

    // The list updates optimistically, before the server answers.
    await expect(noteTitles(page)).toHaveText(["Keep me"]);
    // Reloading before the DELETE completes would abort it, so wait for the server first.
    expect((await deleted).status()).toBe(204);
    await page.reload();
    await expect(noteTitles(page)).toHaveText(["Keep me"]);
  });

  test("restores a note when deleting fails on the server", async ({ page, createNote }) => {
    await createNote("Fragile");
    await page.route("**/api/v1/notes/*", (route) =>
      route.request().method() === "DELETE"
        ? route.fulfill({
            status: 500,
            contentType: "application/problem+json",
            body: JSON.stringify({ type: "about:blank", title: "Internal Server Error", status: 500, detail: "Simulated failure." }),
          })
        : route.fallback(),
    );
    await page.goto("/");

    await page.getByRole("button", { name: "Delete Fragile" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();

    await expect(page.getByText("Could not delete the note")).toBeVisible();
    await expect(noteTitles(page)).toHaveText(["Fragile"]);
  });

  test("completes a delete even when the page is reloaded immediately", async ({ page, createNote, request }) => {
    await createNote("Keep me");
    const note = await createNote("Delete me");
    // Hold the DELETE back, as on a slow network, so the reload happens before it is sent.
    await page.route("**/api/v1/notes/*", async (route) => {
      if (route.request().method() === "DELETE") await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.fallback();
    });
    await page.goto("/");

    await page.getByRole("button", { name: "Delete Delete me" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(noteTitles(page)).toHaveText(["Keep me"]);
    await page.reload();

    await expect.poll(async () => (await request.get(`/api/v1/notes/${note.id}`)).status()).toBe(404);
  });

  test("server-renders the first page without a client request", async ({ page, seedNotes }) => {
    await seedNotes(25);
    const listRequests: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "GET" && request.url().includes("/api/v1/notes")) listRequests.push(request.url());
    });

    const response = await page.goto("/");

    expect(await response?.text()).toContain("Seeded note 25");
    await expect(noteTitles(page)).toHaveCount(20);
    expect(listRequests).toEqual([]);
  });

  test("loads every note with infinite scroll, without duplicates", async ({ page, seedNotes }) => {
    await seedNotes(45);
    await page.goto("/");
    await expect(noteTitles(page)).toHaveCount(20);

    const end = page.getByText("You’ve reached the end.");
    while (!(await end.isVisible())) {
      await page.mouse.wheel(0, 4000);
      await page.waitForTimeout(150);
    }

    const titles = await noteTitles(page).allTextContents();
    expect(titles).toHaveLength(45);
    expect(new Set(titles).size).toBe(45);
    expect(titles[0]).toBe("Seeded note 45");
    expect(titles.at(-1)).toBe("Seeded note 01");
  });

  test.describe("in another time zone", () => {
    test.use({ timezoneId: "America/New_York", locale: "en-US" });

    test("shows timestamps in the viewer's local time", async ({ page, createNote }) => {
      const note = await createNote("Time zone check");
      await page.goto("/");

      const expected = new Date(note.updatedAt).toLocaleString("en-US", {
        timeZone: "America/New_York",
        dateStyle: "medium",
        timeStyle: "short",
      });
      await expect(page.locator("time").first()).toHaveText(expected);
    });
  });
});
