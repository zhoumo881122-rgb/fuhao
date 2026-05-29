# Fuhao Emoji & Symbols

Static multilingual emoji and symbol copy-paste site for `fuhao.vagatools.com`.

## Deploy on GitHub Pages

1. Push this folder to a GitHub repository.
2. In repository settings, enable GitHub Pages from the default branch root.
3. Point the domain DNS CNAME record to `<github-username>.github.io`.
4. Keep the included `CNAME` file with `fuhao.vagatools.com`.

## Update pages

Edit `site.config.mjs`, `assets/data.js`, or `assets/i18n.js`, then run:

```bash
node scripts/build-pages.mjs
```

The generated pages include hreflang, canonical URLs, sitemap, robots.txt, ads.txt and the AdSense script.
