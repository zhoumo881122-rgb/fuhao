import { categories, quickSymbols } from "./data.js";
import { ui } from "./i18n.js";
import { symbolLabels } from "./labels.js";

const localePaths = {
  "zh-CN": "/zh-cn/",
  "zh-TW": "/zh-tw/",
  en: "/en/",
  ja: "/ja/",
  ko: "/ko/",
  es: "/es/",
  fr: "/fr/",
  de: "/de/",
  pt: "/pt/",
  ru: "/ru/",
  ar: "/ar/",
  hi: "/hi/",
};

const localeNames = {
  "zh-CN": "简体中文",
  "zh-TW": "繁體中文",
  en: "English",
  ja: "日本語",
  ko: "한국어",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  pt: "Português",
  ru: "Русский",
  ar: "العربية",
  hi: "हिन्दी",
};

const browserLocale = navigator.language || window.FUHAO_DEFAULT_LOCALE || "zh-CN";
const normalizedLocale = pickLocale(window.FUHAO_LOCALE || browserLocale);
const t = ui[normalizedLocale] || ui.en;

if (window.FUHAO_AUTO_DETECT && !sessionStorage.getItem("fuhao-locale-detected")) {
  const detected = pickLocale(browserLocale);
  const target = localePaths[detected];
  if (target && target !== window.location.pathname.toLowerCase()) {
    sessionStorage.setItem("fuhao-locale-detected", "1");
    window.location.replace(target);
  }
}

let activeCategory = "popular";
let searchTerm = "";
let visibleItems = [];

const els = {
  languageSelect: document.querySelector("#languageSelect"),
  themeToggle: document.querySelector("#themeToggle"),
  searchInput: document.querySelector("#searchInput"),
  clearSearch: document.querySelector("#clearSearch"),
  quickCopy: document.querySelector("#quickCopy"),
  categoryList: document.querySelector("#categoryList"),
  currentCategory: document.querySelector("#currentCategory"),
  resultCount: document.querySelector("#resultCount"),
  symbolGrid: document.querySelector("#symbolGrid"),
  copySelection: document.querySelector("#copySelection"),
  toast: document.querySelector("#toast"),
  footerLanguages: document.querySelector("#footerLanguages"),
  year: document.querySelector("#year"),
};

init();

function init() {
  document.documentElement.lang = normalizedLocale;
  document.documentElement.dir = normalizedLocale === "ar" ? "rtl" : "ltr";
  els.year.textContent = new Date().getFullYear();
  hydrateText();
  hydrateLanguages();
  hydrateQuickCopy();
  hydrateCategories();
  bindEvents();
  restoreTheme();
  render();
}

function pickLocale(value) {
  if (!value) return "zh-CN";
  const lower = value.toLowerCase();
  if (lower.startsWith("zh-tw") || lower.startsWith("zh-hk") || lower.startsWith("zh-mo")) return "zh-TW";
  if (lower.startsWith("zh")) return "zh-CN";
  const base = lower.split("-")[0];
  return Object.keys(localePaths).find((key) => key.toLowerCase() === lower || key.toLowerCase() === base) || "en";
}

function hydrateText() {
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.dataset.i18n;
    if (t[key]) node.textContent = t[key];
  });
  document.querySelectorAll("[data-i18n-attr]").forEach((node) => {
    node.dataset.i18nAttr.split(",").forEach((pair) => {
      const [attr, key] = pair.split(":").map((item) => item.trim());
      if (attr && key && t[key]) node.setAttribute(attr, t[key]);
    });
  });
}

function hydrateLanguages() {
  els.languageSelect.innerHTML = Object.entries(localeNames)
    .map(([key, name]) => `<option value="${key}">${name}</option>`)
    .join("");
  els.languageSelect.value = normalizedLocale;

  els.footerLanguages.innerHTML = Object.entries(localeNames)
    .map(([key, name]) => `<a href="${localePaths[key]}" hreflang="${key}">${name}</a>`)
    .join("");
}

function hydrateQuickCopy() {
  els.quickCopy.innerHTML = quickSymbols
    .map((symbol) => `<button class="quick-chip" type="button" data-copy="${escapeAttr(symbol)}">${escapeHtml(symbol)}</button>`)
    .join("");
}

function hydrateCategories() {
  els.categoryList.innerHTML = categories
    .map((category) => {
      const name = getCategoryName(category);
      return `<button class="category-button" type="button" data-category="${category.id}">
        <span aria-hidden="true">${category.icon}</span>
        <span>${escapeHtml(name)}</span>
      </button>`;
    })
    .join("");
}

function bindEvents() {
  els.languageSelect.addEventListener("change", () => {
    window.location.href = localePaths[els.languageSelect.value] || "/";
  });

  els.themeToggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("fuhao-theme", next);
  });

  els.searchInput.addEventListener("input", () => {
    searchTerm = els.searchInput.value.trim().toLowerCase();
    render();
  });

  els.clearSearch.addEventListener("click", () => {
    els.searchInput.value = "";
    searchTerm = "";
    els.searchInput.focus();
    render();
  });

  els.categoryList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    render();
  });

  els.quickCopy.addEventListener("click", (event) => {
    const button = event.target.closest("[data-copy]");
    if (button) copyText(button.dataset.copy);
  });

  els.symbolGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-symbol]");
    if (button) copyText(button.dataset.symbol);
  });

  els.copySelection.addEventListener("click", () => {
    if (!visibleItems.length) return;
    copyText(visibleItems.map((item) => item.symbol).join(" "), t.copiedAll);
  });
}

function restoreTheme() {
  const stored = localStorage.getItem("fuhao-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = stored || (prefersDark ? "dark" : "light");
}

function render() {
  const selected = categories.find((category) => category.id === activeCategory) || categories[0];
  const sourceCategories = searchTerm ? categories : [selected];
  const rows = [];

  sourceCategories.forEach((category) => {
    parseItems(category.items).forEach((symbol) => {
      const label = getSymbolLabel(symbol, category);
      const haystack = `${symbol} ${label} ${category.id} ${category.keywords} ${getCategoryName(category)}`.toLowerCase();
      if (!searchTerm || haystack.includes(searchTerm)) {
        rows.push({ symbol, category, label });
      }
    });
  });

  visibleItems = dedupe(rows);
  els.currentCategory.textContent = searchTerm ? t.allSymbols : getCategoryName(selected);
  els.resultCount.textContent = visibleItems.length ? t.results.replace("{count}", visibleItems.length) : t.noResults;

  els.categoryList.querySelectorAll("[data-category]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.category === activeCategory && !searchTerm);
  });

  els.symbolGrid.innerHTML = visibleItems.length
    ? visibleItems
        .map((item) => {
          return `<button class="symbol-card" type="button" data-symbol="${escapeAttr(item.symbol)}" title="${escapeAttr(`${t.copied}: ${item.symbol} ${item.label}`)}">
            <span class="symbol-glyph">${escapeHtml(item.symbol)}</span>
            <span class="symbol-name">${escapeHtml(item.label)}</span>
          </button>`;
        })
        .join("")
    : `<div class="empty-state">${escapeHtml(t.noResults)}</div>`;
}

function parseItems(items) {
  if (Array.isArray(items)) return items;
  return items.match(/\([^)]+\)|\S+/gu) || [];
}

function dedupe(rows) {
  const seen = new Set();
  return rows.filter((row) => {
    if (seen.has(row.symbol)) return false;
    seen.add(row.symbol);
    return true;
  });
}

function getCategoryName(category) {
  return category.names[normalizedLocale] || category.names.en || category.id;
}

function getSymbolLabel(symbol, category) {
  const localeLabels = symbolLabels[normalizedLocale] || {};
  const zhLabels = symbolLabels["zh-CN"] || {};
  const enLabels = symbolLabels.en || {};
  return localeLabels[symbol] || (normalizedLocale.startsWith("zh") ? zhLabels[symbol] : enLabels[symbol]) || inferSymbolLabel(symbol, category);
}

function inferSymbolLabel(symbol, category) {
  if (category.id === "kaomoji") return normalizedLocale.startsWith("zh") ? "颜文字" : "kaomoji";
  if (category.id === "aesthetic") return normalizedLocale.startsWith("zh") ? "装饰符号" : "aesthetic symbol";
  return getCategoryName(category);
}

async function copyText(text, message = `${t.copied}: ${text}`) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
  showToast(message);
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove("is-visible"), 1800);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("'", "&#39;");
}
