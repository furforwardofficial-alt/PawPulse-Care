# PawPulse Care — Edge-Native Fundraising, Emergency Rescue & Adoption OS for PetFinder.my

> Built for the [PetFinder.my - AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good) Kaggle Hackathon ($50,000 prize pool).

## Objective
Turn static "Donate Now" buttons into a zero-cost, bot-resistant, fairness-aware fundraising engine that helps animal shelters and rescuers fund food, medical care, and rescue operations sustainably.

## Target Tracks
- **Main Track** ($20,000 / $10,000 / $5,000)
- **Budget Deployment Award** ($5,000) — near-$0 hosting & inference cost via browser ONNX/WASM
- **Community Engagement Award** ($5,000) — verified engagement loops with TrustShield bot filtering
- **Premium Feature Award** ($5,000) — give-to-get AI Adoption Card & Care Studio

## Hard Competition Rules (Must Never Violate)
1. **Zero scraping:** Never scrape or query the live PetFinder.my website or app.
2. **Purely digital:** No physical merchandise, warehousing, or delivery logistics.
3. **Required cost metric:** Estimate hosting & inference cost **per 1,000 users** relative to expected funds raised.
4. **Required ML core:** End-to-end public Kaggle Notebook with genuine data science / ML under the hood.
5. **Required submission package:** Working demo/app, public Kaggle Notebook, GitHub repo, Kaggle Writeup (<= 1,500 words), Demo Video (<= 3 min).
6. **Deadline:** 28 February 2027 (11:59 PM UTC). Target internal freeze: 26 February 2027.

## Directory Structure
- `index.html`, `styles.css`, `app.js`, `engine.js`, `auth.js`, `payments.js`, `data/`, `assets/` — Unified static web app (GitHub Pages ready, zero build step!)
- `notebooks/` — Public Kaggle Notebook (`furforward_kaggle.ipynb`) & offline training pipeline
- `embed/` — Drop-in 1-line `<script>` shelter fundraising widget
- `server/` — Optional production Stripe Connect & PayPal Orders v2 backend template
- `docs/` — Architecture specs, writeup draft, payment handover guide & compliance notes

## Repository & Live App
- **GitHub:** https://github.com/furforwardofficial-alt/PawPulse-Care
- **Live GitHub Pages (after making repo public & enabling Pages):** https://furforwardofficial-alt.github.io/PawPulse-Care/
