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
    let audioRequests = 0;
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.startsWith("/audio/"))
        audioRequests++;
    });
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
    await page.click("#site-music");
    assert.equal(audioRequests, 0);
    await page.click("#music-panel .play");
    await page.waitForFunction(
      () => document.querySelector("audio").currentTime > 0,
    );
    await page.evaluate(() => {
      window.track = document.querySelector("audio");
      window.pauses = 0;
      window.track.addEventListener("pause", () => window.pauses++);
    });
    await page.keyboard.press("Escape");
    assert.ok(await page.locator("#site-music:focus").count());
    async function dock(path) {
      await page.click("#menu");
      await page.click(`#dock a[href="${path}"]`);
      await page.waitForURL(path);
    }
    let last = 0;
    async function continuous() {
      await page.waitForFunction(
        (time) => window.track?.currentTime > time,
        last,
      );
      last = await page.evaluate(() => {
        const nodes = document.querySelectorAll("audio");
        if (nodes.length !== 1 || nodes[0] !== window.track || window.pauses)
          throw Error("Audio replaced, duplicated or interrupted");
        return window.track.currentTime;
      });
    }
    await dock("/writing/");
    await continuous();
    await page.fill("#search", "临界阻尼");
    await page.click('#results a[href="/writing/orbit/"]');
    await page.waitForSelector(".fold-code");
    assert.equal(
      await page
        .locator("[data-catalog-return]")
        .first()
        .evaluate((link) => new URL(link.href).searchParams.get("q")),
      "临界阻尼",
    );
    await continuous();
    await dock("/life/");
    await continuous();
    await dock("/about/");
    await continuous();
    const github = page.locator("header [data-github]");
    const box = await github.boundingBox();
    assert.ok(box.height >= 44 && box.width >= 44);
    assert.equal(await github.locator("span").isVisible(), width > 800);
    await page.click(".brand");
    await page.waitForSelector(".orbit.ready");
    await continuous();
    await page.goBack();
    await page.waitForSelector(".about");
    await continuous();
    await page.goForward();
    await page.waitForSelector(".orbit.ready");
    await continuous();
    await page.click("#site-music");
    await page.click('#music-panel a[href="/music/"]');
    await page.waitForSelector("#music-space .play");
    await continuous();
    assert.equal(await page.locator("#song-list li").count(), 5);
    assert.equal(await page.locator("[data-skip]:visible").count(), 2);
    await page.click("#music-return");
    await page.waitForSelector(".orbit.ready");
    await continuous();
    await page.click("#site-music");
    await page.click("#music-panel .play");
    await page.waitForFunction(() => window.track.paused);
    const paused = await page.evaluate(() => window.track.currentTime);
    await dock("/guestbook/");
    await page.click(".pile");
    await page.waitForSelector(".read-mail[open]");
    await page.keyboard.press("Escape");
    await dock("/writing/");
    await page.fill("#search", "临界阻尼");
    await page.waitForSelector("#results mark");
    assert.equal(await page.evaluate(() => window.track.currentTime), paused);
    await page.click("#site-music");
    await page.locator("#music-panel input").first().press("PageUp");
    await page.locator("#music-panel input").last().press("End");
    await page.click(".volume button:first-child");
    await page.waitForFunction(
      () => window.track.muted && window.track.currentTime > 1,
    );
    const saved = await page.evaluate(() => window.track.currentTime);
    const beforeReload = audioRequests;
    await page.reload();
    await page.click("#site-music");
    assert.equal(audioRequests, beforeReload);
    assert.ok(
      await page
        .locator("audio")
        .evaluate((a) => a.paused && a.muted && a.volume === 1),
    );
    await page.route("**/audio/glimmer.mp3", (route) => route.abort(), {
      times: 1,
    });
    await page.click("#music-panel .play");
    await page.waitForSelector(".play[data-error]");
    await page.click("#music-panel .play");
    await page.waitForFunction(
      (time) => document.querySelector("audio").currentTime >= time,
      saved,
    );
    await page.click(".brand");
    await page.waitForSelector(".orbit.ready");
    await page.locator("[data-open]").first().dispatchEvent("click");
    await page.waitForSelector(".orbit dialog[open]");
    await page.keyboard.press("Escape");
    await page.waitForSelector(".orbit dialog[open]", { state: "hidden" });
    await page.goto("/music/");
    await page.click(".favorite");
    await page.reload();
    await page.waitForSelector('.favorite[aria-pressed="true"]');
    await page.click(".play");
    await page.waitForFunction(
      () => document.querySelector("audio").currentTime > 0,
    );
    await page.evaluate(() => {
      window.track = document.querySelector("audio");
      window.track.currentTime = 10;
    });
    for (const [id, title] of [
      ["morning-dust", "晨光微尘"],
      ["paper-rain", "雨落纸页"],
      ["blue-window", "蓝调窗口"],
      ["zero-orbit", "失重轨道"],
    ]) {
      await page.click('[data-skip="1"]');
      await page.waitForFunction(
        (name) =>
          window.track.currentSrc.endsWith(`/audio/${name}.mp3`) &&
          window.track.duration > 90 &&
          window.track.currentTime > 0,
        id,
      );
      assert.equal(await page.locator(".song strong").textContent(), title);
    }
    await page.evaluate(() => (window.track.currentTime = 8));
    await dock("/about/");
    assert.ok(
      await page.evaluate(
        () =>
          window.track === document.querySelector("audio") &&
          !window.track.paused &&
          window.track.currentTime >= 8,
      ),
    );
    const previousRequests = audioRequests;
    await page.reload();
    await page.click("#site-music");
    assert.equal(audioRequests, previousRequests);
    assert.equal(await page.locator(".song strong").textContent(), "失重轨道");
    await page.click("#music-panel a");
    await page.waitForSelector("#song-list li");
    await page.evaluate(() => (window.track = document.querySelector("audio")));
    const files = page.locator('#music-space input[type="file"]');
    await files.first().setInputFiles("public/audio/glimmer.mp3");
    await files.first().setInputFiles("public/audio/glimmer.mp3");
    assert.equal(await page.locator("#song-list li").count(), 6);
    await page.click('[data-skip="1"]');
    await page.waitForFunction(
      () =>
        window.track.currentSrc.startsWith("blob:") &&
        window.track.currentTime > 0,
    );
    await page.click('[data-view="stars"]');
    assert.equal(await page.locator("#song-list li").count(), 1);
    await page.click(".favorite");
    assert.equal(await page.locator("#song-list li").count(), 2);
    await page.click('[data-view="lyrics"]');
    await page.waitForSelector("#music-empty");
    await files.last().setInputFiles({
      name: "markers.lrc",
      mimeType: "text/plain",
      buffer: Buffer.from("[00:00.00]0\n[00:12.50]1"),
    });
    const line = page.locator("#lyric-lines [aria-current]");
    assert.equal(await line.textContent(), "0");
    await page.evaluate(() => (window.track.currentTime = 14));
    await page.waitForFunction(
      () =>
        document.querySelector("#lyric-lines [aria-current]")?.textContent ===
        "1",
    );
    await dock("/about/");
    await page.click("#site-music");
    assert.ok(
      await page.evaluate(
        () =>
          window.track === document.querySelector("audio") &&
          !window.track.paused &&
          window.track.currentTime >= 14,
      ),
    );
    await page.click('[data-skip="1"]');
    await page.waitForFunction(
      () =>
        window.track.currentSrc.endsWith("/glimmer.mp3") &&
        window.track.currentTime >= 10,
    );
    await page.click("#music-panel a");
    await page.waitForSelector("#song-list .remove:visible");
    await page.click("#song-list .remove:visible");
    assert.equal(await page.locator("#song-list li").count(), 5);
    assert.ok(
      await page.evaluate(() => !window.track.loop && !window.track.paused),
    );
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
