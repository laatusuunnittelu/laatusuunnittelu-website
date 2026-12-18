# laatusuunnittelu.fi – new website (design)

## Why
Lasu (Lassi Heikkinen, interior & design studio, Helsinki) wants off Wix: a cleaner,
faster site with a light facelift. Same content as today, no new features.

## Goals
- Simple one-page site in Finnish: logo, services, project gallery, contact.
- Fast: static files, no framework, optimised images, no third-party trackers.
- **Works perfectly on mobile** (most visitors come from Instagram on phones):
  mobile-first layout, no horizontal scroll, tap targets ≥ 44px, readable text
  without zoom, gallery/lightbox usable with swipe and tap. Verified at 360, 390,
  768 and 1280px widths before launch.
- Easy to edit later: plain HTML/CSS anyone can open.
- Hosted free on GitHub Pages at laatusuunnittelu.fi, email keeps working.

## Non-goals
- Per-project pages, blog, CMS/admin panel, contact form, English version.
  (Possible later; the structure shouldn't block them.)

## Anti-goals
- Breaking lassi@laatusuunnittelu.fi (Google Workspace MX) during the DNS move.
- A site that looks heavier or slower than the Wix one.

## Approaches considered
1. **Plain HTML + CSS + a few lines of JS (chosen).** One `index.html`, nothing to
   build, nothing to break. Fits a one-pager.
2. Astro (static site generator). Worth it only with per-project pages; easy to
   migrate to later if that day comes.
3. Stay on a hosted builder (Wix/Squarespace). Rejected: getting off Wix is the point.

## Revision 2026-12-18 (afternoon): look "Minttu" (mockup 04f) goes live

- Header: only an "Ota yhteyttä" button (no text links, no top bar).
- Mint card (#bfe8d6, rounded): the wordmark big and centred, the bearded figure behind it at 7 % opacity, then "Kahviloista toimistoihin." and a one-line intro.
- Services as grey chips under the card.
- Gallery "Töitä": grid of rounded square photos, 2 columns on phones, 4 from 900 px; tap opens the lightbox.
- Contact: dark rounded card, "Moi!" + "Kerro ideastasi, niin suunnitellaan lisää.", big link buttons (phone, email, instagram), company line. No footer logo.
- Photo credits removed from the gallery at Lasu's request.

## Revision 2026-12-18 (Lasu's feedback) — supersedes the look/sections below
- **Look "A · like the old one, but cleaner":** close to the old Wix page. Thin black top bar
  (Lassi Heikkinen + phone), nav top-right (galleria, yhteystiedot, instagram). Hero: the
  "lasu / laatusuunnittelu" wordmark large and centred, the bearded illustration faint behind
  it, the six services centred below. Light geometric sans (Jost).
- **Gallery:** all 21 original photos from the old site (10 projects, captions and
  list in `assets/photos/gallery.json`) as a horizontal strip of
  tall cropped thumbnails, swipeable on phones; tapping opens the full uncropped photo.
- **Contact:** centred, labelled (puhelin / email / Y-tunnus) like the old site, plus Instagram.
- **Services:** "arkkitehtuuripienoismallit" replaced by "huonekalujen valmistus".

## Design decisions (v1, 2026-12-17)
- **Look: "B · Studio"** — white background, black text, thin black rule lines
  (technical-drawing feel), large lowercase headings in Space Grotesk. The script
  "lasu" logo sits top-left and provides the warmth against the strict grid.
- **Sections (one page, anchor nav):** header with logo + `galleria` / `yhteystiedot`
  → hero heading + services list (six services; "arkkitehtuuripienoismallit" replaced by "huonekalujen valmistus" on 2026-12-18) → gallery grid
  (project name + city captions, click to enlarge) → contact (Lassi, phone, email
  as `tel:`/`mailto:` links, Y-tunnus 2882669-9, Instagram) → footer.
- **Content:** carried over from the current site; Finnish only.
- **Logos (both used):** the "lasu / laatusuunnittelu" wordmark small in the header;
  the bearded-man-with-pipe illustration large in the hero (right half on desktop,
  above the heading on phones). Favicon from the illustration's face. Both traced
  from `assets/source/logo-original.png` and `assets/source/logo-illustration-original.png`
  to SVG; stray specks in the illustration (bottom edge, faint marks by the beard) removed.
- **Photos:** placeholders until Lasu sends originals; then resized to modern formats
  (AVIF/WebP + JPEG fallback) with lazy loading.
- **Hosting:** repo `laatusuunnittelu/laatusuunnittelu-website` (Lasu's account,
  Markus = collaborator). Lasu enables Pages + custom domain at launch.
- **DNS cutover (at Domainkeskus, after site is verified on github.io):** move
  nameservers off Wix; recreate GitHub Pages A/CNAME records and all five Google MX
  records; enable HTTPS; cancel Wix only after site + email verified.

## Left to the builder
- Exact type scale, spacing, mobile layout, lightbox details, favicon,
  meta/Open Graph tags, accessibility basics (alt texts, contrast, keyboard nav).

## Waiting on Lasu
- Original project photos (full size).
