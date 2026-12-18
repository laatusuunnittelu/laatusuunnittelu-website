# laatusuunnittelu.fi

One-page website for Lasu laatusuunnittelu. Plain HTML/CSS with a small gallery script, hosted on GitHub Pages.

```
site/            ← page source (published via dist/ after `npm run build`)
  index.html     ← page layout; texts are {{placeholders}} filled from content/site.json
  css/style.css
  js/gallery.js  ← photo viewer (tap, swipe, arrow keys)
  img/           ← logos, favicon
dist/            ← built site (generated, not in git)
assets/source/   ← original logo PNGs
content/site.json ← all page texts (edited in Pages CMS → Sivuston tekstit)
assets/photos/   ← original project photos + gallery.json (edited in Pages CMS → Galleria)
.pages.yml       ← Pages CMS configuration
tools/           ← scripts that generate site/img/
tests/           ← layout, mobile and gallery tests
```

## Editing

- **Texts (the easy way):** https://app.pagescms.org → *Sivuston tekstit*: headline, intro, services,
  section titles, the two card colours (text colour adapts automatically), contact details, search-engine title and description. *Save*; the site updates in about a minute.
  Behind the scenes they live in `content/site.json`; the build fills them into `site/index.html` (`{{key}}`),
  makes the phone and Instagram links, and stops with a message if a text is empty.
- **Layout/styles:** edit `site/index.html` / `site/css/style.css` and push to `main`.
- **Gallery (the easy way):** sign in at https://app.pagescms.org with GitHub → *Galleria*. Add, remove,
  reorder photos and edit captions; *Save*. The site updates in about a minute.
  Behind the scenes: originals live in `assets/photos/`, order and captions in `assets/photos/gallery.json`,
  and GitHub Actions runs `npm run build`, which makes the web sizes and writes the gallery into the page.
  If a save breaks something (e.g. a missing photo), the build stops with a message under the repo's
  *Actions* tab and the live site stays as it was.
- **Logos:** `npm run logos` re-traces `assets/source/*.png` into SVG.

## Running locally

```bash
npm install
npx playwright install chromium webkit   # first time only
npm run serve      # builds, then http://localhost:4173 (tests use their own server on 4174)
npm test           # layout at 360/390/768/1280px, gallery, metadata
```

## Publishing (one-time setup, repo owner)

1. Repo **Settings → Pages → Source: GitHub Actions**. Every push to `main` then builds and deploys `dist/`.
2. Test at `https://laatusuunnittelu.github.io/laatusuunnittelu-website/`.
3. When ready for the real domain: **Settings → Pages → Custom domain:** `laatusuunnittelu.fi`, then do the DNS switch below.

## DNS switch (Domainkeskus)

Email (`lassi@laatusuunnittelu.fi`, Google Workspace) depends on the MX records below. They were copied from the live Wix zone on 2026-12-17, when it had no TXT records (no SPF, DKIM or DMARC).

| Type  | Name | Value |
|-------|------|-------|
| A     | @    | 185.199.108.153 |
| A     | @    | 185.199.109.153 |
| A     | @    | 185.199.110.153 |
| A     | @    | 185.199.111.153 |
| CNAME | www  | laatusuunnittelu.github.io |
| MX 10 | @    | aspmx.l.google.com |
| MX 20 | @    | alt1.aspmx.l.google.com |
| MX 30 | @    | alt2.aspmx.l.google.com |
| MX 40 | @    | alt3.aspmx.l.google.com |
| MX 50 | @    | alt4.aspmx.l.google.com |

1. Right before switching, export or screenshot **every** record in the Wix DNS panel and recreate any not listed here (especially TXT: SPF, `google._domainkey`, DMARC, site verification). Then add the records above in Domainkeskus DNS management.
2. Change the nameservers from `ns2/ns3.wixdns.net` to Domainkeskus's own.
3. Wait until `dig laatusuunnittelu.fi` shows the GitHub IPs, then tick **Enforce HTTPS** in Settings → Pages.
4. Check the site and send a test email to lassi@laatusuunnittelu.fi.
5. Only then cancel the Wix plan.
