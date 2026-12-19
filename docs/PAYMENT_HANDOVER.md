# Payment Handover Guide — Stripe & PayPal (PawPulse Care)

This guide is for handing **FurForward 2.0** directly to **PetFinder.my** or any registered animal welfare foundation/trust.

## 1. Zero-Cost vs Live Processing Reality
- **Monthly/Running Cost:** **$0/month** for both Stripe and PayPal accounts and sandbox testing.
- **ML Inference & Hosting:** **$0.00 / 1,000 users** (100% browser-native).
- **Live Transaction Fees:** Standard Stripe/PayPal processing fees apply only when real donors pay live (verified registered charities/nonprofits can apply for discounted rates). Zero-fee **Direct Bank / DuitNow QR** is supported for **Level 2–3 verified trusts**.

## 2. Dedicated Fields in the Admin Portal (`5. Shelter Trust & Payouts`)
| Field | Gateway | Example | Safe in Browser? |
|---|---|---|---|
| **Trust / NGO Reg No.** | Compliance | `PPM-001-10-12345` | Yes (public) |
| **Stripe Account ID** | Stripe Connect | `acct_1Example...` | Yes (public) |
| **Stripe Publishable Key** | Stripe Checkout | `pk_test_...` / `pk_live_...` | Yes (public) |
| **PayPal Business Email** | PayPal Donate URL | `donations@foundation.org` | Yes (public) |
| **PayPal Merchant / Client ID** | PayPal JS SDK | `MERCHANTID` / Client ID | Yes (public) |

> **NEVER put in the browser:** `sk_live_...`, `sk_test_...`, `rk_...`, `whsec_...`, or `PAYPAL_CLIENT_SECRET`.  
> FurForward's `app/payments.js` automatically blocks accidental secret-key pastes.

## 3. Going Live — Step by Step
### Option A: Zero-Server PayPal Donate Links (Fastest, 2 Minutes)
1. Open a free **PayPal Business Account** for the foundation and verify the charity bank account.
2. Enter the **PayPal Business Email** in `5. Shelter Trust & Payouts`.
3. `FurForwardPayments.buildPayPalDonateUrl(...)` generates a live `https://www.paypal.com/donate/?business=...` URL automatically (switch `sandbox: false` for production).

### Option B: Full Escrow + Stripe Connect + PayPal Orders v2 (Recommended Production)
1. Deploy [`server/stripe-paypal-backend.js`](../server/stripe-paypal-backend.js) to any Node host (Cloudflare Workers / Render / Railway / Cloud Run).
2. Copy [`server/.env.example`](../server/.env.example) to `.env` on the server and add live keys.
3. Configure Stripe Connect webhook pointing to `/webhooks/stripe` with `STRIPE_WEBHOOK_SECRET`.
4. Replace browser-local demo state (`localStorage`) with a real database table storing `trustRegNo`, `trustLevel`, `escrowHeldRM`, `releasedRM`, and `reports` (idempotently keyed by webhook `session.id`).
5. **Account Ownership Verification:** Browser format checks verify *syntax only*. Before raising a shelter from **L1 → L2/L3**, verify official NGO registration docs plus PayPal/Stripe OAuth onboarding (or a tiny verified test payout).

## 4. Trust-Level Anti-Scam Escrow Policy
- **L0 (Unverified):** 0% instant / 100% held in escrow
- **L1 (ID connected):** 20% instant (cap RM 150)
- **L2 (Official Reg No. + verified docs + 2 vet/care receipts):** 50% instant (cap RM 1,500)
- **L3 (Audited partner, 5+ receipts, 0 reports):** 85% instant (cap RM 5,000)
- **Auto-Freeze:** Reaching **3 independent community scam reports** automatically locks instant payouts to **RM 0** pending human review.
