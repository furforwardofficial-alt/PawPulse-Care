# PawPulse Care — Master World-Class Architecture
**Tagline:** *Every heartbeat deserves a safe way home.*

> Designed for the [PetFinder.my - AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good) Kaggle Hackathon ($50,000 Prize Pool).  
> Engineered to outperform passive "Sponsor the Wait" and "Photo Coach" competitors by targeting **all 6 judges' missions** and **every award track** simultaneously.

---

## 1. The Insight Nobody Else Saw
Most competitors treat shelter fundraising as **guilt-driven charity**: predict which pet waits 100+ days, display a sad badge, and ask for a donation.

That breaks down for three real-world reasons:
1. **Prediction ≠ Leverage:** Knowing a pet will wait 100+ days doesn't tell you whether RM 500 of cage food *or* an RM 80 sterilization + better story saves more suffering.
2. **The 98% Non-Donor Gap:** Only ~2% of visitors respond to guilt banners. The other 98% love pets, spend money on their own pets, or are students with time but no cash.
3. **Shelter Cash-Flow Cliffs:** Shelters don't fail on average months—they collapse during predictable intake spikes and long-stay clusters.

---

## 2. The 5-Engine Closed-Loop Architecture

### Engine 1 — Causal "Rescue Unlock" Estimator (CATE / Uplift + Survival)
- **Data:** PetFinder historical profiles (tabular attributes, descriptions, image metadata/precomputed embeddings; **zero live scraping**).
- **Models:**
  - **Survival / Wait-Time Model** (`LightGBM` multiclass + ordinal survival hazard curves) predicting expected days-in-shelter & tail risk (`P(long_stay >= 100d)`).
  - **Causal Uplift Estimator** (`T-Learner / Doubly Robust CATE` with propensity weighting) estimating the **counterfactual cage-days saved** by *treatable interventions*:
    - Sterilization (`Sterilized`)
    - Vaccination & Deworming (`Vaccinated`, `Dewormed`)
    - Profile & Story Quality (`Description` readability/emotional clarity + `PhotoAmt` completeness)
    - Adoption Fee Friction (`Fee`)
- **Output:** Splits every pet into:
  - **High-ROI Unlock Pets** (e.g., *"RM 80 sterilization + vaccine unlocks ~48 fewer cage-days → 10x shelter savings"*)
  - **Structural Long-Stay Pets** (senior/injured/disabled animals needing protected recurring support)

### Engine 2 — Cohort Actuarial Treasury Forecaster & Fairness Allocator
- Aggregates pet-level survival curves across an entire shelter cohort to forecast **30 / 60 / 90-day cash-flow demand** for Food, Sterilization/Vaccines, Medical Care, and Long-Stay Housing.
- Solves a **Fairness-Constrained Knapsack / Submodular Optimization** problem:
  - Allocates pooled sponsor dollars to maximize **Total Funded Rescue-Days Saved**
  - Enforces a **minimum Fairness Floor** (guaranteed % reserved for senior, injured, and dark-coat pets so ROI math never abandons vulnerable animals)
- Proven via **offline counterfactual simulation** comparing: *(a) Naive Donate Button*, *(b) Popularity Feed*, *(c) Wait-Time-Only Sponsorship*, and *(d) FurForward Causal + Fairness Allocator*.

### Engine 3 — "Shelter Twin" Joy-Matching Engine (*Premium Feature Award*)
- Converts **celebration** (not guilt) into sustainable recurring gifts.
- Pet owners enter their own pet's quick profile (or upload a photo—processed 100% locally in the browser via lightweight feature extraction; **never leaves the device!**).
- Cosine-matches them to a **look-alike / vibe-alike Shelter Twin** from the dataset.
- Connects milestones (*"Your dog Bruno's birthday / vaccine / meal check-in"*) to a 1-tap **"Twin Gift"** + generates a viral, side-by-side **Twin Milestone Story Card** (HTML5 Canvas, $0 server cost) showing measurable unlocked rescue-days.

### Engine 4 — "Skill-to-Sponsor" Youth & Community Loop (*Community Engagement Award*)
- Unlocks the **zero-cash audience** (students, volunteers, creators).
- Visitors can spend 30 seconds improving a real shelter pet's weak listing description or verifying profile completeness.
- Our **in-browser NLP uplift model** scores the edit instantly (*e.g., "+14% predicted adoption probability, ~11 cage-days saved"*).
- When validated by **TrustShield** (anti-bot/anti-gaming engine), a **Corporate Sponsor Match Pool** automatically releases a micro-donation (*e.g., RM 5 for a verified quality lift*).

### Engine 5 — TrustShield + Zero-Bill Edge Runtime (*Budget Deployment Award*)
- **TrustShield Anti-Abuse:** Lightweight browser/edge anomaly scoring combining edit-quality delta (prevents spam/gibberish edits), interaction timing entropy, rate limits, and duplicate-action hashing to protect sponsor match pools.
- **Cost Architecture:**
  - Models trained offline in Kaggle Notebook + quantized to **ONNX / WebAssembly** (< 5 MB total payload).
  - Runs **100% client-side** in the visitor's browser (zero GPU servers, zero paid LLM APIs).
  - **Inference Cost:** **$0.00 per 1,000 users** (static hosting free tier via GitHub Pages / Cloudflare Pages).
  - **Drop-in Deployment:** Works as both a full web hub **and** a **1-line `<script>` embed widget** any shelter or PetFinder.my page can add in 60 seconds.

---

## 3. Why Every Judge Panel Member Connects Immediately
| Judge | Perspective | How FurForward Hits Their Core Mission |
|---|---|---|
| **Andy Koh** (Founder & CEO, PetFinder.my) | Practical adoption & zero-cost scale | 1-line embed, $0/1K inference, works on PetFinder's exact data schema with zero scraping |
| **Martyna Plomecka** (Google DeepMind) | Rigorous, honest ML research | Doubly robust CATE uplift + survival cohort modeling + fairness-constrained optimization + transparent ablation |
| **Benjamin Minixhofer** (JKU Linz / AI Task Force) | Efficient, deployable ML systems | INT8/quantized ONNX in-browser pipeline, reproducible Kaggle Notebook, honest failure analysis |
| **Kelvin Cheah** (GM, SPCA Selangor) | Real shelter operations & budgets | 30/60/90-day cash-flow cliff forecasting + sterilization/vaccine Unlock ROI + senior-pet fairness floor |
| **TP Lim** (Jane Goodall's Roots & Shoots Malaysia) | Youth & community impact | **Skill-to-Sponsor Loop**: cashless students create verified funding by improving pet listings |
| **Mongrel Jedi** (Chief Fur-raising Officer) | Viral creative fundraising | **Shelter Twin** joy-matching turns everyday pet ownership & milestones into shareable fundraising |

---

## 4. Non-Negotiable Compliance Guardrails
- **No live scraping** of PetFinder.my website or app.
- **Purely digital** fundraising (zero physical merchandise or shipping).
- **Mandatory cost audit:** Explicit per-1,000-user hosting & inference cost vs. expected funds raised table inside both the Kaggle Notebook and Writeup.
- **Honest simulation labeling:** Clearly separate **real historical PetFinder statistics** from **assumed/parameterized donation conversion & sponsor-match scenarios** (with sensitivity bands so judges trust the math!).
- **Strict submission bundle:**
  1. Public Kaggle Notebook (end-to-end EDA, Causal Uplift, Survival, Allocator, TrustShield, ONNX export)
  2. Live deployed web app + Interactive Judge Economics Simulator
  3. GitHub repo + 1-line embed widget
  4. Kaggle Writeup (<= 1,500 words)
  5. Demo Video (<= 3 minutes)
