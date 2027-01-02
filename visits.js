// This script is loaded only by the homepage. Nothing is queued before opt-in.
(() => {
  const choiceKey = "mf-visits-v1", dayKey = "mf-visit-day";
  const live = location.origin === "https://mongforest.com" &&
    ["/", "/index.html"].includes(location.pathname);
  const get = name => document.getElementById("visit-" + name);
  const choice = get("choice"), settings = get("settings");
  if (!choice || navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;

  function preference() {
    try { return localStorage.getItem(choiceKey); } catch { return "blocked"; }
  }
  if (preference() === "blocked") return;

  let editing = false, stopped = false, observer;
  let page, posted = new Set();
  function showDetails(open) {
    get("more").setAttribute("aria-expanded", String(open));
    get("info").hidden = !open;
  }
  function stateLabel() {
    const ko = document.documentElement.lang === "ko";
    const enabled = preference() === "yes" && !stopped;
    get("state").textContent = enabled ? (ko ? " · 켜짐" : " · On") : (ko ? " · 꺼짐" : " · Off");
  }
  function active() {
    return live && !stopped && !document.hidden && preference() === "yes";
  }
  function source() {
    if (!document.referrer) return "direct";
    let host;
    try { host = new URL(document.referrer).hostname; } catch { return "other"; }
    if (host === "play.google.com") return "play";
    if (/(^|\.)google\.(com|co\.kr|co\.jp)$/.test(host)) return "google";
    if (/(^|\.)(naver\.com|daum\.net|bing\.com|duckduckgo\.com)$/.test(host)) return "search";
    if (/(^|\.)(youtube\.com|instagram\.com|facebook\.com|t\.co|x\.com|reddit\.com)$/.test(host)) return "social";
    if (host === "mongforest.com") return "internal";
    return "other";
  }
  // Daily visitor estimate using a date on the device. No browser ID or raw referrer.
  function start() {
    if (!active() || page) return;
    const day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    let fresh;
    try {
      fresh = localStorage.getItem(dayKey) !== day;
      if (fresh) localStorage.setItem(dayKey, day);
    } catch { return; }
    page = [source(), innerWidth <= 700 ? "small" : innerWidth <= 1100 ? "medium" : "large",
            document.documentElement.lang];
    send("view", fresh);
    if (!("IntersectionObserver" in window)) return;
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6 && active()) {
          eventCount("seen_" + entry.target.closest("section").id);
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.6, rootMargin: "-86px 0px 0px 0px" });
    for (const title of document.querySelectorAll("main section[id] > h2, #studio h2, #contact h2")) {
      observer.observe(title);
    }
  }
  function send(action, first) {
    if (!active() || !page) return;
    // Only predefined labels. Never transmit the website URL, link target or user input.
    fetch("https://stats.mongforest.com/count", {
      method: "POST", body: [action, ...page, Number(first)].join("|"),
      credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", keepalive: true
    }).catch(() => { /* Offline visits do not affect site navigation. */ });
  }
  function eventCount(action) {
    if (!active() || !page) return;
    const group = action.startsWith("play_") ? "store" : action;
    const first = !posted.has(group);
    if (action.startsWith("seen_") && !first) return;
    posted.add(group);
    send(action, first);
  }
  function sync() {
    const value = preference();
    settings.hidden = value === "blocked";
    choice.hidden = !editing && value !== null;
    stateLabel();
    if (value === "yes" && !stopped) {
      start();
    } else {
      observer?.disconnect();
      page = null;
      posted.clear();
      try { localStorage.removeItem(dayKey); } catch {}
    }
  }
  function choose(allow) {
    stopped = !allow;
    try {
      localStorage.setItem(choiceKey, allow ? "yes" : "no");
    } catch {
      stopped = true;
      try { localStorage.removeItem(choiceKey); } catch {}
    }
    const target = editing ? settings : document.getElementById("games-title");
    editing = false;
    showDetails(false);
    sync();
    choice.hidden = true;
    target.focus({ preventScroll: true });
    target.scrollIntoView({block: "nearest"});
  }
  settings.addEventListener("click", () => {
    editing = true;
    choice.hidden = false;
    showDetails(true);
    get("question").focus({preventScroll:true});
    choice.scrollIntoView({block: "start"});
  });
  get("more").addEventListener("click", () => showDetails(get("info").hidden));
  get("yes").addEventListener("click", () => choose(true));
  get("no").addEventListener("click", () => choose(false));
  window.addEventListener("storage", e => {
    if (e.key === choiceKey || e.key === null) { editing = false; sync(); }
  });
  window.addEventListener("pageshow", sync);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });

  document.addEventListener("click", e => {
    const link = e.target.closest("a,button");
    if (!link) return;
    if (link.matches(".action")) eventCount("explore");
    else if (link.matches(".store")) eventCount("play_card");
    else if (link.matches('#support a[href^="https://play.google.com/"]')) eventCount("play_help");
    else if (link.matches('#studio a[href^="https://play.google.com/"]')) eventCount("publisher");
    else if (link.matches("#mail")) eventCount("email");
    else if (link.matches("#copy-email")) eventCount("copy");
    else if (link.matches("#theme-toggle")) eventCount("theme");
    else if (link.matches("[data-gallery]") && document.getElementById("gallery").open) {
      eventCount(link.dataset.gallery === "dice" ? "preview_dice" : "preview_bricks");
    }
  });
  for (const faq of document.querySelectorAll("#support details[data-question]")) {
    faq.addEventListener("toggle", () => { if (faq.open) eventCount("faq_" + faq.dataset.question); });
  }
  document.getElementById("language").addEventListener("change", () => {
    stateLabel();
    eventCount("language");
  });
  sync();
})();
