/**
 * FurForward 2.0 — Handover-Ready Payment Adapter (Stripe + PayPal)
 * Zero secret keys ever stored or accepted in the browser.
 *
 * Production handover:
 * - PayPal Business Email can generate live PayPal Donate URLs directly (zero server needed).
 * - Stripe Connect charges & webhook escrow updates MUST run via server/stripe-paypal-backend.js.
 */
(function (root) {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
  const STRIPE_ACCT_RE = /^acct_[a-zA-Z0-9]{6,}$/;
  const STRIPE_PK_RE = /^pk_(test|live)_[a-zA-Z0-9]{10,}$/;
  const SECRET_LEAK_RE = /^(sk_|rk_|whsec_)/i;
  const PAYPAL_ID_RE = /^[a-zA-Z0-9_-]{8,128}$/;

  function validateConfig(cfg) {
    const errors = [];
    const warnings = [];
    const info = [];

    const stripeAcct = String(cfg.stripeId || "").trim();
    const stripePk = String(cfg.stripePk || "").trim();
    const paypalEmail = String(cfg.paypalEmail || "").trim();
    const paypalId = String(cfg.paypalId || "").trim();

    // 1. Block accidental secret keys immediately
    if (SECRET_LEAK_RE.test(stripeAcct) || SECRET_LEAK_RE.test(stripePk)) {
      errors.push("BLOCKED: Never paste Stripe SECRET keys (sk_/rk_/whsec_) in the browser. Store them only in server environment variables.");
    }

    // 2. Stripe Account ID check
    let stripeAcctValid = false;
    if (stripeAcct) {
      if (STRIPE_ACCT_RE.test(stripeAcct)) {
        stripeAcctValid = true;
        info.push("Stripe Account ID format valid (acct_...).");
      } else if (!SECRET_LEAK_RE.test(stripeAcct)) {
        warnings.push("Stripe Account ID should start with acct_ (from Stripe Connect dashboard).");
      }
    }

    // 3. Stripe Publishable Key check
    let stripePkValid = false;
    if (stripePk) {
      if (STRIPE_PK_RE.test(stripePk)) {
        stripePkValid = true;
        const mode = stripePk.startsWith("pk_live_") ? "LIVE" : "TEST";
        info.push(`Stripe Publishable Key valid (${mode} mode).`);
      } else if (!SECRET_LEAK_RE.test(stripePk)) {
        warnings.push("Stripe Publishable Key should start with pk_test_ or pk_live_.");
      }
    }

    // 4. PayPal Business Email check (separate field!)
    let paypalEmailValid = false;
    if (paypalEmail) {
      if (EMAIL_RE.test(paypalEmail)) {
        paypalEmailValid = true;
        info.push("PayPal Business Email format valid (confirm live business status via PayPal OAuth/test donation before launch).");
      } else {
        errors.push("PayPal Business Email format is invalid (example: donations@yourfoundation.org).");
      }
    }

    // 5. PayPal Merchant ID / SDK Client ID check
    let paypalIdValid = false;
    if (paypalId) {
      if (PAYPAL_ID_RE.test(paypalId)) {
        paypalIdValid = true;
        info.push("PayPal Merchant/Client ID format valid.");
      } else {
        warnings.push("PayPal Merchant/Client ID should be 8–128 alphanumeric/hyphen/underscore characters (never paste Client Secret).");
      }
    }

    const ok = errors.length === 0;
    return {
      ok,
      stripeAcctValid,
      stripePkValid,
      paypalEmailValid,
      paypalIdValid,
      errors,
      warnings,
      info,
      canDirectPayPalDonate: paypalEmailValid,
      note: "Browser checks validate format only; real PayPal Business & Stripe account ownership MUST be confirmed via OAuth/webhook verification on your backend."
    };
  }

  // Compact zero-API-cost reference FX rates relative to 1 MYR (update periodically or fetch free FX on server)
  const FX_FROM_MYR = {
    MYR: { symbol: "RM ", rate: 1.0,    decimals: 0, paypalSupported: true },
    USD: { symbol: "$",   rate: 0.225,  decimals: 2, paypalSupported: true },
    INR: { symbol: "₹",   rate: 19.0,   decimals: 0, paypalSupported: false }, // Reference display; PayPal cross-border checkout charges USD/MYR
    EUR: { symbol: "€",   rate: 0.208,  decimals: 2, paypalSupported: true },
    GBP: { symbol: "£",   rate: 0.176,  decimals: 2, paypalSupported: true },
    SGD: { symbol: "S$",  rate: 0.30,   decimals: 2, paypalSupported: true },
    CNY: { symbol: "¥",   rate: 1.63,   decimals: 0, paypalSupported: false }, // Reference display; PayPal cross-border settles in USD
    AUD: { symbol: "A$",  rate: 0.35,   decimals: 2, paypalSupported: true },
    CAD: { symbol: "C$",  rate: 0.31,   decimals: 2, paypalSupported: true },
    JPY: { symbol: "¥",   rate: 34.0,   decimals: 0, paypalSupported: true },
    AED: { symbol: "AED ",rate: 0.83,   decimals: 2, paypalSupported: false },
    THB: { symbol: "฿",   rate: 7.7,    decimals: 0, paypalSupported: true },
    PHP: { symbol: "₱",   rate: 13.0,   decimals: 0, paypalSupported: true },
    IDR: { symbol: "Rp ", rate: 3600,   decimals: 0, paypalSupported: false },
    KRW: { symbol: "₩",   rate: 315,    decimals: 0, paypalSupported: false },
  };

  function convertFromMYR(amountMYR, currency = "MYR") {
    const info = FX_FROM_MYR[currency] || FX_FROM_MYR.MYR;
    return Number(amountMYR || 0) * info.rate;
  }

  function formatFromMYR(amountMYR, currency = "MYR") {
    const code = FX_FROM_MYR[currency] ? currency : "MYR";
    const info = FX_FROM_MYR[code];
    const val = convertFromMYR(amountMYR, code);
    return info.symbol + val.toLocaleString(undefined, {
      minimumFractionDigits: info.decimals,
      maximumFractionDigits: info.decimals,
    });
  }

  // Zero-IP, zero-API, 100% on-device privacy-compliant currency detection via timezone & browser locale
  const TZ_TO_CURRENCY = {
    "Asia/Kolkata": "INR", "Asia/Calcutta": "INR",
    "Asia/Kuala_Lumpur": "MYR", "Asia/Kuching": "MYR",
    "Asia/Singapore": "SGD",
    "Asia/Tokyo": "JPY",
    "Asia/Dubai": "AED", "Asia/Abu_Dhabi": "AED",
    "Asia/Bangkok": "THB",
    "Asia/Manila": "PHP",
    "Asia/Jakarta": "IDR", "Asia/Makassar": "IDR", "Asia/Jayapura": "IDR",
    "Asia/Seoul": "KRW",
    "Asia/Shanghai": "CNY", "Asia/Chongqing": "CNY", "Asia/Harbin": "CNY", "Asia/Urumqi": "CNY",
    "Europe/London": "GBP"
  };

  const REGION_TO_CURRENCY = {
    IN: "INR", MY: "MYR", US: "USD", GB: "GBP", UK: "GBP", SG: "SGD",
    CN: "CNY", AU: "AUD", CA: "CAD", JP: "JPY", AE: "AED",
    TH: "THB", PH: "PHP", ID: "IDR", KR: "KRW",
    DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", BE: "EUR",
    AT: "EUR", PT: "EUR", IE: "EUR", FI: "EUR", GR: "EUR"
  };

  function detectLocalCurrency() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (tz && TZ_TO_CURRENCY[tz] && FX_FROM_MYR[TZ_TO_CURRENCY[tz]]) {
        return { currency: TZ_TO_CURRENCY[tz], source: "timezone" };
      }
      if (tz.startsWith("Australia/")) return { currency: "AUD", source: "timezone" };
      if (tz.startsWith("Europe/")) {
        if (tz === "Europe/London" || tz === "Europe/Belfast") return { currency: "GBP", source: "timezone" };
        const euroZones = ["Paris","Berlin","Rome","Madrid","Amsterdam","Brussels","Vienna","Lisbon","Dublin","Helsinki","Athens","Warsaw","Prague","Budapest","Stockholm","Oslo","Copenhagen","Zurich"];
        if (euroZones.some((c) => tz.includes(c))) return { currency: "EUR", source: "timezone" };
      }
      if (tz.startsWith("America/")) {
        if (["Toronto","Vancouver","Montreal","Edmonton","Winnipeg","Halifax","St_Johns"].some((c) => tz.includes(c))) {
          return { currency: "CAD", source: "timezone" };
        }
        return { currency: "USD", source: "timezone" };
      }
      const langs = Array.isArray(navigator.languages) && navigator.languages.length
        ? navigator.languages
        : [navigator.language || ""];
      for (const lang of langs) {
        const parts = String(lang).split(/[-_]/);
        if (parts.length >= 2) {
          const region = parts[parts.length - 1].toUpperCase();
          if (REGION_TO_CURRENCY[region] && FX_FROM_MYR[REGION_TO_CURRENCY[region]]) {
            return { currency: REGION_TO_CURRENCY[region], source: "locale" };
          }
        }
      }
    } catch (_) {}
    return { currency: "USD", source: "default" };
  }

  function buildPayPalDonateUrl({ businessEmail, amountRM, itemName, currency = "MYR", sandbox = true }) {
    if (!businessEmail || !EMAIL_RE.test(businessEmail)) return null;
    const base = sandbox
      ? "https://www.sandbox.paypal.com/donate/"
      : "https://www.paypal.com/donate/";
    const info = FX_FROM_MYR[currency] || FX_FROM_MYR.MYR;
    // Use selected currency on PayPal when supported; safely convert INR display to USD for cross-border PayPal checkout
    const ppCurrency = info.paypalSupported ? currency : "USD";
    const ppAmount = convertFromMYR(amountRM, ppCurrency);
    const params = new URLSearchParams({
      business: businessEmail.trim(),
      currency_code: ppCurrency,
      item_name: itemName || "FurForward Animal Welfare Rescue Unlock",
    });
    if (amountRM && Number(amountRM) > 0) {
      params.set("amount", String(ppAmount.toFixed(2)));
    }
    return `${base}?${params.toString()}`;
  }

  root.FurForwardPayments = { FX_FROM_MYR, convertFromMYR, formatFromMYR, detectLocalCurrency, validateConfig, buildPayPalDonateUrl };
})(typeof window !== "undefined" ? window : globalThis);
