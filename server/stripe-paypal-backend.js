/**
 * FurForward 2.0 — Handover-Ready Payment Backend Template (Node.js / Express)
 * ============================================================================
 * Use this OPTIONAL serverless/Node backend ONLY when a real foundation goes
 * live with Stripe Connect charges, PayPal Orders v2, and signed webhooks.
 *
 * Setup:
 *   1. npm init -y && npm install express stripe dotenv
 *   2. Copy .env.example -> .env and fill real keys (NEVER commit .env!)
 *   3. node server/stripe-paypal-backend.js
 *
 * Note: For the Kaggle hackathon demo, static browser mode needs ZERO server ($0/mo).
 */

require("dotenv").config();
const express = require("express");
const Stripe = require("stripe");

const app = express();
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

// Webhook endpoint MUST receive raw body before express.json()
app.post("/webhooks/stripe", express.raw({ type: "application/json" }), (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(503).json({ error: "Stripe webhook not configured" });
  }
  const sig = req.headers["stripe-signature"];
  try {
    const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      // TODO: Persist escrow ledger entry in DB keyed by session.id (idempotent!)
      // Apply Trust-Tier cap before calling stripe.transfers.create() to shelter's acct_...
      console.log("[STRIPE VERIFIED]", session.id, session.metadata);
    }
    res.json({ received: true });
  } catch (err) {
    console.error("[STRIPE WEBHOOK ERROR]", err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
});

app.use(express.json());

// Create Stripe Checkout Session using destination shelter's Connect Account ID
app.post("/api/stripe/checkout", async (req, res) => {
  if (!stripe) return res.status(503).json({ error: "Set STRIPE_SECRET_KEY in .env" });
  const { amountRM, petId, petName, shelterStripeAcctId, trustLevel } = req.body || {};
  if (!amountRM || amountRM < 5 || !/^acct_/.test(shelterStripeAcctId || "")) {
    return res.status(400).json({ error: "Invalid amount or shelter acct_ ID" });
  }
  const instantPctByLevel = { 0: 0, 1: 0.2, 2: 0.5, 3: 0.85 };
  const instantPct = instantPctByLevel[Number(trustLevel)] ?? 0;
  const amountSen = Math.round(Number(amountRM) * 100);
  const transferSen = Math.round(amountSen * instantPct);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [{
        price_data: {
          currency: "myr",
          unit_amount: amountSen,
          product_data: { name: `FurForward Rescue Unlock — ${petName || petId}` },
        },
        quantity: 1,
      }],
      // Hold remainder in platform escrow until vet/photo receipt verification!
      ...(transferSen > 0 ? {
        payment_intent_data: {
          transfer_data: { destination: shelterStripeAcctId, amount: transferSen },
        },
      } : {}),
      metadata: { petId: String(petId), shelterStripeAcctId, trustLevel: String(trustLevel || 0) },
      success_url: `${process.env.APP_URL}/?status=success`,
      cancel_url: `${process.env.APP_URL}/?status=cancelled`,
    });
    res.json({ url: session.url, id: session.id, escrowHeldSen: amountSen - transferSen });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Verify PayPal Merchant / Orders v2 (Server OAuth token exchange — keeps Client Secret safe!)
app.post("/api/paypal/create-order", async (req, res) => {
  const { PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_ENV } = process.env;
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    return res.status(503).json({ error: "Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in .env" });
  }
  const base = PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
  const { amountRM, petName, payeeEmail } = req.body || {};
  try {
    const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString("base64");
    const tokenResp = await fetch(`${base}/v1/oauth2/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    });
    const { access_token } = await tokenResp.json();
    const orderResp = await fetch(`${base}/v2/checkout/orders`, {
      method: "POST",
      headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{
          description: `FurForward Unlock — ${petName || "Shelter Pet"}`,
          amount: { currency_code: "MYR", value: Number(amountRM || 10).toFixed(2) },
          ...(payeeEmail ? { payee: { email_address: payeeEmail } } : {}),
        }],
      }),
    });
    res.json(await orderResp.json());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const port = Number(process.env.PORT || 8787);
app.listen(port, () => console.log(`FurForward payment backend listening on http://localhost:${port}`));
