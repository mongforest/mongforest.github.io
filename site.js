/* MongForest Studio Website Interactive Controller
   Handles persistent EN/KO language switching, Light/Dark theme toggle,
   mobile navigation drawer, Block Sort Factory gallery, email copy, and scroll reveal. */
(function () {
  const root = document.documentElement;
  const body = document.body;

  /* 1. Language persistence (EN / KO) */
  const langToggle = document.getElementById("lang-toggle");

  function getInitialLang() {
    try {
      const saved = localStorage.getItem("mf-lang");
      if (saved === "ko" || saved === "en") return saved;
    } catch (_) {}
    return (navigator.language || "").toLowerCase().startsWith("ko") ? "ko" : "en";
  }

  function updateLocalizedImages(lang) {
    document.querySelectorAll("[data-src-en][data-src-ko]").forEach(function (img) {
      const target = lang === "ko" ? img.dataset.srcKo : img.dataset.srcEn;
      if (target && img.getAttribute("src") !== target) {
        img.setAttribute("src", target);
      }
    });
  }

  function setLang(lang, persist) {
    if (!body.hasAttribute("data-lang")) return;
    body.dataset.lang = lang;
    root.lang = lang;
    if (langToggle) {
      langToggle.textContent = lang === "en" ? "한국어" : "EN";
      langToggle.setAttribute(
        "aria-label",
        lang === "en" ? "한국어로 전환" : "Switch to English"
      );
    }
    updateLocalizedImages(lang);
    if (window.__mfRefreshGallery) window.__mfRefreshGallery(lang);
    if (persist) {
      try { localStorage.setItem("mf-lang", lang); } catch (_) {}
    }
  }

  if (body.hasAttribute("data-lang")) {
    setLang(getInitialLang(), false);
    if (langToggle) {
      langToggle.addEventListener("click", function () {
        setLang(body.dataset.lang === "en" ? "ko" : "en", true);
      });
    }
  }

  /* 2. Theme toggle (Light default for bright casual studio impression; Dark optional) */
  const themeToggle = document.getElementById("theme-toggle");

  function getInitialTheme() {
    try {
      const saved = localStorage.getItem("mf-theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {}
    return "light";
  }

  function applyTheme(theme, persist) {
    root.dataset.theme = theme;
    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
      themeToggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    }
    if (persist) {
      try { localStorage.setItem("mf-theme", theme); } catch (_) {}
    }
  }

  applyTheme(getInitialTheme(), false);
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }

  /* 3. Mobile navigation drawer */
  const menuBtn = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-drawer");
  if (menuBtn && drawer) {
    function closeDrawer() {
      drawer.classList.remove("is-open");
      menuBtn.setAttribute("aria-expanded", "false");
    }
    menuBtn.addEventListener("click", function () {
      const open = drawer.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeDrawer);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDrawer();
    });
  }

  /* 4. Block Sort Factory interactive screenshot gallery */
  const galleryImg = document.getElementById("bsf-shot");
  const stepBtns = Array.from(document.querySelectorAll(".gallery-step"));
  const prevBtn = document.getElementById("bsf-prev");
  const nextBtn = document.getElementById("bsf-next");

  if (galleryImg && stepBtns.length > 0) {
    let activeIdx = 0;

    function renderShot(idx, langOverride) {
      activeIdx = (idx + stepBtns.length) % stepBtns.length;
      const lang = langOverride || body.dataset.lang || "en";
      const btn = stepBtns[activeIdx];
      const src = lang === "ko" ? btn.dataset.ko : btn.dataset.en;
      const alt = lang === "ko" ? btn.dataset.altKo : btn.dataset.altEn;

      if (src) galleryImg.setAttribute("src", src);
      if (alt) galleryImg.setAttribute("alt", alt);

      stepBtns.forEach(function (el, i) {
        const isCurrent = i === activeIdx;
        el.classList.toggle("is-active", isCurrent);
        el.setAttribute("aria-pressed", isCurrent ? "true" : "false");
      });
    }

    window.__mfRefreshGallery = function (lang) {
      renderShot(activeIdx, lang);
    };

    stepBtns.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        renderShot(idx);
      });
    });
    if (prevBtn) {
      prevBtn.addEventListener("click", function () { renderShot(activeIdx - 1); });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () { renderShot(activeIdx + 1); });
    }

    renderShot(0);
  }

  /* 5. One-click email copy button */
  const copyBtn = document.getElementById("copy-email");
  if (copyBtn && navigator.clipboard) {
    copyBtn.addEventListener("click", function () {
      const email = copyBtn.dataset.email || "mongforest.help@gmail.com";
      navigator.clipboard.writeText(email).then(function () {
        const isKo = body.dataset.lang === "ko";
        const prevHtml = copyBtn.innerHTML;
        copyBtn.textContent = isKo ? "복사됨 ✓" : "Copied ✓";
        setTimeout(function () {
          copyBtn.innerHTML = prevHtml;
        }, 1800);
      }).catch(function () {});
    });
  }

  /* 6. Gentle scroll reveal */
  const reveals = document.querySelectorAll(".reveal");
  if (reveals.length > 0 && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { observer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }
})();
