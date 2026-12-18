# Retroactive review of the Pages CMS work, 2026-12-18 (bin/review, gemini-4-neon-high)

Range 323578a..ee842b2. Verdict REJECT. Lead's verification:
- 1 (Pages CMS schema): **false positive**, checked against pagescms.org/docs: list: true on type: file, media.rename/maxsize and settings.commit.identity are all documented.
- 2–7: **real, fixed** with tests in tests/build.spec.js (section 'review findings 2026-12-18').

---

1. .pages.yml:120-124 (also .pages.yml:7-8, .pages.yml:141-143) [HIGH]
Invalid Pages CMS configuration schema for the gallery file and unsupported top-level/media options. In Pages CMS, list: true is only valid on a field (such as a type: object field), not on a content entry with type: file; a type: file entry expects a root JSON object whose keys match fields, whereas assets/photos/gallery.json is a root-level JSON array. Opening Galleria in Pages CMS will either fail config validation or load the file as a single object form and save a JSON object instead of an array, breaking tools/build.mjs on the next deploy. In addition, media.rename (line 7), media.maxsize (line 8), and settings.commit (lines 141-143) are not valid Pages CMS schema properties and will trigger config validation errors/warnings when Pages CMS parses .pages.yml.

2. tools/build.mjs:120-123 [HIGH]
Template corruption and injection via gallery captions. First, line 120 passes a string (`$1\n${figures.join('\n')}$2`) instead of a callback to String.prototype.replace; if any gallery title, place, or credit contains JS replacement patterns such as $', $&, $`, $1, or $2, replace() expands them (for example, $' splices the rest of index.html including closing tags directly into alt="..." and <figcaption>), publishing broken HTML without failing the build. Second, gallery figures are inserted before the {{key}} replacement pass on line 122, so a gallery caption containing {{services}} injects raw <li>...</li> markup into alt="..." and <figcaption>, and an unknown {{word}} fails the build with a misleading "site.json is missing: word" error.

3. tools/build.mjs:53-56, tools/build.mjs:77-83, site/index.html:59-60 [MEDIUM]
Bad or omitted CMS values for contact links and services silently publish broken output instead of failing the build:
- phone: tools/build.mjs:81 strips non-digit/non-+ characters without checking that digits remain (or rejecting extra numbers). Input like "soita" passes the non-empty check and publishes a broken href="tel:" link; adding hours like "+358 44 567 4986 (9-17)" produces tel:+358445674986917.
- instagram: tools/build.mjs:82-83 does not validate the extracted handle. Input "@" or "https://www.instagram.com/" passes the non-empty check and publishes href="https://www.instagram.com//"; an Instagram Share URL with query params (e.g. "https://www.instagram.com/laatusuunnittelu/?igsh=abc") or a scheme-less URL ("instagram.com/laatusuunnittelu") is percent-encoded into a 404 URL. Furthermore, because site/index.html only uses {{instagram_url}} (never {{instagram}}), omitting the instagram key from content/site.json bypasses both Object.entries(site) (line 53) and the missing check (line 122), silently publishing href="https://www.instagram.com//".
- services: omitting the services key from content/site.json similarly sets texts.services = "" on line 78, bypassing the missing check and publishing an empty <ul class="services"></ul>.
- email: site/index.html:59 builds href="mailto:{{email}}" with no email validation; pasting "mailto:lassi@laatusuunnittelu.fi" publishes href="mailto:mailto:lassi@laatusuunnittelu.fi", and spaces or missing "@" publish a broken mailto link.

4. site/css/style.css:43, site/css/style.css:65-66, site/css/style.css:75, site/css/style.css:80, site/css/style.css:84-88, tools/build.mjs:70-72 [MEDIUM]
Automatic light/dark text contrast fails WCAG AA (4.5:1) on a built-in CMS preset and breaks badly on valid custom colours:
- Selecting the built-in .pages.yml:38 preset card_color: "#6b7a4f" ("Oliivi (tumma)", relative luminance 0.1761) triggers on-dark, where .hero.on-dark .intro uses rgba(255, 255, 255, .8) (16px text), yielding ~3.62:1 contrast (below WCAG AA 4.5:1).
- tools/build.mjs:72 switches at luminance 0.18 (where only pure black/white reach ~4.58:1), while style.css uses muted colours (.intro #2c3a34, .invite #ccc/#333, .company #9aa/#555). With a custom contact_color near the boundary such as #6b7a4f (on-dark), .company (#9aa) drops to ~1.92:1 and .invite (#ccc) to ~2.89:1.
- site/css/style.css:65 sets #yhteystiedot h2 to var(--card) and line 88 only overrides it to #fff when both cards are on-dark. Pairing an on-dark contact_color (e.g. #6b7a4f, L=0.176) with an on-light card_color near the threshold (e.g. #808080, L=0.216) renders the contact heading at ~1.18:1 contrast (virtually invisible).

5. site/css/style.css:58, tools/build.mjs:112 [LOW]
The rule .gallery figcaption span { display: block; } was removed from site/css/style.css, while .pages.yml:136-138 still exposes the optional credit field and tools/build.mjs:112 still emits <figcaption>${esc(alt)}<span>${esc(cr)}</span></figcaption> with no separator. If a photo credit is entered in Pages CMS (e.g. "Kuva Emmi K."), it renders concatenated inline with no space or line break ("Kierrätyskeskus, VantaaKuva Emmi K.").

6. site/css/style.css:61-72 [LOW]
Missing min-width: 0 on the CSS Grid children inside #yhteystiedot and .contact-links. Because body uses overflow-wrap: break-word (which does not reduce min-content width of grid/flex items) and .contact-links a has only ~214px of text room at 360px viewport width, entering an email address a few characters longer than the current one in Pages CMS (e.g. etunimi.sukunimi@laatusuunnittelu.fi) pushes the grid track wider than 360px and causes horizontal page scroll on mobile.

7. tools/build.mjs:110 [LOW]
Stale responsive image sizes attribute: sizes="(min-width: 768px) 22vw, 62vw" still reflects the removed horizontal strip layout, whereas site/css/style.css:52,93 now renders a 2-column grid (~46vw) below 900px and a 4-column grid (~23vw) from 900px. On 768-899px viewports (e.g. portrait tablets at 2x DPR), declaring 22vw causes browsers to choose the 600w image for slots needing ~700-800 physical pixels.

Verdict: REJECT
