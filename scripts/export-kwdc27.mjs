// Optional standalone hosting under /2027/, /ko/2027/ and /en/2027/.
// Keep this output separate from the existing deployment and historical pages.
import { mkdirSync, rmSync, cpSync, readFileSync, writeFileSync } from "node:fs";
import { render } from "../components/2027/landing.mjs";

const root = new URL("../",import.meta.url);
const output = new URL("build/kwdc27/",root);
// Only clean this generated subtree. Never publish stale files from a prior build.
rmSync(output, { recursive: true, force: true });
function write(path, html) {
  const dir = new URL(path,output);
  mkdirSync(dir,{recursive:true});
  writeFileSync(new URL("index.html",dir),html);
}
for (const lang of ["ko","en"]) {
  const path = lang+"/2027/";
  const copy = JSON.parse(readFileSync(new URL("i18n/locales/"+lang+"/kwdc27.json",root),"utf8"));
  write(path,render(lang,copy,new URL(path,"https://kwdc.dev/")));
}
cpSync(new URL("public/assets/2027/",root),new URL("assets/2027/",output),{recursive:true});
write("2027/",`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>KWDC27</title></head><body>
<a href="/ko/2027/" lang="ko">한국어</a> · <a href="/en/2027/" lang="en">English</a>
<script>
  let saved;
  try { saved = document.cookie.match(/(?:^|; *)i18next=(ko|en)(?:;|$)/)?.[1]; } catch {}
  const lang = saved || (navigator.languages || [navigator.language || ""]).map(l => l.toLowerCase().split("-")[0])
    .find(l => l === "ko" || l === "en") || "en";
  location.replace("/" + lang + "/2027/" + location.search + location.hash);
</script></body></html>`);
