const events = [
  { id: "conference", date: "2027-04-16", minutes: [20, 40], uid: "kwdc27-day1@kwdc.dev" },
  { id: "hands-on", date: "2027-04-17", minutes: [40], uid: "kwdc27-day2@kwdc.dev" },
];
const form = "https://forms.gle/9ZfjMJCokSpfXiuP8";
const profiles = [
  ["sup", [0], ""],
  ["mini", [1, 2], ""],
  ["mungi", [3, 4], ""],
  ["joid", [3], ""],
  ["rta", [5, 6], ""],
  ["mint", [3, 6], ""],
  ["rinda", [7, 6], ""],
  ["seri", [5, 1], " source-photo seri"],
  ["tov", [7, 8], ""],
  ["joo", [3], ""],
  ["simi", [7, 3], ""],
  ["gosan", [5, 9], " source-photo gosan"],
  ["tag", [2, 7], ""],
  ["james", [1, 2], ""],
  ["maeve", [7], " source-photo maeve"],
];

const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function calendar(event, title, venue) {
  const end = new Date(event.date);
  end.setUTCDate(end.getUTCDate() + 1);
  const location = venue.replace(/[\\,;]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//KWDC//KWDC27//EN", "BEGIN:VEVENT",
    "UID:" + event.uid, "DTSTAMP:20261127T000000Z",
    "DTSTART;VALUE=DATE:" + event.date.replaceAll("-", ""),
    "DTEND;VALUE=DATE:" + end.toISOString().slice(0, 10).replaceAll("-", ""),
    "SUMMARY:" + title, "LOCATION:" + location, "END:VEVENT", "END:VCALENDAR", ""
  ];
  return "data:text/calendar;base64," + Buffer.from(lines.join("\r\n")).toString("base64");
}

// The standalone preview embeds these same resolved strings for offline switching.
export function labels(lang, copy) {
  const ko = lang === "ko";
  const result = {};
  function flatten(object, prefix = "") {
    for (const [key, value] of Object.entries(object)) {
      if (typeof value === "string") result[prefix + key] = value;
      else flatten(value, prefix + key + ".");
    }
  }
  flatten(copy);
  profiles.forEach(([, teams], i) => {
    result["role" + i] = teams.map(index => copy.organizers.teams[index]).join(" | ");
  });
  events.forEach((event, i) => {
    const day = i + 1;
    const session = copy.sessions[event.id];
    const date = new Date(event.date);
    const format = weekday => date.toLocaleDateString(ko ? "ko-KR" : "en-US", {
      year: "numeric", month: "long", day: "numeric", weekday, timeZone: "UTC"
    });
    const key = "sessions." + event.id + ".";
    result[key + "date"] = ko ? format("short").replace(/ (.)$/, "($1)") : format("long");
    result[key + "duration"] = ko ? event.minutes.map(n => n + "분").join(" 또는 ") : event.minutes.join(" or ") + " minutes";
    result[key + "tab"] = "DAY " + day + " : " + session.title;
    const place = ko ? session.venue.replace(" · ", " ") : session.venue;
    result["event" + i] = format("long") + " · " + place;
    result["add" + i] = copy.calendar.add.replace("{{day}}", String(day));
    result["ics" + i] = calendar(event, "KWDC27 Day " + day + " · " + session.title, place);
  });
  return result;
}

export function render(lang, copy, url, preview = false) {
  const strings = labels(lang, copy);
  const other = lang === "ko" ? "en" : "ko";
  const alt = new URL(url);
  if (preview) alt.searchParams.set("lang", other);
  else alt.pathname = "/" + other + "/2027/";
  const selected = url.searchParams.get("session") === "hands-on" ? 1 : 0;
  const text = key => escape(strings[key]).replaceAll("\n", "<br> ");
  const tag = (name, key, attrs = "") =>
    `<${name} data-copy="${key}"${attrs ? " " + attrs : ""}>${text(key)}</${name}>`;
  const each = fn => events.map(fn).join("\n");
  const time = date => `<time datetime="${date}">${date.slice(0,4)}<br>${date.slice(5).replace("-", ".")}</time>`;
  const canonical = "https://kwdc.dev/" + lang + "/2027/";
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${preview ? "" : `<link rel="preload" as="image" href="/assets/2027/hero-mobile.webp" media="(max-width: 760px)" fetchpriority="high">
<link rel="preload" as="image" href="/assets/2027/hero.webp" media="not all and (max-width: 760px)" fetchpriority="high">`}
<title>${text("meta.title")}</title>
<meta name="description" content="${text("meta.description")}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="ko" href="https://kwdc.dev/ko/2027/">
<link rel="alternate" hreflang="en" href="https://kwdc.dev/en/2027/">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${text("meta.title")}">
<meta property="og:description" content="${text("meta.description")}">
<meta property="og:image" content="https://kwdc.dev/assets/2027/calendar.png">
<link rel="stylesheet" href="/assets/2027/landing.css">
</head>
<body>
<main>
<section class="hero">
  <header>
    <img class="brand-logo" alt="KWDC27" src="/assets/2027/logo-dark.svg">
    <small>Koreawide Developer Conference</small>
    <a class="language" href="${escape(alt.pathname + alt.search)}" lang="${other}" hreflang="${other}" aria-label="${text("header.switch")}">${text("header.language")}</a>
    ${tag("a","header.apply",'class="apply-link" href="#speakers"')}
  </header>
  <div class="wrap">
    <h1 lang="en">BACK TO THE CORE.</h1>
    <p class="intro">${tag("span","hero.intro.0")} ${tag("span","hero.intro.1")}</p>
    <div class="motion-region event-region"><div class="days">
      ${each(({id,date},i) => `<article class="day d${i+1}">
        <strong>DAY ${i+1}</strong>${time(date)}
        ${tag("p","sessions."+id+".venue")}
        ${tag("a","hero.add",'class="pill" href="#calendar"')}
      </article>`)}
    </div></div>
  </div>
</section>
<div class="motion-region section-region">
  <section class="concept"><div class="wrap">
    <img class="brand-logo" alt="KWDC27" src="/assets/2027/logo.svg">
    ${tag("h2","concept.title")}
    <div class="concept-copy">${copy.concept.paragraphs.map((_,i)=>tag("p","concept.paragraphs."+i)).join("\n")}</div>
  </div></section>
</div>
<div class="motion-region section-region" id="speakers">
<section class="speakers" aria-labelledby="speakers-title">
  <div class="wrap">
    <div>
      <h2 id="speakers-title" lang="en">Call For Speakers</h2>
      ${tag("p","speakers.subtitle",'class="subtitle"')}
      ${tag("p","speakers.summary",'class="summary"')}
    </div>
    ${tag("a","header.apply",`class="pill speaker-apply" href="${form}" target="_blank" rel="noopener"`)}
    <div class="session-card">
      <div class="session-tabs" role="tablist" aria-label="${text("speakers.tabs")}">
        ${each(({id},i)=>`<button type="button" role="tab" id="${id}-tab" aria-controls="${id}" aria-selected="${selected===i}" tabindex="${selected===i?0:-1}">${selected===i?'<span class="session-highlight" aria-hidden="true"></span>':''}${tag("span","sessions."+id+".tab",'class="session-label"')}</button>`)}
      </div>
      ${each(({id,date},i)=>{
        const key = "sessions."+id+".";
        return `<div role="tabpanel" id="${id}" aria-labelledby="${id}-tab" tabindex="0"${selected===i?"":" hidden"}>
          <div class="session-main">
            <div class="session-date">DAY ${i+1} ${time(date)}${tag("h3",key+"title")}</div>
            <div class="session-copy">${tag("strong",key+"lead")}${tag("p",key+"body.0")}${tag("p",key+"body.1")}</div>
          </div>
          <dl class="session-info">
            ${["date","address","duration","format"].map((field,j)=>tag("dt","info."+j)+tag("dd",key+field)).join("\n")}
          </dl>
        </div>`;
      })}
    </div>
  </div>
</section>
</div>
<div class="calendar-region"><span class="calendar-anchor" aria-hidden="true"></span>
<section class="lower"><div class="wrap">
  <article id="calendar" class="invite" aria-labelledby="calendar-title">
    <div class="invite-copy">
      ${tag("h2","calendar.title",'id="calendar-title"')}
      <p>${tag("span","event0")}<br>${tag("span","event1")}</p>
      <div class="invite-actions">
        ${each((_,i)=>tag("a","add"+i,`class="pill${i?" dark":""}" download="KWDC27-DAY${i+1}.ics" href="${strings["ics"+i]}"`))}
      </div>
    </div>
    <div class="invite-photo"><img loading="lazy" decoding="async" width="560" height="430" src="/assets/2027/calendar.webp" alt="${text("calendar.alt")}"></div>
  </article>
  <section class="organizers">
    ${tag("h2","organizers.title")}
    <div class="profiles">
      ${profiles.map(([id,,extra],i) => {
        const nickname = "organizers.nicknames." + id;
        return `<article class="profile">
          <div class="portrait${extra}"><img loading="lazy" decoding="async" src="/assets/2027/portrait-${i+1}.webp" alt="${text(nickname)}"></div>
          ${tag("small","role"+i)}${tag("h3",nickname)}
        </article>`;
      }).join("\n")}
    </div>
  </section>
</div></section></div></main>
<footer>
  <div class="foot-grid">
    <div class="foot-brand"><img class="brand-logo" alt="KWDC27" src="/assets/2027/footer.svg"><p>Koreawide Developer Conference</p></div>
    <div class="foot-info">
      <section>${tag("h2","footer.title")}<ul>${copy.footer.rules.map((_,i)=>tag("li","footer.rules."+i)).join("\n")}</ul></section>
      <section>${tag("h2","footer.channels")}<nav aria-label="${text("footer.channels")}">
        <a href="https://discord.gg/wvptvf7MqR">Discord</a><a href="https://www.youtube.com/@hellokwdc">YouTube</a><a href="https://www.instagram.com/hellokwdc/">Instagram</a><a href="https://www.linkedin.com/company/kwdc/">LinkedIn</a><a href="https://medium.com/hellokwdc">Medium</a>
      </nav></section>
      <section>${tag("h2","footer.contact")}<a href="mailto:hello.kwdc@gmail.com">hello.kwdc@gmail.com</a></section>
    </div>
  </div>
  <p class="copyright">Copyright © KWDC27. All rights reserved.</p>
</footer>
<script src="/assets/2027/landing.js"></script>
</body></html>`;
}
