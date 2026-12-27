import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { render, labels } from "../components/2027/landing.mjs";
import { preferredLanguage } from "../utils/locale2027.mjs";

const read = file => readFileSync(new URL("../"+file,import.meta.url),"utf8");
const copy = lang => JSON.parse(read("i18n/locales/"+lang+"/kwdc27.json"));
const en = copy("en"), ko = copy("ko");
const url = new URL("https://kwdc.dev/en/2027/?utm_source=mail&session=hands-on#speakers");

test("saved choice, regional tags, weights, unknown languages", () => {
  assert.equal(preferredLanguage("ko","en"),"ko");
  assert.equal(preferredLanguage("xx","ja, ko-KR;q=0.8, en;q=0.5"),"ko");
  assert.equal(preferredLanguage(null,"ko;q=0,en-US"),"en");
  assert.equal(preferredLanguage(null,"ja-JP"),"en");
  assert.equal(preferredLanguage(null,""),"en");
});

test("initial English HTML with Day 2 selected and a shareable language link", () => {
  const html = render("en",en,url);
  assert.match(html,/<html lang="en">/);
  assert.match(html,/href="\/ko\/2027\/\?utm_source=mail&amp;session=hands-on"/);
  assert.match(html,/id="hands-on-tab" aria-controls="hands-on" aria-selected="true"/);
  assert.match(html,/id="conference" aria-labelledby="conference-tab" tabindex="0" hidden/);
  assert.match(html,/Friday, April 16, 2027/);
  assert.match(html,/Saturday, April 17, 2027/);
  assert.match(html,/20 or 40 minutes/);
  assert.match(html,/property="og:title" content="KWDC27 · Call for Speakers"/);
  for (const [,file] of html.matchAll(/(?:href|src)="(\/assets\/2027\/[^"]+)"/g)) {
    assert(existsSync(new URL("../public"+file,import.meta.url)),file);
  }
  assert.equal((html.match(/class="profile"/g)||[]).length,15);
  assert.equal((html.match(/<li /g)||[]).length,7);
});

test("invalid session falls back to conference, text and query are escaped", () => {
  const unsafe = structuredClone(ko);
  unsafe.header.apply = '<img src=x>';
  const html = render("ko",unsafe,new URL("https://kwdc.dev/ko/2027/?session=x&a=123"));
  assert.match(html,/id="conference-tab" aria-controls="conference" aria-selected="true"/);
  assert.match(html,/&lt;img src=x&gt;/);
  assert.match(html,/2027년 4월 16일\(금\)/);
  assert.match(html,/20분 또는 40분/);
});

test("four localized calendars share stable UIDs and exclusive end dates", () => {
  for (const [lang,dict] of Object.entries({ko,en})) {
    const data = labels(lang,dict);
    for (const i of [0,1]) {
      const ics = Buffer.from(data["ics"+i].split(",")[1],"base64").toString();
      assert(ics.includes("UID:kwdc27-day"+(i+1)+"@kwdc.dev\r\n"));
      assert(ics.includes("DTSTART;VALUE=DATE:202704"+(16+i)+"\r\n"));
      assert(ics.includes("DTEND;VALUE=DATE:202704"+(17+i)+"\r\n"));
      assert(ics.includes(dict.sessions[i?"hands-on":"conference"].title));
      assert(ics.includes(lang==="ko"?"서울":"Seoul"));
      assert(ics.split("\r\n").every(line=>Buffer.byteLength(line)<=75));
    }
  }
});

test("standalone preview has all resources and translations", () => {
  const html = read("KWDC27-design-preview.html");
  assert(!/(?:src="|url\()\/assets\//.test(html));
  assert.equal(html.match(/data:image\//g).length,25); // Includes both desktop and mobile hero images.
  assert.equal(html.match(/data:font\//g).length,1);
  const json = JSON.parse(html.match(/id="kwdc-translations">(.+?)<\/script>/)[1]);
  for (const lang of ["ko","en"]) {
    assert.deepEqual(json[lang],labels(lang,copy(lang)));
    for (const [,key] of html.matchAll(/data-copy="([^"]+)"/g)) assert(json[lang][key],key);
  }
});

// Exercise the production event handlers with a minimal DOM, independent of layout.
function mount(preview, blocked = false) {
  const location = new URL("https://kwdc.dev/ko/2027/?utm_source=mail#speakers");
  const node = () => ({
    handlers:{}, attrs:{},
    addEventListener(name,fn) { this.handlers[name] = fn; },
    getAttribute(name) { return this.attrs[name]; },
    setAttribute(name,value) { this.attrs[name] = value; },
    getBoundingClientRect() { return {top:0,height:100}; },
    prepend(child) { child.parentElement = this; },
    replaceChildren(value) { this.textContent = value; },
    removeAttribute(name) { delete this.attrs[name]; }
  });
  const tabs = [node(),node()];
  tabs[0].setAttribute("aria-controls","conference");
  tabs[1].setAttribute("aria-controls","hands-on");
  const highlight = {...node(),parentElement:tabs[0]};
  const link = {...node(),hreflang:"en"};
  const card = {...node(),querySelectorAll:()=>tabs,querySelector:()=>highlight};
  const cta = {...node(),dataset:{copy:"header.apply"}};
  const photo = node();
  const nickname = {...node(),dataset:{copy:"organizers.nicknames.sup"},closest:()=>({querySelector:()=>photo})};
  const panels = {conference:node(),"hands-on":node()};
  if (preview) panels["kwdc-translations"] = {textContent:JSON.stringify({ko:labels("ko",ko),en:labels("en",en)})};
  const root = {lang:"ko"};
  const document = {
    documentElement:root,fonts:{ready:Promise.resolve()},
    querySelector:sel=>({"header .language":link,".session-card":card}[sel] || node()),
    querySelectorAll:sel=>sel==="[data-copy]"?[cta,nickname]:[],
    getElementById:id=>panels[id]
  };
  const history = {
    state:null,
    replaceState(state,_,target) {
      if (target && blocked) throw Error("file query change");
      this.state = state;
      if (target) location.href = target;
    },
    pushState(...args) { this.previous = [this.state,location.href];this.replaceState(...args); }
  };
  const storage = {getItem(){return null;},setItem(){if(blocked) throw Error("disabled");},removeItem(){}};
  const win = {...node(),document,history,location,URL,innerHeight:800,localStorage:storage,sessionStorage:storage,
    navigator:{languages:["ko-KR"]},matchMedia:()=>({...node(),matches:false}),
    scrollBy(){},removeEventListener(){},requestAnimationFrame:fn=>fn()};
  win.window = win;
  win.addEventListener = win.addEventListener.bind(win);
  runInNewContext(read("public/assets/2027/landing.js"),win);
  return {tabs,link,document,root,location,cta,panels,photo,nickname,back(){
    [history.state,location.href]=history.previous;
    win.handlers.popstate();
  }};
}

for (const blocked of [false,true]) {
  test("Day 2 → ENG → back, restricted file storage = "+blocked, () => {
    const page = mount(true,blocked);
    page.tabs[1].handlers.click();
    page.link.handlers.click({preventDefault(){}});
    assert.equal(page.root.lang,"en");
    assert.equal(page.cta.textContent,"Apply to Speak");
    assert.equal(page.nickname.textContent,"Sup");
    assert.equal(page.photo.alt,"Sup");
    assert.equal(page.panels["hands-on"].hidden,false);
    assert.equal(page.link.hreflang,"ko");
    assert.match(page.link.href,/session=hands-on/);
    assert.equal(page.location.hash,"#speakers");
    page.back();
    assert.equal(page.root.lang,"ko");
    assert.equal(page.cta.textContent,"스피커 지원하기");
    assert.equal(page.nickname.textContent,"섭");
    assert.equal(page.photo.alt,"섭");
    assert.equal(page.panels["hands-on"].hidden,false);
  });
}

test("server page preserves the campaign and hash, only explicit action sets cookie", () => {
  const page = mount(false);
  page.tabs[1].handlers.click();
  assert.equal(page.link.href,url.href);
  assert.equal(page.document.cookie,undefined);
  page.link.handlers.click({});
  assert.match(page.document.cookie,/^i18next=en; Path=\/;.*Secure/);
});

test("all 15 portraits use the localized nickname for both alt and heading", () => {
  for (const [lang,dict] of Object.entries({ko,en})) {
    const html = render(lang,dict,new URL("https://kwdc.dev/"+lang+"/2027/"));
    const cards = [...html.matchAll(/<article class="profile">([\s\S]*?)<\/article>/g)];
    assert.equal(cards.length,15);
    assert.equal(html.match(/<img [^>]*loading="lazy"[^>]*src="\/assets\/2027\/(?:portrait-\d+|calendar)\.webp"/g)?.length,16);
    const names = cards.map(([,card]) => {
      const [,id,name] = card.match(/<h3 data-copy="organizers.nicknames\.(\w+)">([^<]+)<\/h3>/);
      assert.equal(name,dict.organizers.nicknames[id]);
      assert.equal(card.match(/alt="([^"]+)"/)[1],name);
      assert.match(name,lang==="ko" ? /^[가-힣]+$/ : /^[A-Za-z]+$/);
      return name;
    });
    assert.equal(new Set(names).size,15);
  }
});
