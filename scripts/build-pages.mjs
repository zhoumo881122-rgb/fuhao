import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ui } from "../assets/i18n.js";
import { defaultLocale, locales, publisherId, siteUrl } from "../site.config.mjs";

const root = dirname(fileURLToPath(new URL("../site.config.mjs", import.meta.url)));
const now = new Date().toISOString().slice(0, 10);
const assetVersion = "20260529-4";

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function alternateLinks(currentKey) {
  const links = Object.entries(locales)
    .map(([key, locale]) => {
      return `    <link rel="alternate" hreflang="${key}" href="${siteUrl}${locale.path}">`;
    })
    .join("\n");
  return `${links}\n    <link rel="alternate" hreflang="x-default" href="${siteUrl}/">`;
}

function html(localeKey, canonicalPath = locales[localeKey].path) {
  const locale = locales[localeKey];
  const text = ui[localeKey] || ui.en;
  const dir = localeKey === "ar" ? "rtl" : "ltr";
  const canonicalUrl = `${siteUrl}${canonicalPath}`;
  const autoDetect = canonicalPath === "/";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: locale.title,
    url: canonicalUrl,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    inLanguage: localeKey,
  };

  return `<!doctype html>
<html lang="${localeKey}" dir="${dir}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(locale.title)}</title>
    <meta name="description" content="${esc(locale.description)}">
    <meta name="keywords" content="${esc(locale.keywords)}">
    <meta name="robots" content="index, follow, max-image-preview:large">
    <meta name="google-adsense-account" content="${publisherId}">
    <link rel="canonical" href="${canonicalUrl}">
${alternateLinks(localeKey)}
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="emoji vagatools">
    <meta property="og:title" content="${esc(locale.title)}">
    <meta property="og:description" content="${esc(locale.description)}">
    <meta property="og:url" content="${canonicalUrl}">
    <meta property="og:image" content="${siteUrl}/assets/og.svg">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(locale.title)}">
    <meta name="twitter:description" content="${esc(locale.description)}">
    <meta name="theme-color" content="#fff8ef">
    <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="stylesheet" href="/assets/styles.css?v=${assetVersion}">
    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}" crossorigin="anonymous"></script>
    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header">
      <nav class="nav" aria-label="Primary">
        <a class="brand" href="/" aria-label="emoji vagatools home">
          <span class="brand-mark">emoji</span>
          <span class="brand-text">vagatools</span>
        </a>
        <div class="nav-actions">
          <select id="languageSelect" class="language-select" aria-label="Language"></select>
          <button class="icon-button" id="themeToggle" type="button" aria-label="Toggle theme" title="Toggle theme">
            <span aria-hidden="true">◐</span>
          </button>
        </div>
      </nav>
    </header>

    <main id="main">
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow" data-i18n="eyebrow">${esc(text.eyebrow)}</p>
          <h1 data-i18n="headline">${esc(text.headline)}</h1>
          <p class="lead" data-i18n="lead">${esc(text.lead)}</p>
          <form class="search-wrap" role="search">
            <span class="search-icon" aria-hidden="true">⌕</span>
            <input id="searchInput" type="search" autocomplete="off" data-i18n-attr="placeholder:searchPlaceholder" placeholder="${esc(text.searchPlaceholder)}">
            <button id="clearSearch" class="icon-button search-clear" type="button" aria-label="Clear search" title="Clear search">×</button>
          </form>
          <div class="quick-copy" id="quickCopy" aria-label="Popular symbols"></div>
        </div>
        <aside class="hero-panel" aria-label="Copied preview">
          <div class="phone">
            <div class="phone-bar"></div>
            <div class="message incoming">Hello ✨</div>
            <div class="message outgoing">♡ ᕙ( •̀ ᗜ •́ )ᕗ 🚀</div>
            <div class="message incoming">Copy. Paste. Shine.</div>
          </div>
        </aside>
      </section>

      <section class="ad-band" aria-label="Advertisement">
        <ins class="adsbygoogle"
             style="display:block"
             data-ad-client="${publisherId}"
             data-ad-slot="5442813807"
             data-ad-format="auto"
             data-full-width-responsive="true"></ins>
        <script>
             (adsbygoogle = window.adsbygoogle || []).push({});
        </script>
      </section>

      <section class="content-shell">
        <aside class="sidebar" aria-label="Symbol categories">
          <div class="sidebar-title" data-i18n="categories">${esc(text.categories)}</div>
          <div id="categoryList" class="category-list"></div>
        </aside>
        <section class="results-area" aria-live="polite">
          <div class="section-head">
            <div>
              <h2 id="currentCategory" data-i18n="allSymbols">${esc(text.allSymbols)}</h2>
              <p id="resultCount" class="muted"></p>
            </div>
            <button id="copySelection" class="primary-button" type="button" data-i18n="copyVisible">${esc(text.copyVisible)}</button>
          </div>
          <div id="symbolGrid" class="symbol-grid"></div>
        </section>
      </section>

      <section class="seo-copy">
        <h2 data-i18n="seoTitle">${esc(text.seoTitle)}</h2>
        <p data-i18n="seoBody">${esc(text.seoBody)}</p>
      </section>
    </main>

    <div id="toast" class="toast" role="status" aria-live="polite"></div>

    <footer class="site-footer">
      <div>© <span id="year"></span> Fuhao VagaTools</div>
      <nav id="footerLanguages" aria-label="Language links"></nav>
    </footer>

    <script>window.FUHAO_LOCALE = "${localeKey}"; window.FUHAO_DEFAULT_LOCALE = "${defaultLocale}"; window.FUHAO_AUTO_DETECT = ${autoDetect};</script>
    <script type="module" src="/assets/app.js?v=${assetVersion}"></script>
  </body>
</html>
`;
}

async function writePage(pathname, content) {
  const filePath = join(root, pathname);
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, content, "utf8");
}

await writePage("index.html", html(defaultLocale, "/"));
await writePage("404.html", html(defaultLocale, "/"));

for (const key of Object.keys(locales)) {
  const out = locales[key].path.replace(/^\/|\/$/g, "");
  await writePage(join(out, "index.html"), html(key));
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
${Object.values(locales)
  .map(
    (locale) => `  <url>
    <loc>${siteUrl}${locale.path}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;

await writePage("sitemap.xml", sitemap);

const robots = `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;

await writePage("robots.txt", robots);
await writePage("CNAME", "fuhao.vagatools.com\n");
await writePage("ads.txt", "google.com, pub-9943771829287979, DIRECT, f08c47fec0942fa0\n");

console.log("Generated pages for", Object.keys(locales).length, "locales.");
