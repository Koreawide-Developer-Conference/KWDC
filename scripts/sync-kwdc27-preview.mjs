import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { labels, render } from "../components/2027/landing.mjs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const translations = {};
const copies = {};
for (const lang of ["ko","en"]) {
  copies[lang] = JSON.parse(read("i18n/locales/" + lang + "/kwdc27.json"));
  translations[lang] = labels(lang,copies[lang]);
}
assert.deepEqual(Object.keys(translations.en).sort(),Object.keys(translations.ko).sort());
for (const [key,value] of Object.entries(translations.ko)) {
  const other = translations.en[key];
  assert(value.trim() && other.trim(),key);
  assert.deepEqual(value.match(/{{\w+}}/g),other.match(/{{\w+}}/g),key);
}

const assets = "public/assets/2027/";
const preview = "KWDC27-design-preview.html";
const json = JSON.stringify(translations).replaceAll("<","\\u003c");
const script = '<script type="application/json" id="kwdc-translations">' + json +
  '</script>\n<script>\n' + read(assets+"landing.js") + '</script>';
const types = {png:"image/png",svg:"image/svg+xml",jpg:"image/jpeg",webp:"image/webp",woff2:"font/woff2"};
// Both translations are embedded, so the offline copy only needs the subset.
const css = read(assets+"landing.css").replace(/^@font-face\{font-family:HeroPretendard;.*$/m, "");
const output = render("ko",copies.ko,new URL("https://kwdc.dev/"+preview),true)
  .replace('<link rel="stylesheet" href="/assets/2027/landing.css">',()=>"<style>"+css+"</style>")
  .replace('<script src="/assets/2027/landing.js"></script>',()=>script)
  .replace(/(["(])\/assets\/2027\/([\w-]+\.(\w+))(?=[" )])/g,(_,start,name,ext)=>{
    const data = readFileSync(new URL("../"+assets+name,import.meta.url));
    return start+"data:"+types[ext]+";base64,"+data.toString("base64");
  })
  .replace("</body>",()=>"<!-- Embedded Pretendard font license\n"+read(assets+"OFL.txt")+"-->\n</body>");
if (process.argv.includes("--check")) {
  assert(read(preview) === output,"Run node scripts/sync-kwdc27-preview.mjs");
} else {
  writeFileSync(new URL("../"+preview,import.meta.url),output);
}
