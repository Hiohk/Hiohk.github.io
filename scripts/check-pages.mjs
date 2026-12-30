import assert from "node:assert/strict";
import { preview } from "astro";
import { chromium } from "playwright-core";
import sharp from "sharp";

const server = await preview({ server: { host: "127.0.0.1", port: 4421 } });
const baseURL = `http://127.0.0.1:${server.port}`;
let browser;
try {
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  for (const [width, height] of [
    [390, 844],
    [1366, 768],
  ]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height },
      hasTouch: width < 700,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== baseURL || url.pathname.startsWith("/api/"))
        return route.abort();
      return route.continue();
    });
    async function capture(name) {
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${name}: overflow`,
      );
      for (const colorScheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme });
        await page.waitForSelector(
          `html[data-theme="${colorScheme === "dark" ? "night" : "day"}"]`,
        );
        const screenshot = await page.screenshot({
          path: `.astro/previews/${name}-${width}-${colorScheme}.png`,
          animations: "disabled",
        });
        if (name === "home" && colorScheme === "light") {
          // A failed WebGL portrait upload paints an opaque black rectangle.
          const pixels = await sharp(screenshot).greyscale().raw().toBuffer();
          assert.ok(
            pixels.filter((value) => value === 0).length < pixels.length * 0.01,
            "Black portrait texture",
          );
        }
      }
    }
    await page.goto("/");
    await page.waitForSelector(".orbit.ready");
    await capture("home");
    await page.getByRole("button", { name: "菜单", exact: true }).focus();
    await page.keyboard.press("Enter");
    await page.waitForSelector("#dock:focus-within");
    await page.keyboard.press("Escape");
    assert.ok(await page.locator("#menu:focus").count());
    await page.goto("/life/");
    await page.waitForSelector(".strip img");
    await page.waitForFunction(() =>
      [...document.querySelectorAll(".strip img")].every(
        (img) => img.naturalWidth > 0,
      ),
    );
    await capture("album");
    await page.click('[data-mode="gallery"]');
    await page.waitForSelector(".photo-surface");
    await page.focus(".gallery [aria-current]");
    const url = page.url();
    await page.keyboard.press("ArrowDown");
    await page.waitForURL((next) => next.href !== url);
    await page.click(".gallery [aria-current]");
    await page.waitForSelector(".viewer[open]");
    await page.keyboard.press("Escape");
    await page.goto("/writing/?q=临界阻尼");
    await page.waitForSelector("#results mark");
    await page.click('#results a[href="/writing/orbit/"]');
    await page.waitForSelector(".fold-code");
    assert.equal(
      await page.locator(".reader aside details").evaluate((node) => node.open),
      width > 780,
    );
    await capture("reader");
    await page.click(".experiment > button");
    await page.waitForSelector(".lab svg path");
    await page.click(".endnotes [data-catalog-return]");
    await page.waitForSelector("#results mark");
    assert.equal(await page.inputValue("#search"), "临界阻尼");
    await page.route("**/images/life/*-preview.webp", (route) => route.abort());
    await page.goto("/life/");
    await page.waitForFunction(() => {
      const photo = document.querySelector(".exposure img");
      return photo?.naturalWidth && photo.src.endsWith("-256.webp");
    });
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.stop();
}
