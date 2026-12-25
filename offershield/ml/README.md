# OfferShield model training

The browser app uses a compact logistic-regression model over 20 interpretable text indicators. Its training examples are synthetic, hand-authored scenarios, not a real-world corpus. To reproduce the exported coefficients, install numpy and scikit-learn and run `python train_model.py`. The script intentionally prints a warning that its test metrics are synthetic-only. Do not present those metrics as evidence of real-world scam-detection accuracy.
