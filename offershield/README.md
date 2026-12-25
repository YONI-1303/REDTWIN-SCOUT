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

## Privacy & limitations
The current demo analyzes text entirely in the browser. It does not upload content, inspect page contents, query reputation databases, verify an organization's legal status, or certify any offer as safe. URL checks inspect structure only. A low score is not proof of legitimacy. Users should independently locate and compare the organization's official website and published contact details. Passwords, one-time codes, recovery codes, bank logins and unnecessary identity documents should never be sent to an offer contact.

## Run locally
```bash
npm install
npm run dev
```

Built as a student prototype for ForgeHacks December 2026 — AI + Cybersecurity.
