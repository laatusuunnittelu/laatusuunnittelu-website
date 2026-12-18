# Domain switch checklist: laatusuunnittelu.fi → GitHub Pages

Goal: laatusuunnittelu.fi shows the new site, and email to lassi@laatusuunnittelu.fi keeps working throughout.

**Who is needed:** whoever has the **Domainkeskus** login, whoever has the **Wix** login, and **Lasu** (GitHub settings).
**Time:** about 30 minutes of work, then 1–24 hours waiting for DNS to update. Start in the morning.
**Rollback:** until step 8, nothing has changed. After step 8, switching the nameservers back to Wix (`ns2.wixdns.net`, `ns3.wixdns.net`) restores the old site, as long as the Wix plan is still active.

---

## Before you start

- [ ] **1. The new site works** at https://laatusuunnittelu.github.io/laatusuunnittelu-website/. Check it on a phone too.
- [ ] **2. Save the current DNS records from Wix.** Wix → Domains → laatusuunnittelu.fi → **Manage DNS records**. Screenshot every section (A, CNAME, MX, TXT, others).
  On 2026-12-17 the domain had only the A, CNAME and MX records. **If there are now TXT records** (e.g. `v=spf1…`, `google._domainkey`, `_dmarc`, `google-site-verification`), write them down: they must be recreated in step 6.
- [ ] **3. Note the MX records** (email). They should be these five:

  | Priority | Mail server |
  |---|---|
  | 10 | aspmx.l.google.com |
  | 20 | alt1.aspmx.l.google.com |
  | 30 | alt2.aspmx.l.google.com |
  | 40 | alt3.aspmx.l.google.com |
  | 50 | alt4.aspmx.l.google.com |

  If Wix shows something different, use what Wix shows.

## Domainkeskus: prepare the new DNS

- [ ] **4. Log in to Domainkeskus** → laatusuunnittelu.fi. Find the DNS / nameserver settings.
  - If Domainkeskus offers **its own DNS service / DNS editor**, use it (steps 5–6).
  - If it doesn't, stop here and tell Claude. The fallback is Cloudflare's free DNS, which takes the same steps with a different editor.
- [ ] **5. Turn on Domainkeskus DNS for the domain** (sometimes called "use Domainkeskus nameservers" or "DNS hosting"). **Do not save the nameserver change yet** if the editor lets you add records first. If it switches immediately, go straight to step 6 quickly; email may bounce for a few minutes until the MX records are in.
- [ ] **6. Add these records** (TTL: default or 3600):

  | Type | Name / host | Value | Priority |
  |---|---|---|---|
  | A | @ (empty) | 185.199.108.153 | |
  | A | @ (empty) | 185.199.109.153 | |
  | A | @ (empty) | 185.199.110.153 | |
  | A | @ (empty) | 185.199.111.153 | |
  | CNAME | www | laatusuunnittelu.github.io | |
  | MX | @ (empty) | aspmx.l.google.com | 10 |
  | MX | @ (empty) | alt1.aspmx.l.google.com | 20 |
  | MX | @ (empty) | alt2.aspmx.l.google.com | 30 |
  | MX | @ (empty) | alt3.aspmx.l.google.com | 40 |
  | MX | @ (empty) | alt4.aspmx.l.google.com | 50 |
  | TXT | *(any found in step 2)* | *(copy exactly)* | |

  - [ ] Double-check: 4 × A, 1 × CNAME, 5 × MX (and any TXT records).
  - [ ] If Domainkeskus pre-filled its own A / MX / CNAME records (for example a parking page or their own mail), **delete them**.

## GitHub (Lasu)

- [ ] **7. Lasu:** repo → **Settings → Pages → Custom domain** → type `laatusuunnittelu.fi` → **Save**.
  The DNS check will say it's failing or pending. That's expected until DNS updates.
  *(From now on, the github.io test address forwards to laatusuunnittelu.fi, which still shows the old Wix site until step 8 takes effect.)*

## Switch

- [ ] **8. Domainkeskus: change the nameservers** from `ns2.wixdns.net` / `ns3.wixdns.net` to Domainkeskus's own nameservers. Save. Write down the time: ______

## Wait and verify (1–24 h)

- [ ] **9. Check that DNS has updated.** On Markus's Mac (or ask Claude to run it):
  ```
  dig +short NS laatusuunnittelu.fi     # → Domainkeskus nameservers, not wixdns
  dig +short A  laatusuunnittelu.fi     # → the four 185.199.x.153 addresses
  dig +short MX laatusuunnittelu.fi     # → the five google.com servers
  ```
  Or check with a web tool such as dnschecker.org.
- [ ] **10. Email test, both directions:**
  - [ ] Send an email from another account (e.g. Gmail) **to** lassi@laatusuunnittelu.fi. It arrives.
  - [ ] Send **from** lassi@laatusuunnittelu.fi to another account. It arrives, and not in spam.
- [ ] **11. Lasu:** Settings → Pages: the DNS check shows ✓. Tick **Enforce HTTPS**. The certificate can take up to an hour; the box stays greyed out until then.
- [ ] **12. Site test:**
  - [ ] https://laatusuunnittelu.fi shows the new site with a padlock.
  - [ ] https://www.laatusuunnittelu.fi forwards to it.
  - [ ] http://laatusuunnittelu.fi (no s) forwards to https.
  - [ ] Check it on a phone using mobile data, not wifi.

## Afterwards

- [ ] **13. Wait a few days** with everything working, then **cancel the Wix plan.** The domain is at Domainkeskus, and Google Workspace is billed directly by Google (Lasu confirmed on 2026-12-18), so cancelling Wix affects neither.
- [ ] **14. Optional:** Lasu's GitHub **profile settings → Pages → Add a verified domain** → add the TXT record it gives in Domainkeskus. This stops anyone else from using the domain on GitHub.

---

**If something goes wrong:**
- **Email stopped:** check the MX records in Domainkeskus against the table in step 3.
- **The site shows a GitHub 404:** check the custom domain in step 7 and that the A records are exactly right.
- **Anything else:** switch the nameservers back to Wix (see Rollback above) and figure it out calmly.
