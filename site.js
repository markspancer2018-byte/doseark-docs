(() => {
  const STORAGE_KEY = "dosearc_lang";
  const SUPPORTED_LANGS = new Set(["en", "uk"]);

  // Store default English strings captured from initial DOM
  const defaultStrings = new Map();

  function captureDefaults() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && !defaultStrings.has(key)) {
        defaultStrings.set(key, el.textContent);
      }
    });
    document.querySelectorAll("[data-i18n-content]").forEach((el) => {
      const key = el.getAttribute("data-i18n-content");
      if (key && !defaultStrings.has(key)) {
        defaultStrings.set(key, el.getAttribute("content") || "");
      }
    });
  }

  function resolveInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get("lang") || "").toLowerCase().slice(0, 2);
    if (SUPPORTED_LANGS.has(urlLang)) {
      return urlLang;
    }

    try {
      const saved = (localStorage.getItem(STORAGE_KEY) || "").toLowerCase();
      if (SUPPORTED_LANGS.has(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access restrictions
    }

    // Strictly support EN + UK (never auto-select or support 'ru')
    const langs = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || "en"];

    for (const raw of langs) {
      const code = String(raw).toLowerCase().slice(0, 2);
      if (code === "uk") {
        return "uk";
      }
      if (code === "en") {
        return "en";
      }
    }
    return "en";
  }

  function applyLang(lang, persist = true) {
    const normalized = SUPPORTED_LANGS.has(lang) ? lang : "en";
    const dict = (window.DOSEARC_I18N && window.DOSEARC_I18N[normalized]) || {};

    document.documentElement.lang = normalized;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (!key) return;
      if (normalized === "uk" && Object.prototype.hasOwnProperty.call(dict, key)) {
        el.textContent = dict[key];
      } else if (defaultStrings.has(key)) {
        el.textContent = defaultStrings.get(key);
      }
    });

    document.querySelectorAll("[data-i18n-content]").forEach((el) => {
      const key = el.getAttribute("data-i18n-content");
      if (!key) return;
      if (normalized === "uk" && Object.prototype.hasOwnProperty.call(dict, key)) {
        el.setAttribute("content", dict[key]);
      } else if (defaultStrings.has(key)) {
        el.setAttribute("content", defaultStrings.get(key));
      }
    });

    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      const isMatch = btn.getAttribute("data-lang-btn") === normalized;
      btn.setAttribute("aria-pressed", String(isMatch));
    });

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, normalized);
      } catch {
        // Ignore storage errors
      }
    }
  }

  function setupResponsiveNavbar() {
    const nav = document.querySelector(".site-nav");
    const menu = document.getElementById("site-menu");
    const toggle = document.querySelector(".nav-toggle");
    if (!nav || !menu || !toggle) return;

    const supportsPopover = typeof menu.showPopover === "function";
    let lastMeasuredWidth = -1;

    function closeMenu() {
      if (supportsPopover) {
        if (menu.matches(":popover-open")) {
          menu.hidePopover();
        }
      } else {
        menu.classList.remove(":popover-open");
      }
    }

    function measureFit(force = false) {
      const currentWidth = nav.clientWidth;
      if (!force && currentWidth === lastMeasuredWidth) {
        return;
      }
      lastMeasuredWidth = currentWidth;

      if (force) {
        closeMenu();
      }
      nav.classList.remove("is-wide");
      nav.classList.add("is-measuring");

      const fits =
        nav.scrollWidth <= nav.clientWidth + 1 &&
        menu.scrollWidth <= menu.clientWidth + 1;

      nav.classList.remove("is-measuring");
      nav.classList.toggle("is-wide", fits);
      toggle.setAttribute("aria-hidden", String(fits));

      if (fits) {
        closeMenu();
      }
    }

    if (!supportsPopover) {
      toggle.addEventListener("click", (event) => {
        event.stopPropagation();
        menu.classList.toggle(":popover-open");
      });
      document.addEventListener("click", (event) => {
        if (!nav.contains(event.target)) {
          menu.classList.remove(":popover-open");
        }
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          menu.classList.remove(":popover-open");
        }
      });
    }

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => measureFit(false));
      ro.observe(nav);
    } else {
      window.addEventListener("resize", () => measureFit(false));
    }

    window.addEventListener("dosearc:langchange", () => measureFit(true));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => measureFit(true));
    }
    measureFit(true);
  }

  document.addEventListener("DOMContentLoaded", () => {
    captureDefaults();
    const initial = resolveInitialLang();
    applyLang(initial, false);

    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetLang = btn.getAttribute("data-lang-btn") || "en";
        applyLang(targetLang, true);
        window.dispatchEvent(new CustomEvent("dosearc:langchange"));
      });
    });

    setupResponsiveNavbar();
  });
})();
