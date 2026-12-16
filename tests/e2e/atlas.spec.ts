import { expect, test, type Page } from "@playwright/test";

const FORM = "https://preview.mailerlite.io/forms/1669220/206930130626413906/share";

async function noHorizontalOverflow(page: Page) {
  const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(sw, `page wider than the viewport: ${page.url()}`).toBeLessThanOrEqual(iw + 1);
}
async function noMissingKeys(page: Page) {
  const text = await page.locator("body").innerText();
  expect(text).not.toMatch(/\b(nav|search|filters|module|planner|chk|pdf|common|status)\.[a-zA-Z]+\b/);
}

test.describe("language", () => {
  for (const [locale, header, lang] of [
    ["hu-HU", "hu-HU,hu;q=0.9", "hu"],
    ["en-US", "en-US,en;q=0.9", "en"],
    ["fr-FR", "fr-FR,fr;q=0.9", "en"],
  ] as const) {
    test(`first visit with ${header} opens /${lang}`, async ({ browser }) => {
      const ctx = await browser.newContext({ locale, extraHTTPHeaders: { "Accept-Language": header } });
      const page = await ctx.newPage();
      await page.goto("/");
      await expect(page).toHaveURL(new RegExp(`/${lang}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await ctx.close();
    });
  }

  test("manual choice survives reopening; a direct language link wins", async ({ browser }) => {
    const ctx = await browser.newContext({ locale: "en-US", extraHTTPHeaders: { "Accept-Language": "en-US" } });
    const page = await ctx.newPage();
    await page.goto("/en/modules/M005");
    await page.getByTestId("lang-switch").click();
    await expect(page).toHaveURL(/\/hu\/modules\/M005$/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/hu$/);
    await page.goto("/en/tasks");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await ctx.close();
  });

  test("hreflang alternates and translated title", async ({ page }) => {
    await page.goto("/hu/modules/M005");
    await expect(page).toHaveTitle(/BME280/);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/en\/modules\/M005$/);
    await expect(page.locator('link[rel="alternate"][hreflang="hu"]')).toHaveAttribute("href", /\/hu\/modules\/M005$/);
  });
});

test.describe("search", () => {
  for (const [lang, q] of [
    ["hu", "humidity"],
    ["en", "páratartalom"],
    ["hu", "paratartalom I2C"],
  ] as const) {
    test(`${lang}: “${q}” shows M005 once and not the BMP280`, async ({ page }) => {
      await page.goto(`/${lang}/modules?q=${encodeURIComponent(q)}`);
      const results = page.getByTestId("results");
      await expect(results.locator('[data-id="M005"]')).toHaveCount(1);
      await expect(results.locator('[data-id="M006"]')).toHaveCount(0);
      await noMissingKeys(page);
      await noHorizontalOverflow(page);
    });
  }

  test("reed switch / reed kontaktus → M022 first in both languages", async ({ page }) => {
    for (const [lang, q] of [["en", "reed switch"], ["hu", "reed kontaktus"]]) {
      await page.goto(`/${lang}/modules?q=${encodeURIComponent(q)}`);
      await expect(page.getByTestId("results").locator("li").first()).toHaveAttribute("data-id", "M022");
    }
  });

  for (const [lang, q] of [["hu", "Ülök az íróasztalnál, mégis lekapcsol a lámpa"], ["en", "The lights turn off while I sit at my desk"]])
  test(`${lang}: desk sentence ranks static presence first and shows the task`, async ({ page }) => {
    await page.goto(`/${lang}/modules?q=${encodeURIComponent(q)}`);
    await expect(page.getByTestId("task-banner")).toBeVisible();
    const cards = page.getByTestId("results").locator("li");
    for (let i = 0; i < 3; i++) await expect(cards.nth(i)).toHaveAttribute("data-q", /presence-static/);
  });

  test("filters live in the URL and survive the language switch", async ({ page }) => {
    await page.goto("/en/modules?q=humidity&bus=i2c&view=table&sort=name");
    await expect(page.getByTestId("results-table")).toBeVisible();
    await page.getByTestId("lang-switch").click();
    await expect(page).toHaveURL(/\/hu\/modules\?q=humidity&bus=i2c&view=table&sort=name/);
    await expect(page.getByTestId("results-table")).toBeVisible();
  });
});

test.describe("pages", () => {
  test("module page: section order, page-19 link, no missing keys", async ({ page }) => {
    for (const lang of ["en", "hu"]) {
      await page.goto(`/${lang}/modules/M005`);
      const ids = await page.locator("main section[id]").evaluateAll((els) => els.map((e) => e.id));
      expect(ids.slice(0, 6)).toEqual(["params", "wiring", "example", "troubleshooting", "alternatives", "sources"]);
      await expect(page.locator(`a[href="/${lang}/guide/19"]`).first()).toBeVisible();
      await noMissingKeys(page);
      await noHorizontalOverflow(page);
    }
  });

  test("PDF button opens the MailerLite form in a new tab (EN and HU)", async ({ page, context }) => {
    for (const [lang, label] of [["en", "Get both PDFs"], ["hu", "Kérem mindkét PDF-et"]]) {
      await page.goto(`/${lang}`);
      const btn = page.locator("main").getByTestId("pdf-button").first();
      await expect(btn).toContainText(label);
      await expect(btn).toHaveAttribute("href", FORM);
      await expect(btn).toHaveAttribute("target", "_blank");
      // the new tab requests the form (the form itself is not submitted)
      const [popup, req] = await Promise.all([
        context.waitForEvent("page"),
        context.waitForEvent("request", (r) => r.url().startsWith("https://preview.mailerlite.io/forms/1669220/")),
        btn.click(),
      ]);
      expect(req.url()).toBe(FORM);
      await expect(btn).toHaveAttribute("rel", /noopener/);
      await popup.close();
    }
  });

  test("no PDF file is linked, precached or served", async ({ page, request }) => {
    const manifest = await (await request.get("/precache.json")).text();
    expect(manifest).not.toMatch(/\.pdf/i);
    for (const p of ["/ESP32-HA.pdf", "/ESP32-HA-EN.pdf", "/local-pdf/hu"]) expect((await request.get(p)).status()).toBe(404);
    await page.goto("/hu/guide/19");
    expect(await page.locator('a[href$=".pdf"]').count()).toBe(0);
  });

  test("interactive pinout: selecting a pin highlights the table row and goes into the URL", async ({ page }) => {
    await page.goto("/en/boards/esp32-devkitc-v4");
    await page.locator('svg [data-pin="J3-9"]').click();
    await expect(page).toHaveURL(/pin=J3-9/);
    await expect(page.locator('tr[data-pin="J3-9"]')).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("pin-detail")).toContainText("GPIO18");
  });

  test("planner: I²C conflict, fix by second bus; C3 swap gives no YAML", async ({ page }) => {
    await page.goto("/en/planner?add=M005");
    await expect(page.locator('[data-module="M005"]')).toBeVisible();
    await page.goto("/en/planner?add=M006");
    const second = page.locator('[data-module="M006"]');
    await second.getByTestId("addr-select").selectOption("0x76");
    await expect(page.getByTestId("checks")).toContainText("0x76");
    await expect(page.getByTestId("yaml")).toHaveCount(0);
    await second.getByTestId("bus-select").selectOption("1");
    await expect(page.getByTestId("yaml")).toContainText("i2c_2");
    await page.getByTestId("board-select").selectOption("esp32-c3-devkitm-1");
    await expect(page.getByTestId("needs-check")).toBeVisible();
    await expect(page.getByTestId("yaml")).toHaveCount(0);
    await expect(page).toHaveURL(/board=esp32-c3-devkitm-1/);
  });

  test("compare URL reproduces the comparison", async ({ page }) => {
    await page.goto("/en/compare?ids=M001,M005&diff=1");
    await expect(page.getByTestId("compare-table").locator("thead th")).toHaveCount(3);
    await expect(page.getByTestId("only-diff")).toBeChecked();
    await page.getByTestId("lang-switch").click();
    await expect(page).toHaveURL(/\/hu\/compare\?ids=M001%2CM005&diff=1|\/hu\/compare\?ids=M001,M005&diff=1/);
    await expect(page.getByTestId("compare-table").locator("thead th")).toHaveCount(3);
  });

  test("main pages render at this viewport without overflow, both languages", async ({ page }) => {
    test.setTimeout(240_000);
    for (const lang of ["en", "hu"])
      for (const p of ["", "/tasks", "/boards", "/displays", "/displays/waveshare-esp32-s3-touch-lcd-7", "/mounting", "/choose?q=filament", "/modules", "/planner", "/esphome", "/troubleshooting", "/guide/19", "/guide/80", "/guide/130", "/about", "/projects/P02"]) {
        await page.goto(`/${lang}${p}`);
        await noHorizontalOverflow(page);
        await noMissingKeys(page);
      }
  });
});

test.describe("offline", () => {
  test("after the first sync: language switch, selection and page-19 link work offline; reopening works", async ({ browser }) => {
    const ctx = await browser.newContext({ serviceWorkers: "allow" });
    const page = await ctx.newPage();
    await page.goto("/hu/modules/M005");
    await page.getByTestId("fav-toggle").click();
    await page.getByTestId("note").fill("Garázs, 2. polc");
    // wait until the service worker controls the page and has synced every page
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true }));
    });
    await page.reload();
    await expect
      .poll(
        async () =>
          page.evaluate(async () => {
            const keys = await caches.keys();
            const pages = keys.find((k) => k.startsWith("atlas-pages-"));
            if (!pages) return false;
            const c = await caches.open(pages);
            return !!(await c.match("/en/modules/M005")) && !!(await c.match("/en/guide/19"));
          }),
        { timeout: 45_000 },
      )
      .toBe(true);

    await ctx.setOffline(true);
    await page.getByTestId("lang-switch").click();
    await expect(page).toHaveURL(/\/en\/modules\/M005/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("fav-toggle")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("note")).toHaveValue("Garázs, 2. polc");
    await expect(page.locator('a[href="/en/guide/19"]').first()).toBeVisible();
    await page.locator('a[href="/en/guide/19"]').first().click();
    await expect(page.getByTestId("guide-page")).toContainText("19");

    // offline search works from the cached catalog
    await page.goto("/en/modules?q=reed%20switch");
    await expect(page.getByTestId("results").locator("li").first()).toHaveAttribute("data-id", "M022");

    // reopen: a new tab on "/" while offline goes to the saved language
    const again = await ctx.newPage();
    await again.goto("/");
    await expect(again).toHaveURL(/\/(en|hu)$/);
    await ctx.close();
  });
});

test.describe("edition 2", () => {
  test("theme: dark by default, the switch persists the light theme", async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto("/en");
    await expect(page.getByTestId("theme-switch")).toHaveAttribute("data-theme-current", "dark");
    await page.getByTestId("theme-switch").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await ctx.close();
  });

  test("boards explorer: code search, filters in the URL survive the language switch", async ({ page }) => {
    await page.goto("/en/boards?q=POE2");
    await expect(page.getByTestId("hw-item").first()).toHaveAttribute("data-id", /poe2/);
    await page.goto("/en/boards?fam=esp32-c6&q=xiao");
    await expect(page.getByTestId("hw-item").first()).toBeVisible();
    await page.getByTestId("lang-switch").click();
    await expect(page).toHaveURL(/\/hu\/boards\?.*fam=esp32-c6/);
    await expect(page.getByTestId("hw-item").first()).toBeVisible();
  });

  test("displays: '5 col 1024x600' finds only D010; compare shows only differences", async ({ page }) => {
    await page.goto("/hu/displays?q=" + encodeURIComponent("5 col 1024x600"));
    await expect(page.getByTestId("hw-item")).toHaveCount(1);
    await page.goto("/en/displays?cmp=waveshare-esp32-s3-touch-lcd-7,waveshare-esp32-s3-touch-lcd-7b");
    await expect(page.getByTestId("hw-compare")).toBeVisible();
    await expect(page.getByTestId("hw-compare").locator("thead th")).toHaveCount(3);
  });

  test("mounting: default D012 pocket is 193.56 × 111.36 and labelled as a test piece", async ({ page }) => {
    await page.goto("/hu/mounting");
    await expect(page.getByTestId("mount-pocket")).toContainText(/193[.,]56/);
    await expect(page.getByTestId("mount-pocket")).toContainText(/111[.,]36/);
    await expect(page.getByTestId("doomester")).toHaveCount(4);
  });

  test("chooser: the six questions answer in both languages with validated YAML", async ({ page }) => {
    for (const [lang, q, id] of [
      ["hu", "7 colos érintős fali panel", "A1"],
      ["en", "battery powered sensor", "A2"],
      ["hu", "tartály vízszint", "A3"],
      ["en", "ethernet poe", "A4"],
      ["hu", "helyi hangasszisztens", "A5"],
      ["en", "filament humidity", "A6"],
    ] as const) {
      await page.goto(`/${lang}/choose?q=${encodeURIComponent(q)}`);
      const card = page.locator(`[data-testid="answer"][data-id="${id}"]`).first();
      await expect(card).toBeVisible();
      await expect(card.locator("pre")).toContainText("esphome:");
    }
  });

  test("guide: edition-2 page links its atlas codes", async ({ page }) => {
    await page.goto("/en/guide/80");
    await expect(page.getByTestId("guide-page")).toContainText("80");
    await page.goto("/hu/guide/67");
    await expect(page.getByTestId("guide-refs").getByRole("link", { name: "D001" })).toBeVisible();
  });
});
