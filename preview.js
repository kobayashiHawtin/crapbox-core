(() => {
  "use strict";

  const THEME_BASE = "https://kobayashihawtin.github.io/crapbox-core/";
  const THEMES = {
    ceramic: {
      file: "themes/ceramic.css",
      label: "CERAMIC",
    },
    aluminum: {
      file: "themes/aluminum.css",
      label: "ALUMINUM",
    },
    oled: {
      file: "themes/oled.css",
      label: "OLED",
    },
  };
  const LEGACY_THEMES = { a: "ceramic", b: "ceramic", c: "oled" };
  const VIEWS = new Set(["top", "article"]);

  const themeLink = document.getElementById("theme-css");
  const copyButton = document.getElementById("copy-import");
  const copyText = copyButton ? copyButton.querySelector(".sw-copy-text") : null;
  const urlLabel = document.getElementById("current-import-url");
  const liveRegion = document.getElementById("sw-live");
  const viewTop = document.getElementById("view-top");
  const viewArticle = document.getElementById("view-article");
  const filterEmpty = document.getElementById("filter-empty");
  const searchInput = document.querySelector(".navbar .col-search input");
  const searchForm = document.querySelector(".navbar .col-search .search-form");
  const themeButtons = Array.from(document.querySelectorAll("[data-theme]"));
  const viewButtons = Array.from(document.querySelectorAll("[data-view]"));
  const topCards = Array.from(document.querySelectorAll("#view-top .page-list-item"));

  let currentTheme = "ceramic";
  let currentView = "top";
  let copyResetTimer = 0;

  function resolveTheme(theme) {
    if (Object.prototype.hasOwnProperty.call(THEMES, theme)) return theme;
    if (Object.prototype.hasOwnProperty.call(LEGACY_THEMES, theme)) return LEGACY_THEMES[theme];
    return "ceramic";
  }

  function importSnippet(theme) {
    return `@import url("${THEME_BASE}${THEMES[theme].file}");`;
  }

  function syncUrl() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("theme", currentTheme);
      url.searchParams.set("view", currentView);
      window.history.replaceState(null, "", url);
    } catch {
      /* file:// and restricted contexts can reject history updates */
    }
  }

  function announce(message) {
    if (!liveRegion) return;
    liveRegion.textContent = "";
    window.setTimeout(() => {
      liveRegion.textContent = message;
    }, 30);
  }

  function setTheme(theme, options = {}) {
    const key = resolveTheme(theme);
    currentTheme = key;

    if (themeLink && themeLink.getAttribute("href") !== THEMES[key].file) {
      themeLink.setAttribute("href", THEMES[key].file);
    }

    themeButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.theme === key));
    });

    if (urlLabel) {
      urlLabel.textContent = THEMES[key].file;
      urlLabel.title = importSnippet(key);
    }

    if (copyButton) {
      copyButton.title = importSnippet(key);
    }

    if (copyText) {
      copyText.textContent = "@import COPY";
    }
    if (copyButton) {
      copyButton.classList.remove("is-copied");
    }

    document.title = `crapbox-core — ${THEMES[key].label} / Patch-Bank Spec Sheet`;

    if (options.announce !== false) {
      announce(`${THEMES[key].label} に切り替えました`);
    }
    if (options.sync !== false) {
      syncUrl();
    }
  }

  function setView(view, options = {}) {
    const key = VIEWS.has(view) ? view : "top";
    currentView = key;

    if (viewTop) viewTop.hidden = key !== "top";
    if (viewArticle) viewArticle.hidden = key !== "article";
    if (filterEmpty) filterEmpty.hidden = true;

    viewButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.view === key));
    });

    if (key === "top") {
      applyFilter({ switchView: false });
    }

    if (options.scroll !== false) {
      window.scrollTo(0, 0);
    }
    if (options.announce !== false) {
      announce(key === "top" ? "INDEX を表示しました" : "PAGE を表示しました");
    }
    if (options.sync !== false) {
      syncUrl();
    }
  }

  function applyFilter(options = {}) {
    if (!searchInput) return;
    const query = searchInput.value.trim().toLowerCase();

    if (query && currentView !== "top" && options.switchView !== false) {
      setView("top", { scroll: false, announce: false });
    }

    let visibleCount = 0;
    topCards.forEach((card) => {
      const haystack = `${card.dataset.pageTitle || ""} ${card.textContent || ""}`.toLowerCase();
      const matches = !query || haystack.includes(query);
      card.hidden = !matches;
      if (matches) visibleCount += 1;
    });

    if (filterEmpty) {
      filterEmpty.hidden = !(query && visibleCount === 0);
    }
  }

  function fallbackCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
    return copied;
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        /* fall through to the selection-based path */
      }
    }
    return fallbackCopy(text);
  }

  async function handleCopy() {
    if (!copyButton || !copyText) return;
    const snippet = importSnippet(currentTheme);
    const copied = await copyTextToClipboard(snippet);

    window.clearTimeout(copyResetTimer);
    copyButton.classList.toggle("is-copied", copied);
    copyText.textContent = copied ? "COPIED" : "COPY FAILED";

    if (copied) {
      announce(`${THEMES[currentTheme].label} の @import をコピーしました`);
    } else {
      announce("コピーできませんでした。URL を確認して手動でコピーしてください。");
    }

    copyResetTimer = window.setTimeout(() => {
      copyButton.classList.remove("is-copied");
      copyText.textContent = "@import COPY";
    }, 2200);
  }

  themeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setTheme(button.dataset.theme || "ceramic");
    });
  });

  viewButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setView(button.dataset.view || "top");
    });
  });

  if (copyButton) {
    copyButton.addEventListener("click", handleCopy);
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => applyFilter());
  }

  if (searchForm) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      applyFilter();
      if (searchInput) searchInput.focus();
    });
  }

  if (viewTop) {
    viewTop.addEventListener("click", (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const link = event.target.closest("a");
      if (!link) return;
      event.preventDefault();
      setView("article");
    });
  }

  const params = new URLSearchParams(window.location.search);
  const initialTheme = resolveTheme(params.get("theme") || "ceramic");
  const initialView = VIEWS.has(params.get("view")) ? params.get("view") : "top";

  setTheme(initialTheme, { announce: false, sync: false });
  setView(initialView, { announce: false, sync: false, scroll: false });
})();
