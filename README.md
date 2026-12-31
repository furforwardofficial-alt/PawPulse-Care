# 🐾 PawPulse Care (FurForward 2.0)
### *Next-Gen Edge-Native Rescue Operating System & Precision Micro-Fundraising for Animal Welfare*

[![Kaggle Submission](https://img.shields.io/badge/Kaggle%20Competition-PetFinder.my%20AI%20Fur%20Good-20BEFF?style=for-the-badge&logo=kaggle&logoColor=white)](https://www.kaggle.com/competitions/petfinder-ai-fur-good)
[![Live Web Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-00B894?style=for-the-badge&logo=githubpages&logoColor=white)](https://furforwardofficial-alt.github.io/PawPulse-Care/)
[![Server AI Cost](https://img.shields.io/badge/Inference%20Cost-%240.00%20%2F%201K%20Donors-0984e3?style=for-the-badge)](https://furforwardofficial-alt.github.io/PawPulse-Care/)
[![Privacy Compliant](https://img.shields.io/badge/Privacy-100%25%20On--Device%20%7C%20Zero--IP%20Tracking-6C5CE7?style=for-the-badge)](https://furforwardofficial-alt.github.io/PawPulse-Care/)
[![Proprietary License](https://img.shields.io/badge/License-Proprietary%20%7C%20All%20Rights%20Reserved-d63031?style=for-the-badge)](#-proprietary-intellectual-property--license)

---

## 🧭 Live Quick Navigation
- 🚀 **Interactive Live Web App:** [https://furforwardofficial-alt.github.io/PawPulse-Care/](https://furforwardofficial-alt.github.io/PawPulse-Care/)
- 📦 **GitHub Repository:** [https://github.com/furforwardofficial-alt/PawPulse-Care](https://github.com/furforwardofficial-alt/PawPulse-Care)
- 📓 **Kaggle Machine Learning Pipeline:** [`notebooks/furforward_kaggle.ipynb`](notebooks/furforward_kaggle.ipynb)
- 📑 **Architecture Specs & Blueprints:** [`docs/`](docs/)

---

## 💡 What is PawPulse Care?

Most animal welfare websites suffer from **static donation fatigue**: visitors see passive "Donate" buttons, unclear fund destinations, and high barrier-to-entry donation minimums.

**PawPulse Care transforms shelter pages into an active, intelligent rescue ecosystem:**
1. **$0.01 / ₹1 Escrow Micro-Donations:** Donors can sponsor single meals, vaccines, or recovery days with verifiable escrow protection.
2. **Zero-Cost Edge AI:** Complete machine learning inference runs directly inside the client's browser using HTML5 Canvas & WebAssembly—costing **$0.00 server spend per 1,000 visitors**.
3. **100% Privacy-Preserving Currency Detection:** Automatically identifies whether a user is in India (₹ INR), Malaysia (RM MYR), the US ($ USD), or 12 other regions using zero-friction on-device timezone/locale evaluation—no IP harvesting, no cookie prompts.
4. **Gamified Visual Onboarding:** Interactive game-style guided tour with focused backdrop spotlights and animated pointers to walk new donors through every rescue capability.

---

## 🏛️ System Architecture Diagram

```mermaid
flowchart TD
    %% High-Contrast Theme Styling with Bold Dark Borders & Deep Typography
    classDef donor fill:#0f6e5c,stroke:#094237,stroke-width:3px,color:#ffffff,font-weight:bold,font-size:14px;
    classDef client fill:#ffffff,stroke:#0f6e5c,stroke-width:3px,color:#0a201c,font-weight:bold,font-size:13px;
    classDef engine fill:#e6f7ff,stroke:#0070ba,stroke-width:3px,color:#003366,font-weight:bold,font-size:13px;
    classDef trust fill:#fff8e6,stroke:#d48806,stroke-width:3px,color:#613400,font-weight:bold,font-size:13px;
    classDef output fill:#f9f0ff,stroke:#722ed1,stroke-width:3px,color:#391085,font-weight:bold,font-size:13px;

    User(["👤 GLOBAL DONOR / RESCUER / VOLUNTEER"]):::donor --> WebApp["🐾 PAWPULSE CARE (Edge Single-Page OS)"]:::donor

    subgraph ClientEdge ["🌐 100% Client-Side Edge AI Core (Zero-Dollar Server Footprint)"]
        direction TB
        WebApp --> LocalDetect["🌍 On-Device Timezone / Locale Auto-Currency"]:::engine
        WebApp --> GuideTour["🎮 Interactive Guided Tour (? Guide)"]:::engine
        WebApp --> Engine1["1️⃣ Causal AI Rescue Unlock Hub"]:::engine
        WebApp --> Engine2["2️⃣ Lost Pet Photo Matcher (Canvas RGB)"]:::engine
        WebApp --> Engine3["3️⃣ Youth Free-Help & Social Kit Studio"]:::engine
        WebApp --> Engine4["4️⃣ Emergency Street Rescue SOS + GPS"]:::engine
        WebApp --> Engine5["5️⃣ Shelter Economics & Judge Simulator"]:::engine
    end

    subgraph TrustEscrow ["🛡️ TrustShield & Escrow Protocol (Tamper-Resistant)"]
        direction TB
        Engine1 --> EscrowGate{"🔍 Verified Vet Bill & Receipt Audit"}:::trust
        EscrowGate -->|"Verified Proof"| FundDisbursement["🏥 Direct Verified Shelter Payout"]:::trust
        EscrowGate -->|"Flagged Anomaly"| CommunityAudit["🚨 Community Transparency Hold"]:::trust
    end

    subgraph Integrations ["💳 Low-Cost Global Gateways & Cloud Sync"]
        WebApp --> PayPal["🅿️ Direct PayPal Donate (Zero Server Required)"]:::output
        WebApp --> Stripe["💳 Stripe Connect Escrow Webhooks"]:::output
        WebApp --> CloudSync["☁️ Supabase Real-Time Cloud Sync"]:::output
    end
```

---

## ⚡ Core Feature Matrix

| Feature | Capability | Zero-Cost Edge Technology | User Benefit |
|---|---|---|---|
| **🌍 Auto Currency** | Auto-detects 15 global currencies (INR, MYR, USD, EUR, GBP, SGD, AUD, CAD, JPY, etc.) | `Intl.DateTimeFormat` + browser locale | Zero IP tracking, instant native price tags |
| **🎮 Site Tour (`? Guide`)** | Game-like spotlight tour guiding donors through the whole app | Smooth CSS spotlight & animated SVG pointers | Onboards first-time visitors in under 45 seconds |
| **🚨 Street Rescue SOS** | Instant reporting of injured strays with geo-location & photo capture | HTML5 Geolocation API + Camera FileReader | Connects victims with nearby NGO ambulances |
| **🎨 Lost Pet Twin Studio** | Compares lost pet photos against shelter listings | In-browser Canvas RGB histogram & coat signature | Free, private, instant identification without servers |
| **💛 Free-Help Studio** | Create shareable adoption flyers, badges & stories | HTML5 Canvas client render & PNG download | Allows students & non-donors to help save lives |
| **⚖️ 25%+ Fairness Reserve** | Guarantees minimum funding allocation for elderly & disabled strays | Algorithmic fairness floor in `engine.js` | Prevents "cute puppy" donation bias |

---

## 📊 Competition Track Alignment (PetFinder.my Hackathon)

```
┌────────────────────────────────────────────────────────────────────────┐
│                   🏆 Kaggle AI Fur Good Award Tracks                   │
├────────────────────────────────┬───────────────────────────────────────┤
│ 🥇 Main Track ($20K / $10K / $5K)│ Real-world adoption accelerator for SEA│
│ 🥈 Budget Deployment ($5,000)   │ $0.00 Server AI cost per 1,000 users   │
│ 🥉 Community Engagement ($5,000)│ Street Rescue SOS, Quests, & Site Tour│
│ 🏅 Premium Feature ($5,000)     │ 3D Dog Mascot, Twin Studio, Lightbox  │
└────────────────────────────────┴───────────────────────────────────────┘
```

---

## 🔒 Strict Competition Rules Verification

1. **Zero Web Scraping:** Uses only the provided sample dataset and offline bundle (`data/furforward_bundle.json`). Never makes unauthorized requests to PetFinder.my.
2. **Purely Digital Operations:** 100% digital engagement, certificates, and escrow receipts—zero physical inventory or shipping logistics.
3. **Verified ML Methodology:** Full Kaggle notebook demonstrating 5-fold cross-validation, feature importance, and causal intervention optimization.

---

## 🛡️ Proprietary Intellectual Property & License

**Copyright © 2026–2027 FurForward & PawPulse Care. All Rights Reserved.**

```
================================================================================
                            PROPRIETARY NOTICE
================================================================================
The algorithms, user interface layout, game-guided onboarding system, edge-native 
neural inference routines, and code contained in this repository are the exclusive 
intellectual property of the FurForward / PawPulse Care project authors.

- Unauthorized copying, commercial reproduction, sublicensing, reverse engineering, 
  or redistribution in competing projects is strictly prohibited.
- Hackathon Evaluation License: Authorized judges, mentors, and administrators 
  of the "PetFinder.my - AI Fur Good" Kaggle competition are granted non-exclusive, 
  royalty-free permission to inspect, execute, and assess this submission.
================================================================================
```

---

<p align="center">
  <b>🐾 PawPulse Care — Built with empathy, transparency, and high-performance edge AI.</b>
</p>
