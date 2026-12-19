# PawPulse Care — Kaggle Writeup Draft (Target <= 1,500 Words)

> **Replace bracketed `[LIVE_METRIC]` placeholders after running `notebooks/furforward_kaggle.ipynb` on the real PetFinder.my `train.csv` dataset.**

## Title
**FurForward 2.0: Don't Just Fund the Wait — Fund the Unlock**
*(Edge-Native Causal Fundraising OS with $0.00/1K Inference Cost)*

## 1. The Problem Nobody Else Solved
Most animal shelter fundraising tools rely on static "Donate Now" buttons or guilt-based alerts (*"This dog will wait 100+ days — please sponsor food"*). That approach fails shelters in three ways:
1. **Prediction without leverage:** Knowing a pet faces a long stay does not reveal *which* intervention saves the most cage-days per ringgit.
2. **The 98% non-donor gap:** Guilt banners convert roughly 1–2% of visitors, ignoring pet owners who joyfully spend on their own animals and students who have time but no cash.
3. **Unsustainable AI bills:** Shelters cannot afford recurring LLM or cloud GPU inference fees once a hackathon ends.

**FurForward 2.0** solves all three problems inside a single, browser-native system requiring **$0.00 per 1,000 users** for hosting and ML inference — with **zero live scraping** of PetFinder.my and **zero physical logistics**.

## 2. Our 5-Engine Closed-Loop Architecture
1. **Survival & Long-Stay Hazard Engine** — 5-fold Stratified CV (`LightGBM`) predicts `AdoptionSpeed` probabilities and long-stay risk (`P(>=100 days)`): ROC-AUC = `[LIVE_AUC]`, QWK = `[LIVE_QWK]`. A compact calibrated logistic surrogate (~10 KB JSON) executes identically inside any browser.
2. **Causal "Rescue Unlock" Estimator (Doubly Robust CATE)** — Using `T-Learner` + propensity clipping (`AIPW`), we estimate heterogeneous cage-days saved by *treatable* levers inside PetFinder's data: sterilization, vaccination/deworming, description quality, and photo completeness. Observational caveat: historical records are non-randomized, so live PetFinder deployment should confirm uplift via randomized A/B testing.
3. **Actuarial Cash-Flow Forecaster & Fairness-Constrained Allocator** — Aggregates cohort survival into 30/60/90-day shelter burn forecasts and allocates sponsor pools to maximize **funded rescue-days saved** while enforcing a configurable **Fairness Floor** (default 25%) dedicated to senior, injured, and dark-coat pets.
4. **Shelter Twin Joy-Matching Studio (Premium Feature Award)** — Cosine-matches a pet owner's own pet to a shelter twin so birthdays and checkups trigger joyful 1-tap gifts and downloadable HTML5 Canvas story cards (zero server cost).
5. **Skill-to-Sponsor Youth Loop + TrustShield (Community Engagement Award)** — Cashless students spend 30 seconds improving weak shelter bios. Browser NLP scores the predicted adoption lift; **TrustShield** (`IsolationForest` + dwell-time, lexical entropy, and velocity checks) blocks bots/spam before releasing corporate sponsor micro-grants.

## 3. Counterfactual Ablation Summary *(Replace with Notebook Output)*
| Policy | Days Saved | Shelter RM Saved | ROI | Vulnerable Share |
|---|---:|---:|---:|---:|
| Naive Donate Button | `[TBD]` | `[TBD]` | `[TBD]` | `[TBD]` |
| Popularity-First | `[TBD]` | `[TBD]` | `[TBD]` | `[TBD]` |
| Wait-Time-Only | `[TBD]` | `[TBD]` | `[TBD]` | `[TBD]` |
| **FurForward 2.0 (Causal + Fairness)** | **`[TBD]`** | **`[TBD]`** | **`[TBD]`** | **`[>=25%]`** |

*Assumptions transparently separated:* historical PetFinder attributes are real; unit shelter costs (RM 12/day dog, RM 7.50/day cat, RM 120/75 sterilization, RM 55/45 vaccine) and sponsor-match rules are parameterized estimates tested via sensitivity sliders in our live Judge Simulator.

## 4. Mandatory Cost Audit (Per 1,000 Users)
| Architecture | Hosting / 1K | Inference / 1K | Total / 1K |
|---|---:|---:|---:|
| LLM Chatbot API Baseline | $20.00 | $12.50 | $32.50 |
| Cloud GPU Vision Baseline | $45.00 | $18.00 | $63.00 |
| **FurForward 2.0 (Browser-Native)** | **$0.00** | **$0.00** | **$0.00** |

At a conservative 2% micro-sponsorship conversion (~RM 20 / $4.50 avg gift), 1,000 visitors generate **~$90 gross funding** with **$0.00 marginal AI cost**.

## 5. Deployment & Reproducibility
- **Public Kaggle Notebook:** `notebooks/furforward_kaggle.ipynb`
- **Live Web App + Judge Simulator:** `app/` (static GitHub Pages / Cloudflare Pages)
- **1-Line Shelter Embed Widget:** `embed/furforward-widget.js`
- **3-Minute Demo Video Script:** Show (1) Rescue Unlock Hub → (2) Shelter Twin card export → (3) Youth Skill-to-Sponsor + live bot-attack block → (4) Judge Economics Simulator sliders → (5) $0.00/1K cost table.
