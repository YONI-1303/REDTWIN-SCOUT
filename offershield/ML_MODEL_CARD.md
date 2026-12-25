# Model card: OfferShield signal classifier

- Model: binary logistic regression over 20 interpretable indicator features.
- Initial training examples: hand-authored synthetic messages spanning suspicious and more credible patterns.
- Purpose: rank warning-signal patterns for a human review workflow.
- Not designed to determine legal fraud, prove legitimacy, or replace official-source verification.
- Synthetic evaluation metrics are not reported as real-world performance.
- Known limitations: domain and language bias; incomplete coverage of scam tactics; context and sarcasm errors; poor calibration outside the synthetic seed examples.
- Deployment requirement before real use: collect properly consented and labelled data across countries, languages, categories and benign/suspicious cases; run independent evaluation; test false positives/negatives; monitor drift; provide a clear appeal/correction process.
