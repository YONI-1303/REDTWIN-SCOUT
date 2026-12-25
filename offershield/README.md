# OfferShield

**Check before you trust.** OfferShield is an explainable, privacy-first assistant that checks offers and messages across many categories: jobs, internships, scholarships, hackathons, grants, courses, events, deals, housing/services, account alerts and more.

## What it does
- Accepts pasted messages, links, and small text files (.txt, .md, .csv, .eml, .html).
- Runs a lightweight logistic-regression text-signal model in the browser.
- Adds explicit security rules for high-impact indicators such as credential requests, upfront payments, secrecy pressure and crypto/gift-card requests.
- Inspects URL structure locally: HTTPS, shorteners, punycode, raw IP hosts, personal-email domains, and selected brand/domain mismatches.
- Shows matched evidence, contextual indicators, practical next checks, recent local history, and downloadable reports.

## AI/ML transparency
The initial logistic-regression weights were fit on a small **synthetic, hand-authored scenario set** to make a working hackathon prototype. This is not a representative real-world scam dataset, and no accuracy claim is made. The score is an experimental signal index, **not** a probability of fraud. The explicit rule layer is separate and explainable. Real deployment would require a consented, diverse, independently labelled dataset, external validation, bias checks, and ongoing calibration.

## Evidence Engine v2 — broad claim coverage
The optional Evidence Engine accepts up to five public HTTPS pages supplied by the user, such as an announcement, rules, FAQ, eligibility page, contact page and application page. A Vercel serverless endpoint can fetch readable HTML/text and return extracted text to the browser. Only source URLs are sent during this fetch path; the pasted message is not uploaded. For sites that block automated fetching, users can paste text they have opened themselves; pasted source text is compared locally and is never uploaded. Claim extraction and comparison run in the browser.

The checker attempts to split the message into up to 40 individual statements and compare every extracted statement with passages from all supplied pages. It uses broad keyword/synonym matching plus selected structured comparisons for dates, currency amounts, fee/no-fee wording, age/grade, team size and duration. It can examine organization details, deadlines, fees, eligibility, prizes, benefits, certificates, participation formats, schedules, locations, application steps, roles, contact information, data/privacy terms, selection rules and other statements. Results include message excerpts, closest source excerpts, source-page links, status explanations, coverage counts and a downloadable full report. Statements above the 40-claim limit are explicitly marked NOT CHECKED.

SUPPORTED means a strong wording/topic match was found; CONFLICT means selected structured facts appear inconsistent and need human confirmation; NOT FOUND means no close passage was located in the pages supplied; NEEDS REVIEW means a possible but incomplete match; NOT CHECKED means a statement exceeded the processing limit. These are evidence-location signals, not truth or fraud verdicts.

The sources are **user-supplied and not independently authenticated**. A wording match does not prove that a page belongs to the named organization, is current or trustworthy. One page may not contain every claim, so provide multiple relevant pages and independently confirm the domains. Extraction may miss JavaScript-rendered, PDF, image, login-protected or bot-protected content. Some sites return HTTP 403 to automated requests; OfferShield does not disguise its requests or bypass those restrictions. Where permitted, users can copy public page text themselves and paste it into the local-only source-text field. Rule-based matching can miss paraphrases, misread context, compare different milestones or produce false matches and conflicts. Human review is essential.

The API accepts up to five public HTTPS pages per check, standard port 443 only, blocks restricted/private network IPs, limits each response to 1.5 MB, follows at most three redirects, applies an 8-second timeout and allows up to 30 source-check requests per minute per running function instance. When that limit is reached, the API returns a Retry-After time so the interface can explain when to retry. This lightweight in-memory limit is not a global account quota and can vary between serverless instances. It does not persist message or fetched page content in a database.
## Privacy & limitations
The original local scanner still analyzes pasted message text in the browser. The optional evidence check sends only source URLs to the fetch endpoint; the pasted offer text and page comparison remain in the browser. When the user supplies pasted source-page text instead, that text is also kept and compared entirely in the browser and no fetch request is made. URL signal checks still inspect structure locally. The prototype does not query reputation databases, verify legal status or certify an offer as safe. A low signal score is not proof of legitimacy. Passwords, one-time codes, recovery codes, bank logins and unnecessary identity documents should never be sent to an offer contact.

## Run locally
```bash
npm install
npm run dev
```

Built as a student prototype for ForgeHacks December 2026 — AI + Cybersecurity.
