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

## Evidence Engine v1
The optional Evidence Engine accepts a public HTTPS page URL supplied by the user. A Vercel serverless endpoint fetches readable HTML/text from that URL and returns extracted page text to the browser. The endpoint sends only the source URL; the pasted message is not uploaded. Claim extraction and comparison run in the browser for application deadlines, fees, eligibility, award/funding claims, certificate claims, an optional claimed-organization name mention check, and an optional sender-email/source-domain comparison. Each result shows the message excerpt, source excerpt, status and explanation. A report can be downloaded.

The source is **user-supplied and not independently authenticated**. A matching phrase is not proof that the source belongs to the named organization, is current, or is trustworthy. Page extraction is best-effort and may miss JavaScript-rendered, PDF, image, login-protected or bot-protected content. The rule-based comparison can make false matches or miss context; conflicting dates may refer to different milestones. `SUPPORTED` means the wording was found on the supplied page, not that the claim is guaranteed true. `NOT FOUND` means only that no match was detected in the extracted page text. The API limits requests to public HTTPS hostnames, port 443, safe public IP resolutions, a 1.5 MB response and three redirects; it applies a lightweight per-instance rate limit. No content is stored in a database.

## Privacy & limitations
The original local scanner still analyzes pasted message text in the browser. The optional evidence check sends only the source URL to the fetch endpoint; the pasted offer text and page comparison remain in the browser. URL signal checks still inspect structure locally. The prototype does not query reputation databases, verify legal status or certify an offer as safe. A low signal score is not proof of legitimacy. Passwords, one-time codes, recovery codes, bank logins and unnecessary identity documents should never be sent to an offer contact.

## Run locally
```bash
npm install
npm run dev
```

Built as a student prototype for ForgeHacks December 2026 — AI + Cybersecurity.
