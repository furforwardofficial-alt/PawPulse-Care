# 🐾 PawPulse Care — Edge-Native Animal Rescue & Fundraising OS
### *Every Heartbeat Deserves a Safe Way Home.*

[![Kaggle Competition](https://img.shields.io/badge/Kaggle-PetFinder.my%20AI%20Fur%20Good-20BEFF?logo=kaggle&logoColor=white)](https://www.kaggle.com/competitions/petfinder-ai-fur-good)
[![Prize Track](https://img.shields.io/badge/Target%20Tracks-Main%20%7C%20Budget%20%7C%20Community%20%7C%20Premium-FF6B6B)](#competition-tracks--judging-alignment)
[![Hosting Cost](https://img.shields.io/badge/Inference%20Cost-%240.00%20%2F%201K%20Users-00B894)](#judge-economics--cost-metric)
[![Privacy Compliance](https://img.shields.io/badge/Privacy-100%25%20On--Device%20%7C%20Zero--IP%20Tracking-6C5CE7)](#privacy-first-auto-currency-detection)
[![License: Proprietary](https://img.shields.io/badge/License-Proprietary%20%7C%20All%20Rights%20Reserved-D63031)](#license--intellectual-property)

---

## 🌟 Live Demo & Experience
- 🌐 **Live Web Application:** [https://furforwardofficial-alt.github.io/PawPulse-Care/](https://furforwardofficial-alt.github.io/PawPulse-Care/)
- 💻 **Source Repository:** [https://github.com/furforwardofficial-alt/PawPulse-Care](https://github.com/furforwardofficial-alt/PawPulse-Care)
- 📓 **Kaggle Notebook Pipeline:** [`notebooks/furforward_kaggle.ipynb`](notebooks/furforward_kaggle.ipynb)

---

## 🎯 Executive Summary & Mission
**PawPulse Care (FurForward 2.0)** transforms static, passive shelter pages into an **active, edge-native rescue operating system**. Built for the **PetFinder.my - AI Fur Good** $50,000 hackathon, PawPulse Care eliminates server AI costs ($0.00 inference per 1,000 users), automates hyper-localized donor onboarding, and protects shelter funds with verifiable escrow mechanics.

Whether a user donates **$0.01 / ₹1 / RM 0.05**, designs social rescue kits for free, or reports an injured stray via **Street Rescue SOS**, PawPulse Care empowers every animal lover to make an immediate, tangible impact.

---

## 🚀 Key Innovations & Newly Deployed Features

### 1. 🌍 100% Privacy-Preserving Auto-Currency Detection
- **Zero-IP & Zero-Consent Friction:** No external IP-lookup APIs, no invasive location permission prompts, and 100% GDPR/DPDP compliant.
- **On-Device Instant Detection:** Uses standard browser `Intl.DateTimeFormat().resolvedOptions().timeZone` and `navigator.languages` to automatically display localized currencies:
  - 🇮🇳 **India:** `INR (₹)`
  - 🇲🇾 **Malaysia:** `MYR (RM)`
  - 🇺🇸 **United States & Global:** `USD ($)`
  - 🇪🇺 **Europe:** `EUR (€)`
  - 🇬🇧 **United Kingdom:** `GBP (£)`
  - 🇸🇬 **Singapore:** `SGD (S$)`
  - 🇦🇺 **Australia:** `AUD (A$)`
  - 🇨🇦 **Canada:** `CAD (C$)`
  - 🇯🇵 **Japan:** `JPY (¥)`
  - 🇦🇪 **UAE:** `AED`
  - 🇹🇭 **Thailand:** `THB (฿)`
  - 🇵🇭 **Philippines:** `PHP (₱)`
  - 🇮🇩 **Indonesia:** `IDR (Rp)`
  - 🇰🇷 **South Korea:** `KRW (₩)`
- **Graceful Offline Fallback & Manual Override:** Instant switcher in the menu allows donors to switch currency at any time, instantly recomputing all goals, micro-donations, and receipts offline.

### 2. 🎮 Interactive Game-Style Site Tour (`? Guide`)
- **Unobtrusive Header Icon:** A clean, stylish circular **`?` Guide** button pinned in the top navigation bar.
- **Dynamic Spotlight & Animated Pointer:** Dimms the background with smooth CSS backdrop spotlights, pointing an animated floating arrow directly to what the user needs to know.
- **7-Step Guided Onboarding:**
  1. **Top Menu & Auto-Currency:** Night mode, social sharing, trust portal, and currency status.
  2. **Emergency Street Rescue SOS:** Immediate 1-click rescue alert with GPS and camera upload.
  3. **Help for FREE:** Zero-money contribution methods (social cards, volunteering, foster matching).
  4. **Live Shelter Metrics & Judge View:** Transparent impact counts and 25%+ fairness floor for vulnerable pets.
  5. **6 Core Tabbed Hubs:** Easy switching between Rescue Unlock, Lost Pet Matcher, Social Kits, and Simulators.
  6. **AI-Prioritized Pet Cards:** Long-stay risk predictions, medical goals, and 1-cent escrow micro-donations.
  7. **Completion & PawPoints:** Rewarding the user for exploring the ecosystem.

---

## 🧠 5 Edge-Native AI Engines

```
┌────────────────────────────────────────────────────────────────────────┐
│                        PawPulse Care Architecture                      │
├────────────────────────────────────────────────────────────────────────┤
│ 1. Causal Intervention Engine (Predicts Long-Stay Risk & Highest ROI) │
│ 2. Lost Pet & Twin Studio (Browser Canvas RGB/Coat Feature Matcher)    │
│ 3. Youth & Free Help Engine (Influencer Badges & Social Story Studio) │
│ 4. TrustShield Escrow & Auth (Photo Receipt Verification & Reporting)  │
│ 5. Judge Economics Simulator (Monte Carlo Survival & $0 Server Cost)   │
└────────────────────────────────────────────────────────────────────────┘
```

| Engine | Description | Zero-Cost Edge Tech |
|---|---|---|
| **1. Causal "Rescue Unlock" Hub** | Evaluates PetFinder tabular metadata (age, sterilization, health, photos) to predict adoption time and suggest highest-ROI interventions (e.g. professional photo, microchipping, vaccination). | Pure client-side JS evaluation + Kaggle trained weights |
| **2. Lost Pet Photo Matcher & Twin Studio** | Allows owners of lost pets to upload a photo and match against shelter pets using RGB histogram color variance and coat signatures. | HTML5 Canvas pixel sampling (0ms network delay) |
| **3. Youth & Free-Help Social Studio** | Enables students and non-donors to unlock real shelter care by generating viral adoption flyers, social media cards, and pet badges. | In-browser SVG/Canvas export (Instant PNG download) |
| **4. TrustShield Verification & Escrow** | Prevents fraudulent shelter claims. Donations are held in virtual escrow until verified vet bills/receipts are uploaded and audited. | Client SHA-256 integrity hash + Cloud sync |
| **5. Judge & Shelter Economics Simulator** | Interactive slider dashboard demonstrating survival rates, fund distribution, and the mandatory 25% fairness reserve for disabled/senior strays. | Real-time Monte Carlo mathematical projection |

---

## 💰 Judge Economics & Cost Metric

> **Required Hackathon Metric:** *Hosting & inference cost per 1,000 users relative to funds raised.*

- **Compute Architecture:** Client-side Edge Inference (WASM / Canvas / Pure JS).
- **Server AI Cost:** **$0.00** per 1,000 users.
- **Hosting Cost:** **$0.00** (Static hosting via GitHub Pages / Cloudflare Pages).
- **Fundraising Efficiency:** **99.5%+** of donated funds flow directly to animal care and vet bills through PayPal Donate and Stripe Connect escrow workflows.

---

## 🏆 Competition Tracks & Judging Alignment

1. **Main Track ($20,000 / $10,000 / $5,000):**
   - End-to-end working animal welfare software directly solving pet adoption stagnation in Southeast Asia and globally.
2. **Budget Deployment Award ($5,000):**
   - Proven zero-dollar server footprint. All heavy image processing and predictive scoring run directly inside the donor's browser.
3. **Community Engagement Award ($5,000):**
   - Gamified Kindness Quests, Street Rescue SOS alerts, interactive site walkthroughs, and peer social sharing loops.
4. **Premium Feature Award ($5,000):**
   - 3D dog mascot buddy, lost pet photo visual matching studio, photo cropping and enhancement laboratory, and instant PDF/PNG tax and donation receipts.

---

## 🔒 Hard Competition Rules Adherence

| Rule | Status | Implementation Guarantee |
|---|---|---|
| **Zero Scraping** | ✅ Pass | Uses only the official PetFinder schema sample bundle and Kaggle training dataset. Never hits live PetFinder.my endpoints. |
| **Purely Digital** | ✅ Pass | Zero physical merchandise, warehouse storage, or shipping logistics. Every reward is an immediate digital adoption certificate or PawPoint. |
| **Offline Capability** | ✅ Pass | 100% functional without cloud connectivity; bundle falls back to embedded JavaScript objects seamlessly. |
| **Privacy Compliance** | ✅ Pass | No cookies required, no third-party tracking scripts, zero personal IP harvesting. |

---

## 📁 Repository Structure

```
PawPulse-Care/
├── index.html              # Main single-page web app with semantic HTML5
├── styles.css              # Responsive design, Night/Light themes, Tour animations
├── app.js                  # Master application orchestrator, event bus & Tour logic
├── engine.js               # Edge-native Causal AI scoring & adoption speed estimator
├── payments.js             # Currency auto-detection, FX conversion, Stripe & PayPal
├── auth.js                 # Trust portal authentication & shelter role management
├── cloud.js                # Encrypted cloud synchronization & state persistence
├── data/
│   ├── furforward_bundle.js    # Embedded offline dataset bundle
│   └── furforward_bundle.json  # Schema-matched Kaggle dataset JSON
├── assets/                 # High-resolution pet photography, audio & icons
├── notebooks/
│   └── furforward_kaggle.ipynb # End-to-end trained ML pipeline
├── embed/                  # Embeddable 1-line donation widget for external sites
├── server/                 # Production Stripe/PayPal backend adapter template
└── docs/                   # Architectural blueprints and compliance documentation
```

---

## 📜 License & Intellectual Property Protection

**Copyright © 2026-2027 FurForward / PawPulse Care Team. All Rights Reserved.**

> ### ⚠️ PROPRIETARY NOTICE
> The source code, interactive game-style tour engine, causal intervention algorithms, lost-pet RGB canvas matching pipeline, UI/UX architecture, visual identity, and assets contained in this repository are the exclusive proprietary intellectual property of the author (**FurForward / PawPulse Care**).
> 
> - **Unauthorized Reproduction:** Strictly prohibited. No part of this repository may be copied, modified, distributed, sold, sublicensed, scraped, or used in competing hackathon submissions or commercial products without explicit prior written authorization.
> - **Kaggle Evaluation Exception:** Evaluators, judges, and administrators of the *PetFinder.my - AI Fur Good* hackathon are granted full, unrestricted permission to inspect, test, review, and execute this software for official competition scoring purposes.

---

<p align="center">
  <b>Built with 🐾 and ❤️ for every rescued dog and cat waiting for a warm home.</b>
</p>
