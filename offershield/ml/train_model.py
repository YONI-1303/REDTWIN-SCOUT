"""Re-train the small, interpretable OfferShield logistic-regression signal model.

This script uses synthetic, hand-authored scenarios only. Its evaluation is a
sanity check on synthetic data, not a real-world performance claim.
Run: python -m pip install numpy scikit-learn && python train_model.py
"""
import json
import random
import re
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, roc_auc_score
from sklearn.model_selection import train_test_split

ROOT = Path(__file__).parent
SCENARIOS = json.loads((ROOT / "synthetic_scenarios.json").read_text(encoding="utf-8"))
PATTERNS = {
    "fee": [r"\bpay\b.{0,25}\b(fee|deposit|charge|processing|registration|transfer)\b", r"\b(application|registration|processing|placement)\s+fee\b"],
    "urgency": [r"\b(urgent|immediately|today|within \d+ hours?|right now|last chance|final notice|limited time|only \d+ seats?)\b"],
    "guaranteed": [r"\b(guaranteed|guarantee|pre-approved|selected without|no interview)\b"],
    "sensitive": [r"\b(passport|bank details|identity document|card information|national id)\b"],
    "private_chat": [r"\b(whatsapp|telegram|private chat|message us privately)\b"],
    "free_email": [r"@(?:gmail|yahoo|outlook|hotmail)\.com\b"],
    "shortener": [r"\b(bit\.ly|tinyurl|t\.co|cutt\.ly)\b"],
    "unrealistic_reward": [r"\$\s?\d{4,}|\b(free laptop|no experience)\b"],
    "vague_agent": [r"\b(agent|representative)\b.{0,30}\b(private|chat|telegram)\b"],
    "no_official": [r"\b(no official website|refuses to share|do not contact the official|no eligibility)\b"],
    "credential": [r"\b(password|one.time password|otp|verification code|banking login)\b"],
    "professional_detail": [r"\b(job description|curriculum|agenda|syllabus|interview|selection panel|privacy policy)\b"],
    "eligibility": [r"\b(eligible|eligibility|aged \d+|current students|requirements include)\b"],
    "official_org": [r"\b(university|city\.gov|company careers|official website|official domain|organizer website)\b"],
    "no_fee": [r"\b(no application fee|no fee is needed|free to apply)\b"],
    "crypto_giftcard": [r"\b(cryptocurrency|crypto|gift cards?)\b"],
    "secrecy": [r"\b(keep this confidential|keep this secret|do not tell|confidential)\b"],
    "high_salary": [r"\bhuge salary\b|\$\s?\d{4,}"],
    "interview": [r"\binterviews?\b"],
    "clear_terms": [r"\b(terms|refund|return policy|privacy policy|published rules)\b"],
}
FEATURES = list(PATTERNS)


def vectorize(text):
    text = text.lower()
    return [float(any(re.search(pattern, text, re.I) for pattern in PATTERNS[key])) for key in FEATURES]


def main():
    random.seed(17)
    x, y = [], []
    for label, group in ((1, SCENARIOS["suspicious"]), (0, SCENARIOS["legitimate"])):
        for text in group:
            for _ in range(12):
                row = vectorize(text)
                if random.random() < 0.12:
                    index = random.randrange(len(row))
                    row[index] = 1 - row[index]
                x.append(row)
                y.append(label)

    x_train, x_test, y_train, y_test = train_test_split(
        np.asarray(x), np.asarray(y), test_size=0.25, random_state=17, stratify=y
    )
    model = LogisticRegression(C=0.8, max_iter=1000, class_weight="balanced")
    model.fit(x_train, y_train)
    print("SYNTHETIC TEST ONLY — NOT REAL-WORLD VALIDATION")
    print("AUC:", round(float(roc_auc_score(y_test, model.predict_proba(x_test)[:, 1])), 4))
    print(classification_report(y_test, model.predict(x_test), zero_division=0))
    print(json.dumps({
        "features": FEATURES,
        "weights": [round(float(value), 4) for value in model.coef_[0]],
        "bias": round(float(model.intercept_[0]), 4),
    }, indent=2))


if __name__ == "__main__":
    main()
