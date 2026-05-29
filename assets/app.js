import { categories, quickSymbols } from "./data.js";
import { ui } from "./i18n.js";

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

const browserLocale = navigator.language || "zh-CN";
const locale = pickLocale(window.FUHAO_LOCALE || browserLocale);
const text = ui[locale] || ui.en;
const favorites = new Set(JSON.parse(localStorage.getItem("fuhao-favorites") || "[]"));
let recent = JSON.parse(localStorage.getItem("fuhao-recent") || "[]");
let activeCategory = "all";
let query = "";
let visible = [];

const $ = (selector) => document.querySelector(selector);
const els = {
  language: $("#languageSelect"),
  search: $("#searchInput"),
  clear: $("#clearSearch"),
  categories: $("#categoryList"),
  grid: $("#symbolGrid"),
  title: $("#currentCategory"),
  count: $("#resultCount"),
  copyVisible: $("#copyVisible"),
  quick: $("#quickSymbols"),
  toast: $("#toast"),
  footerLanguages: $("#footerLanguages"),
  year: $("#year"),
  theme: $("#themeToggle"),
  adBand: $(".ad-band"),
};

if (window.FUHAO_AUTO_DETECT && !sessionStorage.getItem("fuhao-locale-detected")) {
  const detected = pickLocale(browserLocale);
  const target = localePaths[detected];
  if (target && target !== location.pathname.toLowerCase()) {
    sessionStorage.setItem("fuhao-locale-detected", "1");
    location.replace(target);
  }
}

init();

function init() {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  hydrateText();
  hydrateLanguageSelect();
  hydrateQuick();
  bindEvents();
  restoreTheme();
  watchAdSlot();
  render();
}

function pickLocale(value) {
  const lower = String(value || "").toLowerCase();
  if (lower.startsWith("zh-tw") || lower.startsWith("zh-hk") || lower.startsWith("zh-mo")) return "zh-TW";
  if (lower.startsWith("zh")) return "zh-CN";
  const base = lower.split("-")[0];
  return Object.keys(localePaths).find((key) => key.toLowerCase() === base || key.toLowerCase() === lower) || "en";
}

function hydrateText() {
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const value = text[node.dataset.i18n];
    if (value) node.textContent = value;
  });
  document.querySelectorAll("[data-i18n-attr]").forEach((node) => {
    const [attr, key] = node.dataset.i18nAttr.split(":");
    if (text[key]) node.setAttribute(attr, text[key]);
  });
  els.year.textContent = new Date().getFullYear();
}

function hydrateLanguageSelect() {
  els.language.innerHTML = Object.entries(localeNames)
    .map(([key, name]) => `<option value="${key}">${name}</option>`)
    .join("");
  els.language.value = locale;
  els.footerLanguages.innerHTML = Object.entries(localeNames)
    .map(([key, name]) => `<a href="${localePaths[key]}" hreflang="${key}">${name}</a>`)
    .join("");
}

function hydrateQuick() {
  els.quick.innerHTML = quickSymbols
    .map((symbol) => `<button class="quick-chip" type="button" data-copy="${escapeAttr(symbol)}">${escapeHtml(symbol)}</button>`)
    .join("");
}

function bindEvents() {
  els.language.addEventListener("change", () => {
    location.href = localePaths[els.language.value] || "/";
  });
  els.search.addEventListener("input", () => {
    query = els.search.value.trim().toLowerCase();
    render();
  });
  els.clear.addEventListener("click", () => {
    els.search.value = "";
    query = "";
    els.search.focus();
    render();
  });
  els.categories.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    render();
  });
  els.grid.addEventListener("click", (event) => {
    const fav = event.target.closest("[data-favorite]");
    if (fav) {
      toggleFavorite(fav.dataset.favorite);
      return;
    }
    const card = event.target.closest("[data-symbol]");
    if (card) copy(card.dataset.symbol);
  });
  els.quick.addEventListener("click", (event) => {
    const button = event.target.closest("[data-copy]");
    if (button) copy(button.dataset.copy);
  });
  els.copyVisible.addEventListener("click", () => {
    if (visible.length) copy(visible.map((item) => item.symbol).join(" "), text.visibleCopied);
  });
  els.theme.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("fuhao-theme", next);
  });
}

function restoreTheme() {
  const saved = localStorage.getItem("fuhao-theme");
  document.documentElement.dataset.theme = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}

function watchAdSlot() {
  const ad = els.adBand?.querySelector(".adsbygoogle");
  if (!els.adBand || !ad) return;

  const hasLoadedAd = () => {
    const status = ad.getAttribute("data-ad-status");
    if (status === "unfilled") return false;
    if (status === "filled") return true;
    return Boolean(ad.querySelector("iframe"));
  };

  const update = () => {
    els.adBand.classList.toggle("is-collapsed", !hasLoadedAd());
  };

  window.setTimeout(update, 1800);
  window.setTimeout(update, 5000);

  if ("MutationObserver" in window) {
    const observer = new MutationObserver(update);
    observer.observe(ad, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-ad-status", "style"] });
  }
}

function render() {
  const all = flatten();
  const lists = [
    { id: "all", icon: "⌘", name: text.all, count: all.length },
    { id: "favorites", icon: "☆", name: text.favorite, count: favorites.size },
    { id: "recent", icon: "↺", name: text.recent, count: recent.length },
    ...categories.map((category) => ({ id: category.id, icon: category.icon, name: nameOf(category), count: category.items.length })),
  ];

  els.categories.innerHTML = lists
    .map((item) => `<button class="category-button ${item.id === activeCategory ? "is-active" : ""}" type="button" data-category="${item.id}">
      <span aria-hidden="true">${item.icon}</span><strong>${escapeHtml(item.name)}</strong><small>${item.count}</small>
    </button>`)
    .join("");

  visible = all.filter((item) => {
    if (activeCategory === "favorites" && !favorites.has(item.symbol)) return false;
    if (activeCategory === "recent" && !recent.includes(item.symbol)) return false;
    if (!["all", "favorites", "recent"].includes(activeCategory) && item.category.id !== activeCategory) return false;
    const haystack = `${item.symbol} ${item.label} ${item.en} ${nameOf(item.category)} ${item.category.keywords}`.toLowerCase();
    return !query || haystack.includes(query);
  });

  if (activeCategory === "recent") {
    visible.sort((a, b) => recent.indexOf(a.symbol) - recent.indexOf(b.symbol));
  }

  const current = lists.find((item) => item.id === activeCategory);
  els.title.textContent = query ? text.all : current?.name || text.all;
  els.count.textContent = visible.length ? text.results.replace("{count}", visible.length) : text.noResults;
  els.grid.innerHTML = visible.length
    ? visible.map(cardHtml).join("")
    : `<div class="empty-state">${escapeHtml(text.noResults)}</div>`;
}

function flatten() {
  const seen = new Set();
  const rows = [];
  for (const category of categories) {
    for (const item of category.items) {
      const [symbol, zh, en] = item;
      if (seen.has(symbol)) continue;
      seen.add(symbol);
      rows.push({ symbol, label: locale.startsWith("zh") ? zh : en, zh, en, category });
    }
  }
  return rows;
}

function cardHtml(item) {
  const active = favorites.has(item.symbol) ? "is-saved" : "";
  return `<button class="symbol-card" type="button" data-symbol="${escapeAttr(item.symbol)}" title="${escapeAttr(`${text.copy}: ${item.symbol} ${item.label}`)}">
    <span class="symbol-glyph">${escapeHtml(item.symbol)}</span>
    <span class="symbol-name">${escapeHtml(item.label)}</span>
    <span class="symbol-category">${escapeHtml(nameOf(item.category))}</span>
    <span class="favorite-dot ${active}" data-favorite="${escapeAttr(item.symbol)}" aria-label="${escapeAttr(text.favorite)}">☆</span>
  </button>`;
}

function nameOf(category) {
  return category.names[locale] || category.names.en || category.id;
}

async function copy(value, message = `${text.copied}: ${value}`) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
  recent = [value, ...recent.filter((item) => item !== value)].slice(0, 24);
  localStorage.setItem("fuhao-recent", JSON.stringify(recent));
  showToast(message);
  render();
}

function toggleFavorite(symbol) {
  if (favorites.has(symbol)) favorites.delete(symbol);
  else favorites.add(symbol);
  localStorage.setItem("fuhao-favorites", JSON.stringify([...favorites]));
  render();
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove("is-visible"), 1600);
}

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("'", "&#39;");
}
