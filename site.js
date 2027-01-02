(() => {
  const root = document.documentElement;
  const byId = id => document.getElementById(id);
  const home = document.body.classList.contains("home");
  const language = byId("language");
  const toggle = byId("lang-toggle");
  const themeToggle = byId("theme-toggle");
  const isKorean = () => root.lang === "ko";

  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Session only. */ }
  }

  function setLanguage(lang) {
    root.lang = lang;
    if (language) language.value = lang;
    if (toggle) {
      toggle.textContent = isKorean() ? "EN" : "한국어";
      toggle.setAttribute("aria-label", isKorean() ? "Switch to English" : "한국어로 전환");
    }
    if (home) {
      document.title = isKorean() ? "몽포레스트 — 모바일 퍼즐 게임" : "MongForest — Mobile Puzzle Games";
      byId("copy-status").textContent = "";
    } else {
      document.body.dataset.lang = lang;
      themeToggle.setAttribute("aria-label", isKorean() ? "어두운 모드" : "Dark mode");
      byId("menu-toggle").setAttribute("aria-label", isKorean() ? "메뉴" : "Menu");
    }
    for (const attr of ["src", "href", "aria-label"]) {
      const key = attr === "aria-label" ? "label" : attr;
      for (const element of document.querySelectorAll("[data-" + key + "-ko]")) {
        const en = "data-" + key + "-en";
        if (!element.hasAttribute(en)) element.setAttribute(en, element.getAttribute(attr));
        element.setAttribute(attr, element.getAttribute("data-" + key + "-" + lang));
      }
    }
  }

  if (language || toggle) {
    const stored = read("mf-lang");
    const initial = ["ko", "en"].includes(stored) ? stored : (/^ko\b/i.test(navigator.language) ? "ko" : "en");
    setLanguage(initial);
    function choose(lang) {
      setLanguage(lang);
      save("mf-lang", lang);
    }
    language?.addEventListener("change", () => choose(language.value));
    toggle?.addEventListener("click", () => choose(isKorean() ? "en" : "ko"));
  }

  function setTheme(dark) {
    root.dataset.theme = dark ? "dark" : "light";
    themeToggle.setAttribute("aria-pressed", String(dark));
    if (!home && !toggle) themeToggle.setAttribute("aria-label", "Dark mode");
  }
  setTheme(read("mf-theme") === "dark");
  themeToggle.addEventListener("click", () => {
    setTheme(root.dataset.theme !== "dark");
    save("mf-theme", root.dataset.theme);
  });

  const header = document.querySelector(".site-nav");
  const menu = byId("menu-toggle");
  const nav = byId(menu.getAttribute("aria-controls"));
  function openMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    header.classList.toggle("expanded", open);
    nav.classList.toggle("is-open", open);
  }
  menu.addEventListener("click", () => {
    const open = !nav.classList.contains("is-open");
    openMenu(open);
    if (open) nav.querySelector("a").focus({preventScroll: true});
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      openMenu(false);
      menu.focus();
    }
  });
  for (const name of ["focusin", "click"]) {
    document.addEventListener(name, event => {
      if (nav.contains(event.target) && name === "focusin") return;
      if (!menu.contains(event.target)) openMenu(false);
    });
  }
  matchMedia(home ? "(max-width: 860px)" : "(max-width: 1150px)")
    .addEventListener("change", () => openMenu(false));

  if (!home) return;

  const links = [...nav.querySelectorAll("a")];
  const sections = links.map(link => document.querySelector(link.hash));
  let current;
  function updateHeader() {
    header.classList.toggle("pinned", window.scrollY > 10);
    const threshold = header.offsetHeight + 60;
    let section = sections.filter(item => item.getBoundingClientRect().top <= threshold).pop();
    if (window.scrollY + innerHeight >= root.scrollHeight - 2) section = byId("contact");
    if (section === current) return;
    current = section;
    links.forEach((link, i) => {
      if (sections[i] === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  updateHeader();
  window.addEventListener("scroll", updateHeader, {passive: true});
  window.addEventListener("resize", updateHeader);

  const mail = byId("mail");
  const copyStatus = byId("copy-status");
  let clearStatus;
  byId("copy-email").addEventListener("click", async () => {
    clearTimeout(clearStatus);
    try {
      await navigator.clipboard.writeText(mail.textContent);
      copyStatus.textContent = isKorean() ? "주소를 복사했어요." : "Email address copied.";
      clearStatus = setTimeout(() => { copyStatus.textContent = ""; }, 2600);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(mail);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = isKorean() ? "선택한 이메일 주소를 직접 복사해 주세요." : "Copy the selected email address manually.";
    }
  });

  // Keep ordinary image links available on browsers without native dialog support.
  const dialog = byId("gallery");
  if (!dialog.showModal) return;
  const shot = byId("shot");
  const galleries = {
    dice: {
      en: ["Mixed dice and empty tubes", "Orange and blue star dice", "Two rows of colored dice",
           "Dice hidden by question marks", "A pink star over a hidden die"],
      ko: ["여러 색의 주사위와 빈 통", "주황색과 파란색 별 주사위", "두 줄로 놓인 주사위 통",
           "물음표로 가려진 주사위", "가려진 주사위 위의 분홍색 별"]
    },
    bricks: {
      en: ["Move the top brick", "Join matching colors", "Fill a tube with one color", "Unwrap the top brick"],
      ko: ["맨 위 블록 옮기기", "같은 색끼리 붙이기", "한 가지 색으로 채우기", "맨 위 블록의 포장 풀기"]
    }
  };
  let first, captions, index;
  function display(i) {
    const count = captions.length;
    index = (i + count) % count;
    const caption = captions[index];
    const number = index + 1;
    const counter = number + " / " + count;
    shot.src = first.href.replace("01.webp", "0" + number + ".webp");
    shot.alt = byId("gallery-title").textContent + " — " + caption;
    byId("caption").textContent = caption;
    byId("counter").textContent = counter;
  }
  for (const link of document.querySelectorAll("[data-gallery]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      first = link;
      captions = galleries[link.dataset.gallery][root.lang];
      byId("gallery-title").textContent = link.closest("article").querySelector("h3").textContent;
      display(0);
      dialog.showModal();
    });
  }
  byId("dismiss").addEventListener("click", () => dialog.close());
  // WebKit doesn't always restore focus to a link activated by a tap.
  dialog.addEventListener("close", () => {
    if (!dialog.open) first?.focus({preventScroll: true});
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  byId("previous").addEventListener("click", () => display(index - 1));
  byId("next").addEventListener("click", () => display(index + 1));
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") display(index + 1);
    if (event.key === "ArrowLeft") display(index - 1);
  });
  let start;
  shot.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  shot.addEventListener("touchend", event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) display(index + (dx > 0 ? -1 : 1));
    start = null;
  });
})();
