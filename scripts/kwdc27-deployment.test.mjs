import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import config from "../next.config.js";
import { entry2027 } from "../utils/locale2027.mjs";

const output = new URL("../build/kwdc27/", import.meta.url);
const read = path => readFileSync(new URL(path, output), "utf8");

test("changing the default year never replaces explicit archive links", () => {
  for (const year of [undefined, "2025", "2027"]) {
    for (const path of ["/2024/", "/ko/2025/", "/en/2025/speaker/1/", "/2025/timetable/", "/en/2027/", "/20270/"]) {
      assert.equal(entry2027(path, year, "ko", "en"), null);
    }
    assert.equal(entry2027("/2027", year, "ko", "en"), "/ko/2027/");
    assert.equal(entry2027("/2027/", year, null, "en-US"), "/en/2027/");
    for (const path of ["/", "/ko", "/en/"]) {
      const expected = path === "/en/" ? "/en/2027/" : "/ko/2027/";
      assert.equal(entry2027(path, year, "ko", "en"), year === "2027" ? expected : null);
    }
  }
});

test("the existing Next app serves 2027 locally without an external rewrite", async () => {
  assert.equal(config.rewrites, undefined);
  assert.equal(config.trailingSlash, true);
  const redirects = await config.redirects();
  assert.ok(redirects.some(rule => rule.source === "/2025/speaker"));
  assert.ok(redirects.every(rule => !rule.source.includes("2027")));
  assert.ok(existsSync(new URL("../app/[lng]/2027/route.ts", import.meta.url)));
});

test("static entry preserves query and anchor with cookie, browser and fallback languages", () => {
  const script = read("2027/index.html").match(/<script>([\s\S]+?)<\/script>/)[1];
  for (const [cookie, languages, expected] of [["i18next=en", ["ko"], "en"], ["", ["ja", "ko-KR"], "ko"], ["", ["ja"], "en"]]) {
    let redirect;
    runInNewContext(script, {
      document: { cookie }, navigator: { languages },
      location: { search: "?session=hands-on", hash: "#speakers", replace: path => redirect = path },
    });
    assert.equal(redirect, "/" + expected + "/2027/?session=hands-on#speakers");
  }
});

test("bundle contains only year-specific paths and complete localized pages", () => {
  for (const file of readdirSync(output, { recursive: true, withFileTypes: true })) {
    if (file.isDirectory()) continue;
    const path = (file.parentPath + "/" + file.name).slice(output.pathname.length);
    assert.match(path, /^(?:(?:ko\/|en\/)?2027\/index\.html|assets\/2027\/[^/]+)$/);
  }
  for (const lang of ["ko", "en"]) {
    const html = read(lang + "/2027/index.html");
    assert.ok(html.includes('href="https://kwdc.dev/' + lang + '/2027/"'));
    assert.ok(html.includes("https://forms.gle/9ZfjMJCokSpfXiuP8"));
    assert.ok(html.includes(lang === "ko" ? "르타" : "Rta"));
    const content = html + read("assets/2027/landing.css");
    for (const [, asset] of content.matchAll(/\/(assets\/2027\/[\w.-]+)/g)) {
      assert.ok(existsSync(new URL(asset, output)), asset);
    }
  }
});

test("each locale preloads the CSS hero for exactly one viewport range", () => {
  const css = read("assets/2027/landing.css");
  for (const lang of ["ko", "en"]) {
    const html = read(lang + "/2027/index.html");
    const links = html.match(/<link rel="preload" as="image"[^>]*>/g);
    assert.equal(links.length, 2);
    for (const [image, media] of [
      ["hero-mobile.webp", "(max-width: 760px)"],
      ["hero.webp", "not all and (max-width: 760px)"],
    ]) {
      const src = "/assets/2027/" + image;
      assert(links.some(link => link.includes('href="' + src + '"') && link.includes('media="' + media + '"')));
      assert(css.includes("url(" + src + ")"));
    }
  }
});

test("bilingual subset covers both sessions and preserves variable weights and advances", async () => {
  const { createRequire } = await import("node:module");
  const fontkit = createRequire(import.meta.url)("next/dist/compiled/@next/font/dist/fontkit").default;
  const font = name => fontkit(readFileSync(new URL("assets/2027/" + name + ".woff2", output)));
  const original = font("pretendard");
  const subset = font("kwdc-letter");
  assert.deepEqual(subset.variationAxes, original.variationAxes);
  const chars = new Set();
  for (const lang of ["ko", "en"]) {
    const html = read(lang + "/2027/index.html");
    const text = html.split("<body>")[1].split("</body>")[0].replace(/<[^>]+>/g, "");
    for (const ch of text) chars.add(ch.codePointAt(0));
  }
  for (const code of chars) {
    if (!original.hasGlyphForCodePoint(code)) continue;
    assert(subset.hasGlyphForCodePoint(code), "Missing character " + String.fromCodePoint(code));
    assert.equal(subset.glyphForCodePoint(code).advanceWidth, original.glyphForCodePoint(code).advanceWidth);
  }
});
