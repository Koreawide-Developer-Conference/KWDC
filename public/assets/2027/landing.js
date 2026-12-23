(() => {
  const offline = document.getElementById("kwdc-translations");
  const translations = offline && JSON.parse(offline.textContent);
  const link = document.querySelector("header .language");
  const preference = "kwdc27.language";
  const positionKey = "kwdc27.position";
  const supported = value => value === "ko" || value === "en";
  const root = document.documentElement;
  const currentURL = () => new URL(location.href);

  function initialLanguage() {
    const requested = currentURL().searchParams.get("lang");
    if (supported(requested)) return requested;
    try {
      const saved = localStorage.getItem(preference);
      if (supported(saved)) return saved;
    } catch { /* Storage may be disabled for local files. */ }
    return navigator.languages.map(l => l.toLowerCase().split("-")[0]).find(supported) || "en";
  }

  function translate(lang) {
    const labels = translations[lang];
    root.lang = lang;
    document.title = labels["meta.title"];
    document.querySelector('meta[name="description"]').content = labels["meta.description"];
    link.lang = link.hreflang = lang === "ko" ? "en" : "ko";
    link.textContent = labels["header.language"];
    link.setAttribute("aria-label", labels["header.switch"]);
    document.querySelector(".session-tabs").setAttribute("aria-label", labels["speakers.tabs"]);
    document.querySelector(".invite-photo img").alt = labels["calendar.alt"];
    document.querySelector("footer nav").setAttribute("aria-label", labels["footer.channels"]);
    document.querySelectorAll("[data-copy]").forEach(node => {
      const lines = labels[node.dataset.copy].split("\n");
      node.replaceChildren(lines[0]);
      if (node.dataset.copy.startsWith("organizers.nicknames.")) {
        node.closest(".profile").querySelector("img").alt = lines[0];
      }
      for (const line of lines.slice(1)) node.append(document.createElement("br"), " " + line);
    });
    document.querySelectorAll("[download]").forEach((node,i) => node.href = labels["ics"+i]);
  }

  function refreshLink() {
    const target = currentURL();
    if (offline) {
      target.searchParams.set("lang",link.hreflang);
      if (history.state?.kwdcSession) target.searchParams.set("session",history.state.kwdcSession);
    } else target.pathname = "/" + link.hreflang + "/2027/";
    link.href = target.href;
  }

  const sections = [...document.querySelectorAll(".hero,.motion-region,.invite,.organizers,footer")];
  function position() {
    const tops = sections.map(node => node.getBoundingClientRect().top);
    const index = tops.reduce((last,top,i) => top <= innerHeight * .25 ? i : last, 0);
    return {index, top:tops[index]};
  }
  function restore(saved) {
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    const events = ["wheel","touchstart","keydown","pointerdown"];
    events.forEach(name => addEventListener(name,cancel,{once:true}));
    const adjust = () => {
      const node = sections[saved.index];
      if (!cancelled && node) scrollBy({top:node.getBoundingClientRect().top-saved.top,behavior:"instant"});
    };
    adjust();
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      adjust();
      events.forEach(name => removeEventListener(name,cancel));
    }));
  }

  if (offline) {
    translate(history.state?.kwdcLang || initialLanguage());
    history.replaceState({...history.state,kwdcLang:root.lang},"");
  }
  refreshLink();
  addEventListener("hashchange",refreshLink);
  link.addEventListener("click", event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const next = link.hreflang;
    const saved = position();
    if (offline) {
      event.preventDefault();
      try { localStorage.setItem(preference,next); } catch {}
      // file: URLs can reject query changes. Keep the language in history in that case.
      const state = {...history.state, kwdcLang:next};
      history.replaceState({...history.state,kwdcLang:root.lang},"");
      try { history.pushState(state,"",link.href); }
      catch { history.pushState(state,""); }
      animations.forEach(animation => animation.cancel());
      translate(next);
      refreshLink();
      restore(saved);
    } else {
      try {
        document.cookie = "i18next=" + next + "; Path=/; Max-Age=31536000; SameSite=Lax" +
          (location.protocol === "https:" ? "; Secure" : "");
      } catch {}
      try { sessionStorage.setItem(positionKey,JSON.stringify({...saved,url:link.href})); } catch {}
    }
  });
  const card = document.querySelector('.session-card');
  const tabs = [...card.querySelectorAll('[role="tab"]')];
  const highlight = card.querySelector('.session-highlight');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const timing = { duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)' };
  let animations = [];

  function selectSession(current, write = true) {
    if (write) {
      const session = current.getAttribute("aria-controls");
      const url = currentURL();
      url.searchParams.set("session",session);
      const state = {...history.state,kwdcSession:session,kwdcLang:root.lang};
      try { history.replaceState(state,"",url.href); }
      catch { history.replaceState(state,""); }
      refreshLink();
    }
    if (current === highlight.parentElement) return;
    const previous = highlight.getBoundingClientRect();
    const oldHeight = card.getBoundingClientRect().height;
    animations.forEach(animation => animation.cancel());
    animations = [];

    current.prepend(highlight);
    const panel = document.getElementById(current.getAttribute('aria-controls'));
    for (const tab of tabs) {
      const active = tab === current;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
    if (!write || reducedMotion.matches || !highlight.animate) return;

    const next = highlight.getBoundingClientRect();
    const newHeight = card.getBoundingClientRect().height;
    animations = [
      highlight.animate([
        { transform: `translateX(${previous.left - next.left}px)`, width: `${previous.width}px` },
        { transform: 'translateX(0)', width: `${next.width}px` }
      ], timing),
      panel.animate([
        { opacity: 0, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 220, easing: 'ease-out' }),
      card.animate([
        { height: `${oldHeight}px`, overflow: 'hidden' },
        { height: `${newHeight}px`, overflow: 'hidden' }
      ], timing)
    ];
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectSession(tab));
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectSession(tabs[next]);
      tabs[next].focus();
    });
  });

  function syncHistory() {
    if (offline && history.state?.kwdcLang) translate(history.state.kwdcLang);
    if (offline && !history.state?.kwdcLang) {
      const selected = highlight.parentElement.getAttribute("aria-controls");
      history.replaceState({kwdcLang:root.lang,kwdcSession:selected},"");
    }
    const session = history.state?.kwdcSession || currentURL().searchParams.get("session");
    selectSession(tabs[session === "hands-on" ? 1 : 0],false);
    refreshLink();
  }
  const initialSession = history.state?.kwdcSession || currentURL().searchParams.get("session");
  selectSession(tabs[initialSession === "hands-on" ? 1 : 0],false);
  addEventListener("popstate",syncHistory);
(() => {
  const desktop = matchMedia('(min-width:761px)');
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  const calendar = document.querySelector('.invite');
  const anchor = document.querySelector('.calendar-anchor');
  let cleanup;

  function configure() {
    cleanup?.();
    cleanup = null;
    // Keep the fragment destination at the card's resting position.
    (desktop.matches ? calendar : anchor).removeAttribute('id');
    (desktop.matches ? anchor : calendar).id = 'calendar';
    if (!desktop.matches || !motion.matches) return;

    const regions = [...document.querySelectorAll('.motion-region')].map(box => {
      const panel = box.lastElementChild;
      const isEvents = box.classList.contains('event-region');
      const scale = Math.min(document.documentElement.clientWidth / 1440, 1);
      const shift = y => `translateY(${y * scale}px)`;
      function track(frames) {
        const animation = panel.animate(frames, { duration:1000, fill:'both' });
        animation.pause();
        return animation;
      }
      const tracks = isEvents ? [
        track([
          { offset:0, transform:shift(0) },
          { offset:0.00082110, transform:shift(0), easing:'linear' },
          { offset:0.00194831, transform:shift(205), easing:'ease-out' },
          { offset:1, transform:shift(0) }
        ]),
        track([
          { offset:0, opacity:0, easing:'cubic-bezier(.7,-.4,.4,1.4)' },
          { offset:0.88730392, opacity:1 },
          { offset:1, opacity:1 }
        ])
      ] : [track([
        { transform:shift(500.000244), easing:'cubic-bezier(.45,1.45,.8,1)' },
        { transform:shift(0) }
      ])];
      return { box, tracks };
    });
    function update() {
      const times = regions.map(({ box }) => {
        const { top, height } = box.getBoundingClientRect();
        return 1000 * Math.max(0, Math.min(1, (window.innerHeight - top) / height));
      });
      regions.forEach(({ tracks }, i) => tracks.forEach(track => { track.currentTime = times[i]; }));
    }
    const observer = new ResizeObserver(update);
    regions.forEach(({ box }) => observer.observe(box));
    window.addEventListener('scroll', update, { passive:true });
    window.addEventListener('pageshow', update);
    update();
    cleanup = () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('pageshow', update);
      regions.forEach(({ tracks }) => tracks.forEach(track => track.cancel()));
    };
  }
  motion.addEventListener('change', configure);
  window.addEventListener('resize', configure);
  configure();
})();
  try {
    const saved = JSON.parse(sessionStorage.getItem(positionKey));
    sessionStorage.removeItem(positionKey);
    if (!offline && saved?.url === location.href) {
      // Suppress native fragment scrolling only during a language change.
      const url = currentURL();
      if (url.hash) history.replaceState(history.state,"",url.pathname+url.search);
      restore(saved);
      addEventListener("load", () => {
        if (url.hash && !location.hash) {
          const target = currentURL();
          target.hash = url.hash;
          history.replaceState(history.state,"",target.href);
          refreshLink();
        }
      }, {once:true});
    }
  } catch { /* Native navigation remains available without storage. */ }
})();
