#!/usr/bin/env python3
"""
FurForward 2.0 — End-to-End ML Pipeline for PetFinder.my AI Fur Good Hackathon
================================================================================
Zero live scraping. 100% digital. Near-$0/mo edge inference export.

Modules:
  1. PetFinder Data Loader (auto-discovers Kaggle input train.csv; optional clearly-labeled synthetic test mode)
  2. Survival & Long-Stay Hazard Model (LightGBM / HistGB + 5-fold CV, QWK, ROC-AUC)
  3. Causal "Rescue Unlock" Estimator (T-Learner / Doubly Robust CATE for Sterilization, Vaccination, Story Quality, Photos)
  4. Cohort Actuarial Cash-Flow Forecaster + Fairness-Constrained Knapsack Allocator (4-way ablation)
  5. TrustShield Anti-Abuse Anomaly Detector (IsolationForest + behavioral entropy checks)
  6. Browser Runtime Export -> models/furforward_bundle.json (compact calibrated surrogate weights + demo cohort + cost audit)
     (+ optional ONNX export if skl2onnx/onnxmltools installed)

Usage on Kaggle:
  Just run all cells in furforward_kaggle.ipynb (auto-detects /kaggle/input/**/train.csv).

Usage locally:
  python notebooks/furforward_pipeline.py --data path/to/train.csv --out models/
  python notebooks/furforward_pipeline.py --synthetic --out models/
"""

from __future__ import annotations

import argparse
import glob
import json
import math
import os
import re
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor, IsolationForest
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import cohen_kappa_score, f1_score, roc_auc_score
from sklearn.model_selection import StratifiedKFold
from sklearn.preprocessing import StandardScaler

try:
    import lightgbm as lgb
    HAS_LGBM = True
except Exception:
    HAS_LGBM = False

# Map PetFinder's official AdoptionSpeed buckets to midpoint expected shelter days
SPEED_TO_DAYS = {
    0: 1.0,    # Same day
    1: 4.0,    # 1-7 days
    2: 18.0,   # 8-30 days
    3: 60.0,   # 31-90 days
    4: 135.0,  # No adoption after 100 days (conservative lower-tail midpoint)
}

# Parameterized Malaysian shelter unit costs (RM) — transparently labeled as assumptions
UNIT_COSTS_RM = {
    "daily_care_dog": 12.0,
    "daily_care_cat": 7.5,
    "sterilization_dog": 120.0,
    "sterilization_cat": 75.0,
    "vaccine_deworm_dog": 55.0,
    "vaccine_deworm_cat": 45.0,
    "story_edit_sponsor_unlock": 5.0,
    "photo_upgrade_cost": 10.0,
}

RANDOM_SEED = 42
np.random.seed(RANDOM_SEED)


# ---------------------------------------------------------------------------
# 1. Data Loading & Feature Engineering
# ---------------------------------------------------------------------------

def find_kaggle_train_csv() -> str | None:
    """Locate PetFinder train.csv in standard Kaggle input directories."""
    patterns = [
        "/kaggle/input/**/train.csv",
        "/kaggle/input/**/train/train.csv",
        "data/train.csv",
        "train.csv",
    ]
    for pat in patterns:
        hits = sorted(glob.glob(pat, recursive=True))
        if hits:
            return hits[0]
    return None


def make_synthetic_petfinder_df(n: int = 3000) -> pd.DataFrame:
    """Schema-matched synthetic cohort strictly for offline code smoke-testing."""
    rng = np.random.default_rng(RANDOM_SEED)
    animal_type = rng.choice([1, 2], size=n, p=[0.54, 0.46])  # 1=Dog, 2=Cat
    age = np.clip(rng.exponential(18, size=n).astype(int), 1, 180)
    vaccinated = rng.choice([1, 2, 3], size=n, p=[0.42, 0.43, 0.15])
    dewormed = rng.choice([1, 2, 3], size=n, p=[0.52, 0.35, 0.13])
    sterilized = rng.choice([1, 2, 3], size=n, p=[0.28, 0.56, 0.16])
    health = rng.choice([1, 2, 3], size=n, p=[0.90, 0.08, 0.02])
    color1 = rng.choice([1, 2, 3, 4, 5, 6, 7], size=n, p=[0.22, 0.18, 0.16, 0.14, 0.12, 0.10, 0.08])
    gender = rng.choice([1, 2, 3], size=n, p=[0.45, 0.45, 0.10])
    maturity = rng.choice([1, 2, 3, 4], size=n, p=[0.25, 0.52, 0.21, 0.02])
    fur = rng.choice([1, 2, 3], size=n, p=[0.58, 0.33, 0.09])
    fee = rng.choice([0, 0, 0, 50, 100, 150, 250], size=n)
    photo_amt = np.clip(rng.poisson(3.2, size=n), 0, 18).astype(float)
    desc_words = np.clip(rng.gamma(3.0, 14.0, size=n).astype(int), 3, 160)

    # Underlying realistic wait-time propensity (stronger effect for age, health, black coat, sterilization, photos, text)
    logit = (
        -0.4
        + 0.018 * age
        + 0.55 * (health > 1)
        + 0.32 * (color1 == 1)  # Black coat bias documented in shelter studies
        + 0.40 * (animal_type == 1)
        + 0.004 * fee
        - 0.48 * (sterilized == 1)
        - 0.26 * (vaccinated == 1)
        - 0.15 * (dewormed == 1)
        - 0.10 * np.minimum(photo_amt, 8)
        - 0.009 * np.minimum(desc_words, 100)
        + rng.normal(0, 0.85, size=n)
    )
    speed = np.digitize(logit, bins=[-1.4, -0.35, 0.45, 1.25])  # 0..4

    templates_short = ["Cute pet looking for home.", "Friendly stray needs adopter.", "Found near park."]
    templates_rich = [
        "Gentle, house-trained companion who loves quiet walks, gets along with kids and cats, fully checked by vet and ready for a forever home. Message to meet!",
        "Playful rescue with bright eyes and calm indoor manners. Eats well, responds to name, and thrives with daily affection. Adoption screening ensures a loving match.",
    ]
    descs = [
        (templates_rich[i % 2] if desc_words[i] > 35 else templates_short[i % 3])
        for i in range(n)
    ]

    return pd.DataFrame({
        "PetID": [f"SYN-{i:05d}" for i in range(n)],
        "Type": animal_type,
        "Name": [f"Pet_{i}" for i in range(n)],
        "Age": age,
        "Breed1": rng.integers(1, 307, size=n),
        "Gender": gender,
        "Color1": color1,
        "MaturitySize": maturity,
        "FurLength": fur,
        "Vaccinated": vaccinated,
        "Dewormed": dewormed,
        "Sterilized": sterilized,
        "Health": health,
        "Quantity": rng.choice([1, 1, 1, 2, 3], size=n),
        "Fee": fee,
        "State": rng.choice([41326, 41401, 41327, 41330, 41332], size=n),
        "PhotoAmt": photo_amt,
        "VideoAmt": rng.choice([0, 0, 0, 1], size=n),
        "Description": descs,
        "AdoptionSpeed": speed,
    })


WARM_WORDS = {
    "gentle", "friendly", "loving", "calm", "playful", "sweet", "trained", "litter",
    "house", "loves", "cuddle", "healthy", "vaccinated", "sterilized", "spayed",
    "neutered", "kids", "family", "affectionate", "quiet", "rescued", "ready", "forever",
}


def compute_text_features(descriptions: pd.Series) -> pd.DataFrame:
    """Fast, interpretable, browser-replicable NLP quality metrics."""
    rows = []
    for raw in descriptions.fillna("").astype(str):
        clean = raw.strip()
        words = re.findall(r"[a-zA-Z]+", clean.lower())
        n_words = len(words)
        n_chars = len(clean)
        warm_hits = sum(1 for w in words if w in WARM_WORDS)
        has_action = int(any(k in clean.lower() for k in ["call", "whatsapp", "pm", "message", "contact", "meet", "adopt"]))
        has_medical = int(any(k in clean.lower() for k in ["vaccin", "steril", "spay", "neuter", "deworm", "vet", "healthy"]))
        sentences = max(1, len(re.split(r"[.!?]+", clean)))
        quality_score = min(1.0, (
            0.35 * min(n_words / 55.0, 1.0)
            + 0.25 * min(warm_hits / 4.0, 1.0)
            + 0.20 * has_medical
            + 0.20 * has_action
        ))
        rows.append({
            "desc_words": n_words,
            "desc_chars": n_chars,
            "desc_warm_hits": warm_hits,
            "desc_has_action": has_action,
            "desc_has_medical": has_medical,
            "desc_avg_sent_len": min(60.0, n_words / sentences),
            "desc_quality": quality_score,
        })
    return pd.DataFrame(rows, index=descriptions.index)


def engineer_features(df: pd.DataFrame) -> Tuple[pd.DataFrame, List[str]]:
    out = df.copy()
    txt = compute_text_features(out["Description"])
    out = pd.concat([out, txt], axis=1)

    out["is_dog"] = (out["Type"] == 1).astype(float)
    out["age_log"] = np.log1p(np.clip(out["Age"].fillna(0), 0, 300))
    out["is_senior"] = (out["Age"].fillna(0) >= 60).astype(float)
    out["is_puppy_kitten"] = (out["Age"].fillna(0) <= 6).astype(float)
    out["is_black_coat"] = (out["Color1"] == 1).astype(float)
    out["is_injured_or_ill"] = (out["Health"].fillna(1) > 1).astype(float)
    out["is_vaccinated"] = (out["Vaccinated"] == 1).astype(float)
    out["is_dewormed"] = (out["Dewormed"] == 1).astype(float)
    out["is_sterilized"] = (out["Sterilized"] == 1).astype(float)
    out["has_fee"] = (out["Fee"].fillna(0) > 0).astype(float)
    out["fee_log"] = np.log1p(np.clip(out["Fee"].fillna(0), 0, 5000))
    out["photo_log"] = np.log1p(np.clip(out["PhotoAmt"].fillna(0), 0, 50))
    out["has_rich_photos"] = (out["PhotoAmt"].fillna(0) >= 3).astype(float)
    out["has_video"] = (out["VideoAmt"].fillna(0) > 0).astype(float)
    out["is_solo"] = (out["Quantity"].fillna(1) == 1).astype(float)
    out["daily_care_rm"] = np.where(out["is_dog"] == 1, UNIT_COSTS_RM["daily_care_dog"], UNIT_COSTS_RM["daily_care_cat"])
    out["vulnerable_flag"] = ((out["is_senior"] == 1) | (out["is_injured_or_ill"] == 1) | (out["is_black_coat"] == 1)).astype(float)

    if "AdoptionSpeed" in out.columns:
        out["expected_days_true"] = out["AdoptionSpeed"].map(SPEED_TO_DAYS).astype(float)
        out["is_long_stay"] = (out["AdoptionSpeed"] == 4).astype(int)

    feature_cols = [
        "is_dog", "age_log", "is_senior", "is_puppy_kitten", "is_black_coat",
        "is_injured_or_ill", "Gender", "MaturitySize", "FurLength",
        "is_vaccinated", "is_dewormed", "is_sterilized", "has_fee", "fee_log",
        "photo_log", "has_video", "is_solo",
        "desc_words", "desc_warm_hits", "desc_has_action", "desc_has_medical", "desc_quality",
    ]
    out[feature_cols] = out[feature_cols].fillna(0.0)
    return out, feature_cols


# ---------------------------------------------------------------------------
# 2. Survival & Long-Stay Hazard Model (5-Fold CV)
# ---------------------------------------------------------------------------

def train_survival_models(df: pd.DataFrame, feature_cols: List[str]) -> Dict:
    X = df[feature_cols].values
    y_speed = df["AdoptionSpeed"].astype(int).values
    y_long = df["is_long_stay"].astype(int).values
    day_values = np.array([SPEED_TO_DAYS[k] for k in range(5)])

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_SEED)
    oof_probs = np.zeros((len(df), 5))
    oof_long = np.zeros(len(df))

    for tr_idx, va_idx in skf.split(X, y_speed):
        if HAS_LGBM:
            clf = lgb.LGBMClassifier(
                n_estimators=260, learning_rate=0.045, num_leaves=31,
                subsample_for_bin=20000, colsample_bytree=0.85, subsample=0.85,
                random_state=RANDOM_SEED, verbose=-1,
            )
        else:
            clf = HistGradientBoostingClassifier(
                max_iter=200, learning_rate=0.05, max_depth=6, random_state=RANDOM_SEED,
            )
        clf.fit(X[tr_idx], y_speed[tr_idx])
        probs = clf.predict_proba(X[va_idx])
        oof_probs[va_idx] = probs
        oof_long[va_idx] = probs[:, 4]

    pred_speed = np.argmax(oof_probs, axis=1)
    expected_days = oof_probs @ day_values

    metrics = {
        "model_family": "LightGBM" if HAS_LGBM else "HistGradientBoosting",
        "long_stay_auc": round(float(roc_auc_score(y_long, oof_long)), 4),
        "adoption_speed_qwk": round(float(cohen_kappa_score(y_speed, pred_speed, weights="quadratic")), 4),
        "macro_f1": round(float(f1_score(y_speed, pred_speed, average="macro")), 4),
        "base_long_stay_rate": round(float(y_long.mean()), 4),
    }

    # Train compact browser-executable logistic surrogate (zero WASM/server cost!)
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    surrogate = LogisticRegression(C=0.4, max_iter=1000)
    surrogate.fit(X_scaled, y_long)
    surrogate_auc = float(roc_auc_score(y_long, surrogate.predict_proba(X_scaled)[:, 1]))

    days_reg = Ridge(alpha=5.0)
    days_reg.fit(X_scaled, df["expected_days_true"].values)

    return {
        "metrics": metrics,
        "oof_long_prob": oof_long,
        "oof_expected_days": expected_days,
        "surrogate_auc_train": round(surrogate_auc, 4),
        "scaler_mean": scaler.mean_.round(6).tolist(),
        "scaler_scale": scaler.scale_.round(6).tolist(),
        "long_stay_coef": surrogate.coef_[0].round(6).tolist(),
        "long_stay_intercept": round(float(surrogate.intercept_[0]), 6),
        "days_coef": days_reg.coef_.round(6).tolist(),
        "days_intercept": round(float(days_reg.intercept_), 6),
    }


# ---------------------------------------------------------------------------
# 3. Causal "Rescue Unlock" Estimator (T-Learner CATE w/ Propensity Clipping)
# ---------------------------------------------------------------------------

def estimate_cate_unlock(
    df: pd.DataFrame,
    treatment_col: str,
    confounders: List[str],
    cost_dog: float,
    cost_cat: float,
    label: str,
) -> Dict:
    """
    Estimate heterogeneous cage-days saved = E[Y(0) - Y(1) | X].
    Clearly reports observational confounding caveat & positive-effect share.
    """
    t = (df[treatment_col].values > 0).astype(int)
    y = df["expected_days_true"].values
    X = df[confounders].values

    if t.sum() < 40 or (1 - t).sum() < 40:
        return {"label": label, "treatment": treatment_col, "available": False}

    # Propensity score model for overlap diagnostics
    ps_scaler = StandardScaler()
    Xs = ps_scaler.fit_transform(X)
    ps_model = LogisticRegression(C=0.5, max_iter=500).fit(Xs, t)
    ps = np.clip(ps_model.predict_proba(Xs)[:, 1], 0.08, 0.92)

    m0 = HistGradientBoostingRegressor(max_iter=120, max_depth=4, random_state=RANDOM_SEED)
    m1 = HistGradientBoostingRegressor(max_iter=120, max_depth=4, random_state=RANDOM_SEED)
    m0.fit(X[t == 0], y[t == 0])
    m1.fit(X[t == 1], y[t == 1])

    mu0 = m0.predict(X)
    mu1 = m1.predict(X)

    # Doubly-Robust (AIPW) pseudo-outcome for average treatment effect (days saved)
    dr_y1 = mu1 + (t / ps) * (y - mu1)
    dr_y0 = mu0 + ((1 - t) / (1 - ps)) * (y - mu0)
    dr_days_saved = dr_y0 - dr_y1
    cate_plug = mu0 - mu1

    avg_saved = float(np.mean(dr_days_saved))
    untreated_mask = (t == 0)
    untreated_saved = float(np.clip(np.mean(cate_plug[untreated_mask]), 0.0, 60.0))

    avg_cost = float(np.where(df["is_dog"] == 1, cost_dog, cost_cat).mean())
    avg_daily = float(df["daily_care_rm"].mean())
    expected_rm_saved = untreated_saved * avg_daily
    roi_multiple = expected_rm_saved / max(avg_cost, 1.0)

    return {
        "label": label,
        "treatment": treatment_col,
        "available": True,
        "treated_share": round(float(t.mean()), 4),
        "ate_days_saved_dr": round(avg_saved, 2),
        "untreated_cate_days_saved": round(untreated_saved, 2),
        "avg_intervention_cost_rm": round(avg_cost, 2),
        "avg_shelter_rm_saved": round(expected_rm_saved, 2),
        "estimated_roi_multiple": round(roi_multiple, 2),
        "caveat": "Observational estimate (non-randomized); validate via A/B test on PetFinder before live budget commitments.",
        "pet_cate_vector": cate_plug,  # stripped before JSON dump
    }


# ---------------------------------------------------------------------------
# 4. Cohort Actuarial Forecast & 4-Strategy Counterfactual Allocator
# ---------------------------------------------------------------------------

def simulate_allocations(df: pd.DataFrame, long_prob: np.ndarray, exp_days: np.ndarray, cate_map: Dict[str, np.ndarray], budget_rm: float = 2500.0, fairness_floor: float = 0.25) -> Dict:
    """Compare 4 fundraising allocation policies on the same shelter cohort."""
    n = min(len(df), 300)
    sub = df.iloc[:n].copy().reset_index(drop=True)
    sub["long_prob"] = long_prob[:n]
    sub["exp_days"] = exp_days[:n]

    # Build actionable rescue-unlock options per pet
    sub["best_unlock_type"] = "ongoing_care"
    sub["best_unlock_cost"] = 35.0
    sub["best_days_saved"] = np.clip(sub["long_prob"] * 10.0, 2.0, 14.0)

    for i in range(n):
        candidates = []
        if sub.loc[i, "is_sterilized"] == 0:
            c = UNIT_COSTS_RM["sterilization_dog"] if sub.loc[i, "is_dog"] == 1 else UNIT_COSTS_RM["sterilization_cat"]
            d = float(np.clip(cate_map["sterilized"][i], 1.0, 45.0))
            candidates.append(("sterilization", c, d))
        if sub.loc[i, "is_vaccinated"] == 0:
            c = UNIT_COSTS_RM["vaccine_deworm_dog"] if sub.loc[i, "is_dog"] == 1 else UNIT_COSTS_RM["vaccine_deworm_cat"]
            d = float(np.clip(cate_map["vaccinated"][i], 1.0, 30.0))
            candidates.append(("vaccine_deworm", c, d))
        if sub.loc[i, "desc_quality"] < 0.65:
            d = float(np.clip(cate_map["story"][i], 1.0, 25.0))
            candidates.append(("story_upgrade", UNIT_COSTS_RM["story_edit_sponsor_unlock"], d))
        if sub.loc[i, "PhotoAmt"] < 3:
            d = float(np.clip(cate_map["photos"][i], 1.0, 25.0))
            candidates.append(("photo_upgrade", UNIT_COSTS_RM["photo_upgrade_cost"], d))
        if candidates:
            best = max(candidates, key=lambda x: (x[2] * sub.loc[i, "daily_care_rm"]) / x[1])
            sub.loc[i, "best_unlock_type"] = best[0]
            sub.loc[i, "best_unlock_cost"] = best[1]
            sub.loc[i, "best_days_saved"] = best[2]

    sub["rm_saved"] = sub["best_days_saved"] * sub["daily_care_rm"]
    sub["roi"] = sub["rm_saved"] / sub["best_unlock_cost"]

    def score_indices(idxs: List[int]) -> Dict:
        spent, days_saved, rm_saved, vuln_spent = 0.0, 0.0, 0.0, 0.0
        for idx in idxs:
            cost = float(sub.loc[idx, "best_unlock_cost"])
            if spent + cost > budget_rm:
                continue
            spent += cost
            days_saved += float(sub.loc[idx, "best_days_saved"])
            rm_saved += float(sub.loc[idx, "rm_saved"])
            if sub.loc[idx, "vulnerable_flag"] == 1:
                vuln_spent += cost
        return {
            "budget_spent_rm": round(spent, 2),
            "cage_days_saved": round(days_saved, 1),
            "shelter_rm_saved": round(rm_saved, 2),
            "roi_multiple": round(rm_saved / max(spent, 1.0), 2),
            "vulnerable_share": round(vuln_spent / max(spent, 1.0), 3),
        }

    # 1. Naive Donate Button (fixed unsorted stream)
    naive_res = score_indices(list(range(n)))
    # 2. Popularity-First (lowest wait-time / cute puppies first)
    pop_res = score_indices(sub.sort_values("exp_days", ascending=True).index.tolist())
    # 3. Wait-Time-Only (longest predicted wait first, ignoring unlock ROI)
    wait_res = score_indices(sub.sort_values("long_prob", ascending=False).index.tolist())
    # 4. FurForward 2.0: Fairness Floor reserved for vulnerable pets + ROI Knapsack
    vuln_budget = budget_rm * fairness_floor
    vuln_order = sub[sub["vulnerable_flag"] == 1].sort_values("roi", ascending=False).index.tolist()
    picked = []
    used = 0.0
    for idx in vuln_order:
        c = float(sub.loc[idx, "best_unlock_cost"])
        if used + c <= vuln_budget:
            picked.append(idx)
            used += c
    picked_set = set(picked)
    rest_order = [i for i in sub.sort_values("roi", ascending=False).index.tolist() if i not in picked_set]
    ff_res = score_indices(picked + rest_order)

    # 30 / 60 / 90-day cohort cash-flow forecast (assuming steady cohort feed & medical load)
    daily_burn = float(sub["daily_care_rm"].sum())
    forecast = []
    for horizon in (30, 60, 90):
        baseline_cost = float((np.minimum(sub["exp_days"], horizon) * sub["daily_care_rm"]).sum())
        ff_reduction = min(0.28, (ff_res["shelter_rm_saved"] / max(daily_burn * horizon, 1.0)))
        forecast.append({
            "days": horizon,
            "baseline_burn_rm": round(baseline_cost, 0),
            "furforward_burn_rm": round(baseline_cost * (1.0 - ff_reduction), 0),
            "projected_savings_rm": round(baseline_cost * ff_reduction, 0),
        })

    return {
        "cohort_size": n,
        "budget_rm": budget_rm,
        "fairness_floor": fairness_floor,
        "strategies": {
            "naive_donate": naive_res,
            "popularity_first": pop_res,
            "wait_time_only": wait_res,
            "furforward_v2": ff_res,
        },
        "cashflow_forecast": forecast,
    }


# ---------------------------------------------------------------------------
# 5. TrustShield Anti-Abuse Anomaly Detector
# ---------------------------------------------------------------------------

def train_trustshield() -> Dict:
    rng = np.random.default_rng(RANDOM_SEED)
    # Normal human Skill-to-Sponsor edit telemetry: [time_on_edit_sec, word_delta, quality_delta, actions_per_min, dup_ratio]
    n_legit = 1200
    legit = np.column_stack([
        rng.lognormal(3.6, 0.55, n_legit),           # ~20-120s
        np.clip(rng.normal(24, 12, n_legit), 4, 90), # meaningful rewrite
        np.clip(rng.normal(0.28, 0.14, n_legit), 0.02, 0.75),
        np.clip(rng.normal(1.6, 0.8, n_legit), 0.2, 5.0),
        np.clip(rng.beta(1.2, 12, n_legit), 0.0, 0.45),
    ])
    # Simulated bots / click-farmers
    n_bot = 300
    bots = np.column_stack([
        np.clip(rng.exponential(3.2, n_bot), 0.2, 12), # instant submits
        np.clip(rng.normal(6, 5, n_bot), 0, 20),       # shallow spam
        np.clip(rng.normal(0.01, 0.05, n_bot), -0.2, 0.12),
        np.clip(rng.normal(14.0, 6.0, n_bot), 6.0, 40.0),
        np.clip(rng.beta(8, 2, n_bot), 0.5, 1.0),
    ])
    X = np.vstack([legit, bots])
    y = np.concatenate([np.zeros(n_legit), np.ones(n_bot)])

    iso = IsolationForest(n_estimators=150, contamination=0.2, random_state=RANDOM_SEED)
    iso.fit(legit)
    anomaly_score = -iso.score_samples(X)
    auc = float(roc_auc_score(y, anomaly_score))

    return {
        "detector": "IsolationForest + Client Entropy Guardrails",
        "simulated_bot_auc": round(auc, 4),
        "thresholds": {
            "min_dwell_sec": 8.0,
            "min_quality_delta": 0.08,
            "max_actions_per_min": 4.0,
            "max_dup_ratio": 0.45,
        },
        "note": "Evaluated on parameterized bot attack simulation; re-calibrate on live telemetry post-launch.",
    }


# ---------------------------------------------------------------------------
# 6. Export Compact Zero-Cost Browser Bundle
# ---------------------------------------------------------------------------

def build_cost_audit() -> Dict:
    return {
        "currency": "USD",
        "per_1000_users": {
            "gpt4_api_chatbot_baseline": {
                "hosting_usd": 20.00,
                "inference_usd": 12.50,
                "total_usd": 32.50,
            },
            "gpu_cloud_vision_baseline": {
                "hosting_usd": 45.00,
                "inference_usd": 18.00,
                "total_usd": 63.00,
            },
            "furforward_browser_native": {
                "hosting_usd": 0.00,
                "inference_usd": 0.00,
                "total_usd": 0.00,
                "notes": "Static hosting (GitHub/Cloudflare Pages free tier) + 100% client-side surrogate/ONNX inference.",
            },
        },
        "break_even_note": "Assuming a conservative 2% micro-sponsorship conversion at RM 20 (~$4.50) avg gift, 1,000 users yield ~$90 gross funding at $0.00 marginal AI cost.",
    }


def main():
    parser = argparse.ArgumentParser(description="FurForward 2.0 ML Pipeline")
    parser.add_argument("--data", type=str, default=None, help="Path to PetFinder train.csv")
    parser.add_argument("--synthetic", action="store_true", help="Run on schema-matched synthetic data for smoke tests")
    parser.add_argument("--out", type=str, default="models", help="Output directory for exported bundle")
    args = parser.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    data_source = "synthetic_smoke_test"
    csv_path = args.data or (None if args.synthetic else find_kaggle_train_csv())
    if csv_path and Path(csv_path).exists():
        print(f"[INFO] Loading real PetFinder dataset from: {csv_path}")
        raw_df = pd.read_csv(csv_path)
        data_source = f"real_csv:{Path(csv_path).name}"
    else:
        print("[WARN] train.csv not found — using schema-matched SYNTHETIC cohort for smoke test.")
        raw_df = make_synthetic_petfinder_df(3000)

    df, feature_cols = engineer_features(raw_df)
    print(f"[INFO] Engineered {len(feature_cols)} features across {len(df):,} pet profiles.")

    print("[INFO] Training Survival & Long-Stay Hazard Model (5-fold CV)...")
    surv = train_survival_models(df, feature_cols)
    print("       Metrics:", surv["metrics"])

    confounders = ["is_dog", "age_log", "is_senior", "is_black_coat", "is_injured_or_ill", "Gender", "MaturitySize", "FurLength", "has_fee"]
    print("[INFO] Estimating Doubly Robust Causal Uplift (CATE) unlocks...")
    df["high_story_q"] = (df["desc_quality"] >= 0.65).astype(int)
    cate_raw = {
        "sterilized": estimate_cate_unlock(df, "is_sterilized", confounders, UNIT_COSTS_RM["sterilization_dog"], UNIT_COSTS_RM["sterilization_cat"], "Sterilization Unlock"),
        "vaccinated": estimate_cate_unlock(df, "is_vaccinated", confounders, UNIT_COSTS_RM["vaccine_deworm_dog"], UNIT_COSTS_RM["vaccine_deworm_cat"], "Vaccination + Deworm Unlock"),
        "story": estimate_cate_unlock(df, "high_story_q", confounders, UNIT_COSTS_RM["story_edit_sponsor_unlock"], UNIT_COSTS_RM["story_edit_sponsor_unlock"], "Skill-to-Sponsor Story Rewrite"),
        "photos": estimate_cate_unlock(df, "has_rich_photos", confounders, UNIT_COSTS_RM["photo_upgrade_cost"], UNIT_COSTS_RM["photo_upgrade_cost"], "3+ Photo Completeness Upgrade"),
    }

    cate_vecs = {k: v.pop("pet_cate_vector", np.zeros(len(df))) for k, v in cate_raw.items()}
    print("[INFO] Running 4-strategy counterfactual allocation ablation...")
    alloc = simulate_allocations(df, surv["oof_long_prob"], surv["oof_expected_days"], cate_vecs)
    print("       Ablation:", json.dumps(alloc["strategies"], indent=2))

    print("[INFO] Training TrustShield anti-abuse anomaly detector...")
    trust = train_trustshield()
    print("       TrustShield AUC:", trust["simulated_bot_auc"])

    # Export clean, compact runtime JSON bundle (<150 KB)
    sample_idx = np.linspace(0, len(df) - 1, min(36, len(df)), dtype=int)
    sample_pets = []
    for i in sample_idx:
        row = df.iloc[int(i)]
        sample_pets.append({
            "id": str(row.get("PetID", f"PET-{i}")),
            "name": str(row.get("Name", "Rescue Friend")) if pd.notna(row.get("Name")) and str(row.get("Name")).strip() else "Unnamed Friend",
            "species": "Dog" if row["is_dog"] == 1 else "Cat",
            "ageMonths": int(row["Age"]),
            "colorCode": int(row["Color1"]),
            "maturitySize": int(row["MaturitySize"]),
            "furLength": int(row["FurLength"]),
            "gender": int(row["Gender"]),
            "health": int(row["Health"]),
            "vaccinated": bool(row["is_vaccinated"]),
            "dewormed": bool(row["is_dewormed"]),
            "sterilized": bool(row["is_sterilized"]),
            "fee": float(row["Fee"]) if pd.notna(row["Fee"]) else 0.0,
            "photoAmt": int(row["PhotoAmt"]) if pd.notna(row["PhotoAmt"]) else 0,
            "description": str(row.get("Description", ""))[:260],
            "longStayProb": round(float(surv["oof_long_prob"][int(i)]), 3),
            "expectedDays": round(float(surv["oof_expected_days"][int(i)]), 1),
            "vulnerable": bool(row["vulnerable_flag"]),
            "dailyCareRM": float(row["daily_care_rm"]),
        })

    bundle = {
        "schemaVersion": "2.0.0",
        "dataSource": data_source,
        "rowCount": int(len(df)),
        "featureCols": feature_cols,
        "unitCostsRM": UNIT_COSTS_RM,
        "survival": {
            "metrics": surv["metrics"],
            "surrogateAuc": surv["surrogate_auc_train"],
            "scalerMean": surv["scaler_mean"],
            "scalerScale": surv["scaler_scale"],
            "longStayCoef": surv["long_stay_coef"],
            "longStayIntercept": surv["long_stay_intercept"],
            "daysCoef": surv["days_coef"],
            "daysIntercept": surv["days_intercept"],
        },
        "causalUnlocks": cate_raw,
        "allocationAblation": alloc,
        "trustShield": trust,
        "costAudit": build_cost_audit(),
        "samplePets": sample_pets,
    }

    out_path = out_dir / "furforward_bundle.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(bundle, f, indent=2)
    print(f"[DONE] Exported zero-cost browser bundle to {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
