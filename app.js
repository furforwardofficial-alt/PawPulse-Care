(async function () {
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let bundle = null;
  let bundleBytes = 0;

  async function loadInitialBundle() {
    if (window.location.protocol !== "file:") {
      try {
        const res = await fetch("data/furforward_bundle.json");
        if (res.ok) {
          const text = await res.text();
          bundleBytes = text.length;
          return JSON.parse(text);
        }
      } catch (_) {
        // Fall through to embedded JS bundle
      }
    }
    if (window.FURFORWARD_DEFAULT_BUNDLE) {
      const text = JSON.stringify(window.FURFORWARD_DEFAULT_BUNDLE);
      bundleBytes = text.length;
      return window.FURFORWARD_DEFAULT_BUNDLE;
    }
    throw new Error("No FurForward bundle found. Ensure data/furforward_bundle.js or data/furforward_bundle.json exists.");
  }

  try {
    bundle = await loadInitialBundle();
  } catch (err) {
    document.getElementById("dataModeBadge").textContent = "Bundle Load Error";
    document.getElementById("petGrid").innerHTML = `<div class="card"><strong>Could not load bundle:</strong> ${err.message}</div>`;
    return;
  }

  const CUSTOM_PETS_KEY = "furforward_custom_pets_v1";
  let customPets = [];
  try {
    const rawCP = JSON.parse(localStorage.getItem(CUSTOM_PETS_KEY) || "[]");
    if (Array.isArray(rawCP)) customPets = rawCP;
  } catch (_) {}
  function cloudUpsert(id, kind, payload) {
    if (typeof PawPulseCloud !== "undefined" && PawPulseCloud && typeof PawPulseCloud.upsert === "function") {
      PawPulseCloud.upsert(id, kind, payload);
    }
  }
  function cloudRemove(id) {
    if (typeof PawPulseCloud !== "undefined" && PawPulseCloud && typeof PawPulseCloud.remove === "function") {
      PawPulseCloud.remove(id);
    }
  }
  function saveCustomPets() {
    try { localStorage.setItem(CUSTOM_PETS_KEY, JSON.stringify(customPets)); } catch (_) {}
    customPets.forEach((p) => { if (p && p.id) cloudUpsert("pet:" + p.id, "pet", p); });
  }
  function rebuildScoredPets() {
    scoredPets = [...customPets, ...bundle.samplePets].map((p) => {
      const scored = FurForwardEngine.predictPet(p, bundle);
      if (p.shelterId) scored.shelterId = p.shelterId;
      return scored;
    });
  }
  let scoredPets = [];
  rebuildScoredPets();

  // Bind core header & modal buttons FIRST so they ALWAYS work regardless of saved localStorage state
  const navMenuBtn = document.getElementById("navMenuBtn");
  const navMenuPanel = document.getElementById("navMenuPanel");
  const closeNavMenu = () => {
    if (navMenuPanel) navMenuPanel.classList.remove("open");
    if (navMenuBtn) {
      navMenuBtn.classList.remove("open");
      navMenuBtn.setAttribute("aria-expanded", "false");
    }
  };
  if (navMenuBtn && navMenuPanel) {
    navMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !navMenuPanel.classList.contains("open");
      navMenuPanel.classList.toggle("open", willOpen);
      navMenuBtn.classList.toggle("open", willOpen);
      navMenuBtn.setAttribute("aria-expanded", String(willOpen));
    });
    document.addEventListener("click", (e) => {
      if (navMenuPanel.classList.contains("open") && !navMenuPanel.contains(e.target) && !navMenuBtn.contains(e.target)) {
        closeNavMenu();
      }
    });
  }
  const headerOrgBtn = document.getElementById("orgAdminBtn");
  if (headerOrgBtn) {
    headerOrgBtn.addEventListener("click", () => {
      closeNavMenu();
      try { openTrustModal(); } catch (err) { console.error(err); }
    });
  }
  const headerDonorBtn = document.getElementById("donorAccountBtn");
  if (headerDonorBtn) {
    headerDonorBtn.addEventListener("click", () => {
      closeNavMenu();
      try {
        renderDonorModal();
        document.getElementById("donorModal").classList.add("open");
      } catch (err) { console.error(err); }
    });
  }
  const earlyShareBtn = document.getElementById("shareSiteBtn");
  if (earlyShareBtn) {
    earlyShareBtn.addEventListener("click", () => {
      closeNavMenu();
      try { sharePetOrSite(null); } catch (err) { console.error(err); }
    });
  }
  const impactWalletPill = document.getElementById("impactWallet");
  if (impactWalletPill) {
    impactWalletPill.style.cursor = "pointer";
    impactWalletPill.title = "View your Impact & Donation History";
    impactWalletPill.addEventListener("click", () => {
      closeNavMenu();
      try {
        renderDonorModal();
        document.getElementById("donorModal").classList.add("open");
      } catch (err) { console.error(err); }
    });
  }
  const heroSosBtn = document.getElementById("heroSosBtn");
  if (heroSosBtn) {
    heroSosBtn.addEventListener("click", () => {
      try { openSosModal(); } catch (err) { console.error(err); }
    });
  }
  const heroFreeHelpBtn = document.getElementById("heroFreeHelpBtn");
  if (heroFreeHelpBtn) {
    heroFreeHelpBtn.addEventListener("click", () => {
      try {
        goToTab("youth");
        const el = document.getElementById("tab-youth");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        showToast("Help for FREE: share posters on Instagram/WhatsApp, foster, or rewrite a 30s bio!");
      } catch (err) { console.error(err); }
    });
  }
  const youthOpenShareKitBtn = document.getElementById("youthOpenShareKitBtn");
  if (youthOpenShareKitBtn) {
    youthOpenShareKitBtn.addEventListener("click", () => {
      try { sharePetOrSite(null); } catch (err) { console.error(err); }
    });
  }
  const youthCopyKitBtn = document.getElementById("youthCopyKitBtn");
  if (youthCopyKitBtn) {
    youthCopyKitBtn.addEventListener("click", () => {
      const baseUrl = window.location.href.split("?")[0].split("#")[0];
      const storyCaption = [
        "🌿 *PawPulse Care* — Every Heartbeat Deserves a Safe Way Home! 🐾",
        "",
        "You don't need big money to save a shelter dog or cat:",
        "💛 Donate verified care from $0.01 / ₹1",
        "🏡 Apply to adopt rescued pets for FREE",
        "🚨 Report an injured stray via Street Rescue SOS",
        "🔒 100% Escrow-Verified Shelters",
        "",
        "👉 Tap to help or share:",
        baseUrl,
        "",
        "#PawPulseCare #AdoptDontShop #AnimalRescue #StreetDogs #SaveAnimals"
      ].join("\n");
      copyShareText(storyCaption, "Copied Instagram & WhatsApp Story caption with hashtags!");
    });
  }
  const youthGoFosterBtn = document.getElementById("youthGoFosterBtn");
  if (youthGoFosterBtn) {
    youthGoFosterBtn.addEventListener("click", () => {
      try {
        goToTab("shelters");
        const form = document.getElementById("fosterForm");
        if (form) form.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (err) { console.error(err); }
    });
  }
  const themeBtn = document.getElementById("themeToggleBtn");
  const themeIcon = document.getElementById("themeToggleIcon");
  const applyTheme = (mode) => {
    const isNight = mode === "night";
    if (document.documentElement) {
      document.documentElement.setAttribute("data-theme", isNight ? "night" : "light");
    }
    if (themeIcon) themeIcon.textContent = isNight ? "☀️" : "🌙";
    if (themeBtn) themeBtn.title = isNight ? "Switch to Calm Light Mode" : "Switch to Peaceful Night Mode";
  };
  applyTheme(localStorage.getItem("pawpulse_theme") || "light");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement && document.documentElement.getAttribute("data-theme") === "night" ? "light" : "night";
      localStorage.setItem("pawpulse_theme", next);
      applyTheme(next);
    });
  }

  // Hide "Preview Mode" pill from Donor View so real visitors only see a clean app
  const headerBadge = document.getElementById("dataModeBadge");
  if (headerBadge && bundle.isDemoPreview) headerBadge.style.display = "none";

  let judgeTechMode = false;
  function updateHeader() {
    document.getElementById("statBundleKB").textContent = (bundleBytes / 1024).toFixed(1) + " KB";
    const badge = document.getElementById("dataModeBadge");
    if (bundle.isDemoPreview) {
      badge.textContent = "Preview Mode";
      badge.className = "pill pill-coral";
      document.getElementById("previewNotice").style.display = judgeTechMode ? "flex" : "none";
    } else {
      badge.textContent = `Live Model (${bundle.rowCount ? bundle.rowCount.toLocaleString() + " pets" : "trained"})`;
      badge.className = "pill pill-green";
      document.getElementById("previewNotice").style.display = "none";
    }
  }
  updateHeader();

  // Local-first Impact Wallet & Shelter Trust Registry (persisted in localStorage)
  const ADOPTIONS_KEY = "furforward_adoptions_v1";
  const DONOR_USERS_KEY = "furforward_donors_v1";
  const DONOR_SESSION_KEY = "furforward_donor_session_v1";
  const DONOR_HISTORY_KEY = "furforward_donor_history_v1";

  let donorUsers = {};
  let donorSession = null;
  let donorHistory = [];
  try { donorUsers = JSON.parse(localStorage.getItem(DONOR_USERS_KEY) || "{}") || {}; } catch (_) {}
  try { donorSession = JSON.parse(localStorage.getItem(DONOR_SESSION_KEY) || "null"); } catch (_) {}
  try { donorHistory = JSON.parse(localStorage.getItem(DONOR_HISTORY_KEY) || "[]") || []; } catch (_) {}

  function saveDonorState() {
    try {
      localStorage.setItem(DONOR_USERS_KEY, JSON.stringify(donorUsers));
      if (donorSession) localStorage.setItem(DONOR_SESSION_KEY, JSON.stringify(donorSession));
      else localStorage.removeItem(DONOR_SESSION_KEY);
      localStorage.setItem(DONOR_HISTORY_KEY, JSON.stringify(donorHistory));
    } catch (_) {}
  }

  function recordDonorEvent(ev) {
    donorHistory.unshift({
      ...ev,
      userEmail: donorSession ? donorSession.email : "guest",
      at: new Date().toLocaleString(),
    });
    saveDonorState();
    updateDonorHeaderBtn();
  }

  function simpleHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "dh_" + (h >>> 0).toString(16).padStart(8, "0");
  }

  function updateDonorHeaderBtn() {
    const btn = document.getElementById("donorAccountBtn");
    const circle = document.getElementById("donorAvatarCircle");
    const cap = document.getElementById("donorAvatarCaption");
    if (!btn) return;
    if (donorSession) {
      const displayName = donorSession.name || donorSession.email.split("@")[0];
      if (circle) {
        circle.textContent = displayName.trim().charAt(0).toUpperCase();
        circle.classList.add("signed-in");
      }
      if (cap) cap.textContent = displayName.trim().split(" ")[0].slice(0, 10);
      btn.title = `${displayName} • Donor History`;
    } else {
      if (circle) {
        circle.textContent = "👤";
        circle.classList.remove("signed-in");
      }
      if (cap) cap.textContent = "Donor/User";
      btn.title = "Donor/User Sign In";
    }
  }
  updateDonorHeaderBtn();

  const ADOPTED_KEY = "furforward_adopted_v1";
  let adoptedPetIds = new Set();
  try {
    const rawIds = JSON.parse(localStorage.getItem(ADOPTED_KEY) || "[]");
    if (Array.isArray(rawIds)) adoptedPetIds = new Set(rawIds);
  } catch (_) {}
  function saveAdoptedIds() {
    try { localStorage.setItem(ADOPTED_KEY, JSON.stringify([...adoptedPetIds])); } catch (_) {}
  }

  let adoptions = [];
  try {
    const rawAd = JSON.parse(localStorage.getItem(ADOPTIONS_KEY) || "[]");
    if (Array.isArray(rawAd)) adoptions = rawAd;
  } catch (_) {}
  function saveAdoptions() {
    try { localStorage.setItem(ADOPTIONS_KEY, JSON.stringify(adoptions)); } catch (_) {}
    cloudUpsert("adoptions_list", "adoptions", adoptions);
  }

  let totalRM = 0, totalDays = 0;
  const fundedSet = new Set();
  const PET_RAISED_KEY = "pawpulse_pet_raised_v1";
  const PET_BILLS_KEY = "pawpulse_pet_bills_v1";
  let petRaisedMap = {};
  let petBillOverrides = {};
  try { petRaisedMap = JSON.parse(localStorage.getItem(PET_RAISED_KEY) || "{}") || {}; } catch (_) {}
  try { petBillOverrides = JSON.parse(localStorage.getItem(PET_BILLS_KEY) || "{}") || {}; } catch (_) {}

  function getPetBill(p) {
    const ov = petBillOverrides[p.id];
    return {
      need: ov && ov.customNeed !== undefined ? ov.customNeed : (p.customNeed || ""),
      costRM: ov && ov.customCostRM !== undefined ? Number(ov.customCostRM) || 0 : (Number(p.customCostRM) || 0),
    };
  }
  function getPetTargetRM(p) {
    const b = getPetBill(p);
    return +Math.max(1, (Number(p.fullCareTargetRM) || 0) + b.costRM).toFixed(2);
  }
  function getPetRaisedRM(petId) {
    return +(Number(petRaisedMap[petId]) || 0).toFixed(2);
  }
  function getPetRemainingRM(p) {
    return +Math.max(0, getPetTargetRM(p) - getPetRaisedRM(p.id)).toFixed(2);
  }
  function addPetRaisedRM(petId, amtRM) {
    petRaisedMap[petId] = +(getPetRaisedRM(petId) + Number(amtRM || 0)).toFixed(2);
    try { localStorage.setItem(PET_RAISED_KEY, JSON.stringify(petRaisedMap)); } catch (_) {}
    cloudUpsert("raised:" + petId, "pet_raised", { petId, amountRM: petRaisedMap[petId] });
  }
  function savePetBillOverride(petId, need, costRM) {
    petBillOverrides[petId] = { customNeed: String(need || "").trim(), customCostRM: +Math.max(0, Number(costRM) || 0).toFixed(2) };
    try { localStorage.setItem(PET_BILLS_KEY, JSON.stringify(petBillOverrides)); } catch (_) {}
    cloudUpsert("bill:" + petId, "pet_bill", { petId, ...petBillOverrides[petId] });
  }
  const STORAGE_KEY = "furforward_shelters_v1";
  function defaultShelters() {
    return {
      "selangor-rescue": { id: "selangor-rescue", name: "Selangor Rescue (SPCA Demo)", phone: "+60 3-4256 5312", animalFocus: "All Animals", location: "Selangor", bio: "Registered shelter rescuing stray dogs and cats across Selangor with monthly vet audits.", logoDataUrl: "", trustRegNo: "ROS-PPM-001-10-DEMO", stripeId: "acct_1SelangorDemoMY", stripePk: "pk_test_51DemoSelangorKey001", paypalEmail: "selangor@rescue.example", paypalId: "MERCHANT_SEL_001", docsVerified: true, receipts: 7, reports: 0, raisedRM: 1420 },
      "kuala-lumpur-rescue": { id: "kuala-lumpur-rescue", name: "KL Stray Care", phone: "+60 12-301 4455", animalFocus: "Cats Only", location: "Kuala Lumpur", bio: "Volunteer cat rescue & sterilization collective in Kuala Lumpur.", logoDataUrl: "", trustRegNo: "ROS-PPM-004-14-DEMO", stripeId: "acct_1KLDemoMY", stripePk: "", paypalEmail: "klcare@rescue.example", paypalId: "MERCHANT_KL_002", docsVerified: true, receipts: 3, reports: 0, raisedRM: 680 },
      "penang-rescue": { id: "penang-rescue", name: "Penang Paws Haven", phone: "+60 4-281 6559", animalFocus: "Dogs Only", location: "Penang", bio: "Fostering senior and overlooked dogs awaiting forever homes.", logoDataUrl: "", trustRegNo: "", stripeId: "acct_1PenangDemoMY", stripePk: "", paypalEmail: "", paypalId: "", docsVerified: false, receipts: 1, reports: 0, raisedRM: 320 },
      "johor-rescue": { id: "johor-rescue", name: "Johor Safe Paws", phone: "+60 17-788 2210", animalFocus: "All Animals", location: "Johor", bio: "Emergency stray rescue & medical triage.", logoDataUrl: "", trustRegNo: "", stripeId: "", stripePk: "", paypalEmail: "johor@rescue.example", paypalId: "", docsVerified: false, receipts: 0, reports: 1, raisedRM: 190 },
      "perak-rescue": { id: "perak-rescue", name: "Perak New Account", phone: "", animalFocus: "All Animals", location: "Perak", bio: "Newly registered shelter pending verification.", logoDataUrl: "", trustRegNo: "", stripeId: "", stripePk: "", paypalEmail: "", paypalId: "", docsVerified: false, receipts: 0, reports: 0, raisedRM: 80 },
      "melaka-rescue": { id: "melaka-rescue", name: "Melaka Community Feeder", phone: "+60 16-550 9012", animalFocus: "Dogs Only", location: "Melaka", bio: "Local feeder network supporting community dogs.", logoDataUrl: "", trustRegNo: "", stripeId: "acct_1MelakaDemoMY", stripePk: "", paypalEmail: "", paypalId: "", docsVerified: false, receipts: 1, reports: 0, raisedRM: 210 },
    };
  }
  let shelters = defaultShelters();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") shelters = { ...shelters, ...saved };
  } catch (_) {}
  function saveShelters() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(shelters)); } catch (_) {}
    Object.values(shelters).forEach((s) => { if (s && s.id) cloudUpsert("shelter:" + s.id, "shelter", s); });
  }
  function getShelter(id) {
    if (!shelters[id]) {
      shelters[id] = { id, name: id.replace(/-/g, " "), stripeId: "", paypalId: "", docsVerified: false, receipts: 0, reports: 0, raisedRM: 0 };
    }
    return shelters[id];
  }

  // Multi-currency display helper (100% on-device timezone/locale auto-detection — zero IP tracking, zero consent needed)
  const CURRENCY_KEY = "furforward_currency_v2";
  let currentCurrency = "USD";
  let currencyIsAuto = false;
  try {
    const savedCur = localStorage.getItem(CURRENCY_KEY);
    if (savedCur && FurForwardPayments.FX_FROM_MYR[savedCur]) {
      currentCurrency = savedCur;
    } else if (typeof FurForwardPayments.detectLocalCurrency === "function") {
      const detected = FurForwardPayments.detectLocalCurrency();
      if (detected && FurForwardPayments.FX_FROM_MYR[detected.currency]) {
        currentCurrency = detected.currency;
        currencyIsAuto = detected.source !== "default";
      }
    }
  } catch (_) {}
  function fmt(rm) { return FurForwardPayments.formatFromMYR(rm, currentCurrency); }

  const currencySelect = document.getElementById("currencySelect");
  const currencyAutoBadge = document.getElementById("currencyAutoBadge");
  if (currencySelect) currencySelect.value = currentCurrency;
  if (currencyAutoBadge) {
    currencyAutoBadge.style.display = currencyIsAuto ? "inline-block" : "none";
    if (currencyIsAuto) currencyAutoBadge.title = "Auto-detected locally from your device timezone/locale (no IP tracking)";
  }

  function launchHeartBurst() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const icons = ["💛", "🐾", "❤️", "✨", "🐶"];
    const baseX = window.innerWidth * 0.5;
    const baseY = window.innerHeight * 0.62;
    icons.forEach((icon, i) => {
      const el = document.createElement("span");
      el.className = "burst-heart";
      el.textContent = icon;
      el.style.left = (baseX + (i - 2) * 32) + "px";
      el.style.top = baseY + "px";
      el.style.setProperty("--dx", ((i - 2) * 28) + "px");
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1500);
    });
  }

  function celebrateMascot(msg) {
    const buddy = document.getElementById("mascotBuddy");
    const bubble = document.getElementById("mascotBubble");
    if (!buddy || !bubble) return;
    buddy.classList.remove("happy");
    void buddy.offsetWidth;
    buddy.classList.add("happy", "looking");
    bubble.textContent = msg;
    setTimeout(() => {
      buddy.classList.remove("happy", "looking");
      bubble.textContent = `Woof! ${totalDays.toFixed(1)} happier days unlocked 💛`;
    }, 5500);
  }

  function addImpact(rm, days, msg) {
    totalRM += rm;
    totalDays += days;
    refreshImpactWallet();
    launchHeartBurst();
    celebrateMascot(`Woof! Thank you! ${fmt(rm)} unlocked ~${days} closer days to home! 💛`);
    showToast(msg);
  }
  function refreshImpactWallet() {
    document.getElementById("impactWallet").textContent = `Impact Unlocked: ${fmt(totalRM)} (${totalDays.toFixed(1)} days)`;
  }
  refreshImpactWallet();

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 3200);
  }

  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    });
  });

  // TAB 1: Rescue Unlock Hub
  let currentFilter = "all";
  function renderPets() {
    const grid = document.getElementById("petGrid");
    let list = scoredPets.filter((p) => !adoptedPetIds.has(p.id));
    if (currentFilter === "vulnerable") list = list.filter((p) => p.vulnerable);
    if (currentFilter === "highroi") list.sort((a, b) => (b.bestPaidUnlock || b.bestUnlock).roi - (a.bestPaidUnlock || a.bestUnlock).roi);

    grid.innerHTML = list.map((p) => {
      const done = fundedSet.has(p.id);
      const u = p.bestPaidUnlock || p.bestUnlock;
      const riskPct = Math.round(p.longStayProb * 100);
      const sh = getShelter(p.shelterId);
      const tr = FurForwardEngine.computeTrustTier(sh);
      const tierClass = tr.frozen ? "tier-0" : `tier-${tr.level}`;
      const tierShort = tr.frozen ? "FROZEN" : (tr.level === 3 ? "Trust 3/3 ★" : tr.level === 2 ? "Trust 2/3 ✓" : tr.level === 1 ? "Trust 1/3" : "Trust 0/3");
      const petPhotos = Array.isArray(p.photos) && p.photos.length ? p.photos : (p.photoDataUrl ? [p.photoDataUrl] : []);
      const galleryHtml = petPhotos.length ? `
        <div class="pet-gallery-box" data-petgal="${p.id}" data-idx="0">
          <img src="${petPhotos[0]}" alt="${escHtml(p.name)}" class="pet-gallery-img" loading="lazy" decoding="async" data-zoom-pet="${p.id}" />
          ${petPhotos.length > 1 ? `
            <button type="button" class="gal-nav prev" data-gal-dir="-1" data-gal-pet="${p.id}" aria-label="Previous photo">&lt;</button>
            <button type="button" class="gal-nav next" data-gal-dir="1" data-gal-pet="${p.id}" aria-label="Next photo">&gt;</button>
            <span class="gal-badge" data-gal-badge="${p.id}">1 / ${petPhotos.length}</span>
          ` : ""}
          <button type="button" class="gal-zoom-btn" data-zoom-pet="${p.id}" title="View full-size photo">🔍 Maximize</button>
        </div>` : `
        <div class="pet-gallery-box pet-gallery-empty">
          <div class="pet-empty-art">${p.emoji || (p.species === "Dog" ? "🐕" : "🐈")}</div>
          <div class="pet-empty-tag">🐾 ${p.species} • ${p.colorLabel || "Mixed"} • Awaiting Shelter Photo</div>
        </div>`;
      const avatarHtml = petPhotos.length
        ? `<img src="${petPhotos[0]}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;border-radius:14px;cursor:zoom-in;" data-zoom-pet="${p.id}" />`
        : (p.emoji || (p.species === "Dog" ? "🐕" : "🐈"));
      const billInfo = getPetBill(p);
      const targetRM = getPetTargetRM(p);
      const raisedRM = getPetRaisedRM(p.id);
      const remainingRM = getPetRemainingRM(p);
      const goalReached = remainingRM <= 0.01;
      const fundedPct = Math.min(100, Math.round((raisedRM / Math.max(1, targetRM)) * 100));
      const billParts = [];
      const vaxItem = (p.unlocks || []).find((x) => x.key === "vaccinated");
      const sterItem = (p.unlocks || []).find((x) => x.key === "sterilized");
      if (vaxItem) billParts.push(`Vaccine (${fmt(vaxItem.costRM)})`);
      if (sterItem) billParts.push(`Sterilize (${fmt(sterItem.costRM)})`);
      if (billInfo.need && billInfo.costRM > 0) billParts.push(`${billInfo.need} (${fmt(billInfo.costRM)})`);
      billParts.push(`Food (${fmt(p.dailyCareRM)}/day)`);
      const careBillLine = billParts.join(" + ");
      return `
        <article class="card">
          ${galleryHtml}
          <div class="card-top">
            <div class="pet-title">
              <div class="pet-avatar" style="overflow:hidden;">${avatarHtml}</div>
              <div>
                <div class="pet-name">${p.name}</div>
                <div class="pet-meta">${p.species} • ${p.ageMonths}m • ${p.colorLabel || "Mixed"} • ${p.location || sh.location || "Malaysia"}</div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
              ${p.vulnerable ? `<span class="pill pill-coral">Vulnerable</span>` : `<span class="pill pill-green">Active</span>`}
              <span class="tier-pill ${tierClass}" title="${tr.label}">${tierShort}</span>
            </div>
          </div>
          <div>
            <div class="bar-label"><span>Long-Stay Risk (100+ days)</span><span>${riskPct}% (~${p.expectedDays}d)</span></div>
            <div class="meter"><span style="width:${riskPct}%"></span></div>
          </div>
          <p style="font-size:0.84rem;color:var(--muted);">${p.description}</p>
          <div style="display:flex;align-items:center;gap:8px;font-size:0.76rem;color:var(--muted);">
            <span style="width:22px;height:22px;border-radius:999px;overflow:hidden;background:var(--surface-alt);display:grid;place-items:center;border:1px solid var(--border);flex-shrink:0;">
              ${sh.logoDataUrl ? `<img src="${sh.logoDataUrl}" alt="${sh.name}" style="width:100%;height:100%;object-fit:cover;" />` : "🏥"}
            </span>
            <span style="font-weight:700;color:var(--ink);">${sh.name}</span>
          </div>
          <div class="unlock-box">
            <div class="u-title">💛 Real Care Needed • ${u.roi}× Impact</div>
            <div class="u-val">${u.title} — ${fmt(u.costRM)}</div>
            <div class="u-sub"><strong>AI Care Bill:</strong> ${careBillLine}</div>
            <div class="u-sub" style="margin-top:2px;"><strong>1 Meal:</strong> ${fmt(p.dailyCareRM / 2)} • <strong>Full Goal (~${p.expectedDays}d):</strong> ${fmt(targetRM)}</div>
            <div style="margin-top:6px;">
              <div style="display:flex;justify-content:space-between;font-size:0.72rem;font-weight:700;color:var(--brand-dark);margin-bottom:3px;">
                <span>Raised: ${fmt(raisedRM)} / ${fmt(targetRM)}</span>
                <span>${goalReached ? "🎉 Goal Reached!" : `${fmt(remainingRM)} left`}</span>
              </div>
              <div class="meter" style="height:6px;"><span style="width:${fundedPct}%;background:${goalReached ? "var(--brand)" : "var(--gold)"};"></span></div>
            </div>
            <div class="u-sub" style="margin-top:4px;">Give <strong>any partial amount</strong> • Anti-overfunding cap protects donors.</div>
            ${p.needsStoryHelp ? `<div class="u-sub" style="margin-top:4px;">No spare cash? <button type="button" data-goto-youth="${p.id}" style="background:none;border:none;color:var(--brand-dark);font-weight:800;text-decoration:underline;cursor:pointer;font-size:0.75rem;padding:0;">Help for FREE — improve ${p.name}'s bio (30s) →</button></div>` : ""}
          </div>
          <div class="card-actions">
            <button class="btn btn-brand" style="flex:1 1 110px;padding:9px 10px;font-size:0.82rem;white-space:nowrap;" data-adopt="${p.id}">🏡 Adopt Me</button>
            <button class="btn ${tr.frozen || goalReached ? "btn-done" : "btn-primary"}" style="flex:1 1 110px;padding:9px 10px;font-size:0.82rem;white-space:nowrap;" data-fund="${p.id}" ${tr.frozen || goalReached ? "disabled" : ""}>
              ${tr.frozen ? "⚠ Frozen" : (goalReached ? "✓ Goal Reached" : `💛 Fund (${fmt(Math.min(u.costRM, remainingRM))}+)`)}
            </button>
            <button class="btn-share" data-share="${p.id}" title="Share ${p.name}'s direct link — raise funds for ${u.title} or help ${p.name} get adopted!" aria-label="Share ${p.name} for fundraising or adoption" style="padding:7px 9px;flex-shrink:0;">🔗</button>
            <button class="btn-report" data-report="${p.shelterId}" data-petname="${p.name}" title="Report suspicious shelter" aria-label="Report shelter" style="padding:7px 9px;flex-shrink:0;">🚩</button>
          </div>
        </article>`;
    }).join("");

    grid.querySelectorAll("[data-gal-dir]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const pet = scoredPets.find((x) => x.id === btn.dataset.galPet);
        if (!pet) return;
        const photos = Array.isArray(pet.photos) && pet.photos.length ? pet.photos : (pet.photoDataUrl ? [pet.photoDataUrl] : []);
        if (photos.length < 2) return;
        const box = grid.querySelector(`[data-petgal="${pet.id}"]`);
        const cur = Number(box.dataset.idx || 0);
        const nxt = (cur + Number(btn.dataset.galDir) + photos.length) % photos.length;
        box.dataset.idx = String(nxt);
        const img = box.querySelector(".pet-gallery-img");
        const badge = box.querySelector(`[data-gal-badge="${pet.id}"]`);
        if (img) img.src = photos[nxt];
        if (badge) badge.textContent = `${nxt + 1} / ${photos.length}`;
      });
    });
    grid.querySelectorAll("[data-zoom-pet]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const pet = scoredPets.find((x) => x.id === el.dataset.zoomPet);
        if (!pet) return;
        const box = grid.querySelector(`[data-petgal="${pet.id}"]`);
        const startIdx = box ? Number(box.dataset.idx || 0) : 0;
        openPhotoGallery(pet, startIdx);
      });
    });
    grid.querySelectorAll("[data-share]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pet = scoredPets.find((x) => x.id === btn.dataset.share);
        if (pet) sharePetOrSite(pet);
      });
    });
    grid.querySelectorAll("[data-goto-youth]").forEach((btn) => {
      btn.addEventListener("click", () => {
        goToTab("youth");
        const sel = document.getElementById("youthPetSelect");
        if (sel && Array.from(sel.options).some((o) => o.value === btn.dataset.gotoYouth)) {
          sel.value = btn.dataset.gotoYouth;
          loadYouthPet();
        }
        document.getElementById("tab-youth").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
    grid.querySelectorAll("[data-adopt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pet = scoredPets.find((x) => x.id === btn.dataset.adopt);
        if (pet) openAdoptModal(pet);
      });
    });
    grid.querySelectorAll("[data-fund]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pet = scoredPets.find((x) => x.id === btn.dataset.fund);
        if (!pet) return;
        openCheckout(pet);
      });
    });
    grid.querySelectorAll("[data-report]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openReportModal(btn.dataset.report, btn.dataset.petname);
      });
    });
  }

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      currentFilter = chip.dataset.filter;
      try { renderPets(); } catch (e) { console.error("renderPets:", e); }
    });
  });
  try { renderPets(); } catch (e) { console.error("renderPets:", e); }

  // TAB 2: Shelter Twin Studio
  let currentTwin = null;
  function drawTwinCard(userPet, twinResult) {
    const canvas = document.getElementById("twinCanvas");
    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 540, 360);
    grad.addColorStop(0, "#0d594a");
    grad.addColorStop(1, "#1e8b72");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 540, 360);

    // Subtle accent circle
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath(); ctx.arc(470, 60, 110, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#fde6a2";
    ctx.font = "700 13px Inter, system-ui, sans-serif";
    ctx.fillText("PAWPULSE CARE • SHELTER TWIN MATCH", 28, 38);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 28px Inter, system-ui, sans-serif";
    ctx.fillText(`${userPet.name}  ×  ${twinResult.pet.name}`, 28, 78);

    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "500 15px Inter, system-ui, sans-serif";
    ctx.fillText(`${userPet.milestone}  •  ${Math.round(twinResult.matchScore * 100)}% trait match`, 28, 106);

    // Left & right cards
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    roundRect(ctx, 28, 132, 228, 150, 16);
    roundRect(ctx, 284, 132, 228, 150, 16);

    ctx.fillStyle = "#1b2a26";
    ctx.font = "700 12px Inter, system-ui, sans-serif";
    ctx.fillText("YOUR PET", 48, 162);
    ctx.fillText("SHELTER TWIN", 304, 162);

    ctx.font = "800 22px Inter, system-ui, sans-serif";
    ctx.fillText(userPet.name, 48, 196);
    ctx.fillText(twinResult.pet.name, 304, 196);

    ctx.font = "500 13px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#5a6a64";
    ctx.fillText(`${userPet.species}, ${userPet.ageMonths} mo`, 48, 222);
    ctx.fillText(`${twinResult.pet.species}, ${twinResult.pet.ageMonths} mo • ${twinResult.pet.location || "MY"}`, 304, 222);

    ctx.fillStyle = "#0f6e5c";
    ctx.font = "700 13px Inter, system-ui, sans-serif";
    ctx.fillText("Sharing joy forward 💚", 48, 258);
    const tUnlock = twinResult.pet.bestPaidUnlock || twinResult.pet.bestUnlock;
    ctx.fillStyle = "#e45d3c";
    ctx.fillText(`${tUnlock.title}`, 304, 258);

    // Footer pill
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 14px Inter, system-ui, sans-serif";
    ctx.fillText(`Twin Care: ${fmt(tUnlock.costRM)} saves ~${tUnlock.daysSaved} cage-days (${tUnlock.roi}× ROI)`, 28, 326);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
  }

  function runTwinMatch() {
    const userPet = {
      name: document.getElementById("myPetName").value.trim() || "Buddy",
      species: document.getElementById("myPetSpecies").value,
      ageMonths: Number(document.getElementById("myPetAge").value) || 24,
      colorCode: Number(document.getElementById("myPetColor").value),
      maturitySize: Number(document.getElementById("myPetSize").value),
      furLength: 2,
      milestone: document.getElementById("myPetMilestone").value,
    };
    currentTwin = FurForwardEngine.matchShelterTwin(userPet, scoredPets);
    drawTwinCard(userPet, currentTwin);
    document.getElementById("twinMatchSummary").className = "result-banner pass";
    const tpu = currentTwin.pet.bestPaidUnlock || currentTwin.pet.bestUnlock;
    document.getElementById("twinMatchSummary").innerHTML =
      `Matched <strong>${userPet.name}</strong> with <strong>${currentTwin.pet.name}</strong> (${Math.round(currentTwin.matchScore * 100)}% trait similarity) — celebrating your milestone can fund <strong>${tpu.title}</strong> for ${fmt(tpu.costRM)}.`;
  }
  document.getElementById("matchTwinBtn").addEventListener("click", runTwinMatch);
  document.getElementById("downloadCardBtn").addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = "pawpulse-care-twin-card.png";
    a.href = document.getElementById("twinCanvas").toDataURL("image/png");
    a.click();
    showToast("Downloaded Twin Milestone Story Card!");
  });
  document.getElementById("giftTwinBtn").addEventListener("click", () => {
    if (!currentTwin) return;
    openCheckout(currentTwin.pet);
  });
  runTwinMatch();

  // Lost Pet Photo Visual Matcher (100% client-side Canvas RGB/coat-signature comparison)
  let lostPetImgDataUrl = "";
  function extractImgSignature(dataUrl) {
    return new Promise((resolve) => {
      if (!dataUrl || typeof Image === "undefined") { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = 24; c.height = 24;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, 24, 24);
          const d = ctx.getImageData(0, 0, 24, 24).data;
          let r = 0, g = 0, b = 0, n = 0;
          const vec = [];
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 40) continue;
            r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
            if (i % 16 === 0) vec.push(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
          }
          if (!n) { resolve(null); return; }
          r /= n; g /= n; b /= n;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          let coat = "Mixed";
          if (lum < 0.25) coat = "Black";
          else if (lum > 0.78 && Math.max(r, g, b) - Math.min(r, g, b) < 35) coat = "White";
          else if (r > g + 15 && g > b + 10) coat = lum > 0.58 ? "Golden" : "Brown";
          else if (Math.abs(r - g) < 22 && Math.abs(g - b) < 22) coat = "Gray";
          resolve({ r, g, b, lum, coat, vec });
        } catch (_) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  async function runLostPetSearch() {
    const out = document.getElementById("lostPetResults");
    const speciesSel = document.getElementById("lostPetSpecies");
    if (!out) return;
    if (!lostPetImgDataUrl) {
      out.innerHTML = `<div class="notice" style="margin:0;">Please upload a photo of your lost pet first to scan shelter listings.</div>`;
      return;
    }
    const wantSpecies = speciesSel ? speciesSel.value : "Any";
    const userSig = await extractImgSignature(lostPetImgDataUrl);
    const metaEl = document.getElementById("lostPetScanMeta");
    if (metaEl && userSig) {
      metaEl.textContent = `Detected coat tone: ${userSig.coat} • Scanning ${scoredPets.length} listed pets…`;
    }
    const candidates = scoredPets.filter((p) => !adoptedPetIds.has(p.id) && (wantSpecies === "Any" || p.species === wantSpecies));
    const scored = [];
    for (const p of candidates) {
      let score = 52;
      const pPhoto = (Array.isArray(p.photos) && p.photos.length) ? p.photos[0] : p.photoDataUrl;
      if (userSig && pPhoto) {
        const pSig = await extractImgSignature(pPhoto);
        if (pSig) {
          const dist = Math.hypot(userSig.r - pSig.r, userSig.g - pSig.g, userSig.b - pSig.b) / 441.67;
          score = Math.round(Math.max(40, Math.min(98, (1 - dist) * 100)));
        }
      } else if (userSig) {
        const lbl = String(p.colorLabel || "").toLowerCase();
        if (lbl.includes(userSig.coat.toLowerCase())) score = 88;
        else if ((userSig.coat === "Golden" || userSig.coat === "Brown") && (lbl.includes("brown") || lbl.includes("gold") || lbl.includes("cream") || lbl.includes("cinnamon"))) score = 84;
        else if (userSig.coat === "Black" && lbl.includes("dark")) score = 82;
        else if (userSig.lum > 0.55 && (lbl.includes("white") || lbl.includes("cream") || lbl.includes("gold"))) score = 74;
        else score = 60;
      }
      scored.push({ pet: p, score });
    }
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 3);
    if (!top.length) {
      out.innerHTML = `<div class="notice" style="margin:0;">No ${wantSpecies} listings found right now. Try switching Species to "Any" or send a Rescue SOS alert!</div>`;
      return;
    }
    out.innerHTML = top.map(({ pet, score }) => {
      const sh = getShelter(pet.shelterId);
      const pPhoto = (Array.isArray(pet.photos) && pet.photos.length) ? pet.photos[0] : pet.photoDataUrl;
      const thumb = pPhoto
        ? `<img src="${pPhoto}" alt="${pet.name}" style="width:54px;height:54px;object-fit:cover;border-radius:10px;border:1px solid var(--border);flex-shrink:0;" />`
        : `<div style="width:54px;height:54px;border-radius:10px;background:var(--surface-alt);display:grid;place-items:center;font-size:1.5rem;flex-shrink:0;">${pet.emoji || (pet.species === "Cat" ? "🐈" : "🐕")}</div>`;
      return `
        <div style="display:flex;gap:10px;align-items:center;padding:10px;border-radius:12px;border:1px solid var(--border);background:var(--surface-alt);">
          ${thumb}
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong>${pet.name}</strong>
              <span class="pill pill-green">${score}% Visual Match</span>
            </div>
            <div style="font-size:0.76rem;color:var(--muted);margin-top:2px;">${pet.species} • ${pet.colorLabel || "Mixed"} • ${sh ? sh.name : "Verified Shelter"}</div>
            <div style="font-size:0.74rem;color:var(--brand-dark);font-weight:700;margin-top:2px;">📞 ${sh && sh.phone ? sh.phone : "Contact via Shelter Directory"}</div>
          </div>
          <button type="button" class="btn btn-soft" data-lost-view="${pet.id}" style="padding:7px 10px;font-size:0.76rem;flex-shrink:0;">View</button>
        </div>`;
    }).join("");
    out.querySelectorAll("[data-lost-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pet = scoredPets.find((x) => x.id === btn.dataset.lostView);
        if (pet) openCheckout(pet);
      });
    });
  }

  const lostInput = document.getElementById("lostPetPhotoInput");
  if (lostInput) {
    lostInput.addEventListener("change", () => {
      const f = lostInput.files && lostInput.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        lostPetImgDataUrl = String(reader.result || "");
        const wrap = document.getElementById("lostPetPreviewWrap");
        const imgEl = document.getElementById("lostPetPreviewImg");
        if (wrap) wrap.style.display = "flex";
        if (imgEl) imgEl.src = lostPetImgDataUrl;
        runLostPetSearch();
      };
      reader.readAsDataURL(f);
    });
  }
  const lostBtn = document.getElementById("lostPetSearchBtn");
  if (lostBtn) lostBtn.addEventListener("click", runLostPetSearch);

  // TAB 3: Skill-to-Sponsor Youth Loop
  let weakPets = scoredPets.filter((p) => p.textQuality < 0.72);
  const ySelect = document.getElementById("youthPetSelect");
  function refreshYouthList() {
    weakPets = scoredPets.filter((p) => p.textQuality < 0.72 && !adoptedPetIds.has(p.id));
    if (!weakPets.length) weakPets = scoredPets.filter((p) => !adoptedPetIds.has(p.id)).slice(0, 6);
    ySelect.innerHTML = weakPets.map((p) => `<option value="${p.id}">${p.name} (${p.species}, Quality ${Math.round(p.textQuality * 100)}%)</option>`).join("");
    loadYouthPet();
  }
  let editStartTime = Date.now();
  let recentActions = 0;

  function loadYouthPet() {
    const p = weakPets.find((x) => x.id === ySelect.value) || weakPets[0];
    document.getElementById("origDescText").textContent = p.description;
    document.getElementById("origScoreText").textContent = `Current NLP Quality: ${Math.round(p.textQuality * 100)}%`;
    document.getElementById("editedDesc").value = "";
    editStartTime = Date.now();
  }
  ySelect.addEventListener("change", loadYouthPet);
  refreshYouthList();

  setInterval(() => {
    const sec = Math.floor((Date.now() - editStartTime) / 1000);
    document.getElementById("dwellTimerText").textContent = `Editing dwell time: ${sec}s (TrustShield requires thoughtful human editing ≥ 8s)`;
  }, 1000);

  function showTrustResult(res) {
    const box = document.getElementById("trustResult");
    box.className = "result-banner " + (res.passed ? "pass" : "fail");
    if (res.passed) {
      const nlpLive = (bundle.nlpModel && FurForwardEngine.scoreWithTrainedNLP)
        ? FurForwardEngine.scoreWithTrainedNLP(document.getElementById("editedDesc").value, bundle.nlpModel)
        : null;
      const nlpNote = nlpLive && nlpLive.matchedFast.length
        ? `<br/><strong>Trained TF-IDF boost words:</strong> ${nlpLive.matchedFast.join(", ")} (pred. ~${nlpLive.predDays}d wait)`
        : "";
      box.innerHTML = `<strong>✓ Verified by TrustShield!</strong><br/>Estimated uplift: <strong>+${Math.round(res.qualityDelta * 100)}%</strong> story quality (~${res.daysSavedEst} cage-days saved).${nlpNote}<br/>Status: <strong>Queued for Shelter Admin Review</strong> (live listing is never auto-overwritten by strangers!).<br/>Corporate sponsor match eligible: <strong>${fmt(res.sponsorUnlockRM)}</strong> (zero cash spent by student!).`;
      recordDonorEvent({ type: "bio", petName: (weakPets.find((x) => x.id === ySelect.value) || { name: "Pet" }).name, amountRM: res.sponsorUnlockRM, note: `Free 30s bio rewrite (+${Math.round(res.qualityDelta * 100)}% quality, queued for admin review)` });
      addImpact(res.sponsorUnlockRM, res.daysSavedEst, `Queued for admin approval! Eligible sponsor match: ${fmt(res.sponsorUnlockRM)}`);
    } else {
      box.innerHTML = `<strong>✕ Blocked by TrustShield</strong><br/>Flags: ${res.flags.join(" • ")}.<br/>Sponsor match pool protected: <strong>${fmt(0)} released.</strong>`;
      showToast("TrustShield blocked low-trust submission.");
    }
    document.getElementById("beforeQLabel").textContent = `${Math.round(res.beforeQ * 100)}%`;
    document.getElementById("afterQLabel").textContent = `${Math.round(res.afterQ * 100)}%`;
    document.getElementById("trustScoreLabel").textContent = `${res.trustScore}/100`;
    document.getElementById("beforeQBar").style.width = `${Math.round(res.beforeQ * 100)}%`;
    document.getElementById("afterQBar").style.width = `${Math.round(res.afterQ * 100)}%`;
    document.getElementById("trustScoreBar").style.width = `${res.trustScore}%`;
    document.getElementById("trustScoreBar").style.background = res.passed ? "#0f6e5c" : "#e45d3c";
  }

  document.getElementById("verifyEditBtn").addEventListener("click", () => {
    const p = weakPets.find((x) => x.id === ySelect.value) || weakPets[0];
    const dwell = (Date.now() - editStartTime) / 1000;
    recentActions += 1;
    setTimeout(() => { recentActions = Math.max(0, recentActions - 1); }, 60000);
    const res = FurForwardEngine.evaluateTrustShield(p.description, document.getElementById("editedDesc").value, dwell, recentActions);
    showTrustResult(res);
  });

  document.getElementById("simulateBotBtn").addEventListener("click", () => {
    const p = weakPets.find((x) => x.id === ySelect.value) || weakPets[0];
    const spam = "cute cute cute cute cute cute cute cute cute cute";
    document.getElementById("editedDesc").value = spam;
    showTrustResult(FurForwardEngine.evaluateTrustShield(p.description, spam, 1.2, 14));
  });

  // TAB 4: Judge Economics Simulator
  function renderSim() {
    const shelterSize = Number(document.getElementById("simSize").value);
    const budgetRM = Number(document.getElementById("simBudget").value);
    const fairnessFloor = Number(document.getElementById("simFairness").value) / 100;
    const botRate = Number(document.getElementById("simBot").value) / 100;

    document.getElementById("lblShelterSize").textContent = `${shelterSize} pets`;
    document.getElementById("lblBudget").textContent = `${fmt(budgetRM)}`;
    document.getElementById("lblFairness").textContent = `${Math.round(fairnessFloor * 100)}%`;
    document.getElementById("lblBot").textContent = `${Math.round(botRate * 100)}%`;

    const sim = FurForwardEngine.simulateEconomics(scoredPets, { shelterSize, budgetRM, fairnessFloor, botRate });
    const rows = [
      { label: "Naive Donate Button", data: sim.naive, color: "#9aa8a2" },
      { label: "Popularity-First Feed", data: sim.popularity, color: "#c98a12" },
      { label: "Wait-Time-Only", data: sim.waitOnly, color: "#e45d3c" },
      { label: "PawPulse Care (Causal + Fairness)", data: sim.furforward, color: "#0f6e5c" },
    ];
    const maxDays = Math.max(...rows.map((r) => r.data.daysSaved), 1);

    document.getElementById("ablationBars").innerHTML = rows.map((r) => `
      <div class="bar-row">
        <div class="bar-label">
          <span>${r.label}</span>
          <span>${r.data.daysSaved.toLocaleString()} days • ${r.data.roi}× ROI • ${r.data.vulnShare}% vulnerable</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((r.data.daysSaved / maxDays) * 100)}%;background:${r.color};"></div></div>
      </div>`).join("");

    document.getElementById("botSavedText").textContent =
      `Protected ${fmt(sim.leakedWithoutShield - sim.leakedWithShield)} of ${fmt(sim.leakedWithoutShield)} targeted by bots!`;

    document.getElementById("forecastTable").innerHTML = sim.forecast.map((f) => `
      <tr>
        <td><strong>${f.days} days</strong></td>
        <td>${fmt(f.baselineBurn)}</td>
        <td>${fmt(f.ffBurn)}</td>
        <td style="color:#0f6e5c;font-weight:700;">− ${fmt(f.saved)}</td>
      </tr>`).join("");
  }

  ["simSize", "simBudget", "simFairness", "simBot"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderSim);
  });
  renderSim();

  // Instant Kaggle JSON uploader (works even on file:// with zero server!)
  const uploadInput = document.getElementById("uploadBundleInput");
  if (uploadInput) {
    uploadInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed.survival || !Array.isArray(parsed.samplePets)) {
          throw new Error("Invalid PawPulse Care bundle JSON format.");
        }
        bundle = parsed;
        bundleBytes = text.length;
        rebuildScoredPets();
        fundedSet.clear();
        updateHeader();
        try { renderPets(); } catch (e) { console.error("renderPets:", e); }
        runTwinMatch();

  // Lost Pet Photo Visual Matcher (100% client-side Canvas RGB/coat-signature comparison)
  let lostPetImgDataUrl = "";
  function extractImgSignature(dataUrl) {
    return new Promise((resolve) => {
      if (!dataUrl || typeof Image === "undefined") { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = 24; c.height = 24;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, 24, 24);
          const d = ctx.getImageData(0, 0, 24, 24).data;
          let r = 0, g = 0, b = 0, n = 0;
          const vec = [];
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 40) continue;
            r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
            if (i % 16 === 0) vec.push(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
          }
          if (!n) { resolve(null); return; }
          r /= n; g /= n; b /= n;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          let coat = "Mixed";
          if (lum < 0.25) coat = "Black";
          else if (lum > 0.78 && Math.max(r, g, b) - Math.min(r, g, b) < 35) coat = "White";
          else if (r > g + 15 && g > b + 10) coat = lum > 0.58 ? "Golden" : "Brown";
          else if (Math.abs(r - g) < 22 && Math.abs(g - b) < 22) coat = "Gray";
          resolve({ r, g, b, lum, coat, vec });
        } catch (_) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  async function runLostPetSearch() {
    const out = document.getElementById("lostPetResults");
    const speciesSel = document.getElementById("lostPetSpecies");
    if (!out) return;
    if (!lostPetImgDataUrl) {
      out.innerHTML = `<div class="notice" style="margin:0;">Please upload a photo of your lost pet first to scan shelter listings.</div>`;
      return;
    }
    const wantSpecies = speciesSel ? speciesSel.value : "Any";
    const userSig = await extractImgSignature(lostPetImgDataUrl);
    const metaEl = document.getElementById("lostPetScanMeta");
    if (metaEl && userSig) {
      metaEl.textContent = `Detected coat tone: ${userSig.coat} • Scanning ${scoredPets.length} listed pets…`;
    }
    const candidates = scoredPets.filter((p) => !adoptedPetIds.has(p.id) && (wantSpecies === "Any" || p.species === wantSpecies));
    const scored = [];
    for (const p of candidates) {
      let score = 52;
      const pPhoto = (Array.isArray(p.photos) && p.photos.length) ? p.photos[0] : p.photoDataUrl;
      if (userSig && pPhoto) {
        const pSig = await extractImgSignature(pPhoto);
        if (pSig) {
          const dist = Math.hypot(userSig.r - pSig.r, userSig.g - pSig.g, userSig.b - pSig.b) / 441.67;
          score = Math.round(Math.max(40, Math.min(98, (1 - dist) * 100)));
        }
      } else if (userSig) {
        const lbl = String(p.colorLabel || "").toLowerCase();
        if (lbl.includes(userSig.coat.toLowerCase())) score = 88;
        else if ((userSig.coat === "Golden" || userSig.coat === "Brown") && (lbl.includes("brown") || lbl.includes("gold") || lbl.includes("cream") || lbl.includes("cinnamon"))) score = 84;
        else if (userSig.coat === "Black" && lbl.includes("dark")) score = 82;
        else if (userSig.lum > 0.55 && (lbl.includes("white") || lbl.includes("cream") || lbl.includes("gold"))) score = 74;
        else score = 60;
      }
      scored.push({ pet: p, score });
    }
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 3);
    if (!top.length) {
      out.innerHTML = `<div class="notice" style="margin:0;">No ${wantSpecies} listings found right now. Try switching Species to "Any" or send a Rescue SOS alert!</div>`;
      return;
    }
    out.innerHTML = top.map(({ pet, score }) => {
      const sh = getShelter(pet.shelterId);
      const pPhoto = (Array.isArray(pet.photos) && pet.photos.length) ? pet.photos[0] : pet.photoDataUrl;
      const thumb = pPhoto
        ? `<img src="${pPhoto}" alt="${pet.name}" style="width:54px;height:54px;object-fit:cover;border-radius:10px;border:1px solid var(--border);flex-shrink:0;" />`
        : `<div style="width:54px;height:54px;border-radius:10px;background:var(--surface-alt);display:grid;place-items:center;font-size:1.5rem;flex-shrink:0;">${pet.emoji || (pet.species === "Cat" ? "🐈" : "🐕")}</div>`;
      return `
        <div style="display:flex;gap:10px;align-items:center;padding:10px;border-radius:12px;border:1px solid var(--border);background:var(--surface-alt);">
          ${thumb}
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong>${pet.name}</strong>
              <span class="pill pill-green">${score}% Visual Match</span>
            </div>
            <div style="font-size:0.76rem;color:var(--muted);margin-top:2px;">${pet.species} • ${pet.colorLabel || "Mixed"} • ${sh ? sh.name : "Verified Shelter"}</div>
            <div style="font-size:0.74rem;color:var(--brand-dark);font-weight:700;margin-top:2px;">📞 ${sh && sh.phone ? sh.phone : "Contact via Shelter Directory"}</div>
          </div>
          <button type="button" class="btn btn-soft" data-lost-view="${pet.id}" style="padding:7px 10px;font-size:0.76rem;flex-shrink:0;">View</button>
        </div>`;
    }).join("");
    out.querySelectorAll("[data-lost-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pet = scoredPets.find((x) => x.id === btn.dataset.lostView);
        if (pet) openCheckout(pet);
      });
    });
  }

  const lostInput = document.getElementById("lostPetPhotoInput");
  if (lostInput) {
    lostInput.addEventListener("change", () => {
      const f = lostInput.files && lostInput.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        lostPetImgDataUrl = String(reader.result || "");
        const wrap = document.getElementById("lostPetPreviewWrap");
        const imgEl = document.getElementById("lostPetPreviewImg");
        if (wrap) wrap.style.display = "flex";
        if (imgEl) imgEl.src = lostPetImgDataUrl;
        runLostPetSearch();
      };
      reader.readAsDataURL(f);
    });
  }
  const lostBtn = document.getElementById("lostPetSearchBtn");
  if (lostBtn) lostBtn.addEventListener("click", runLostPetSearch);
        refreshYouthList();
        renderSim();
        try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
        showToast("Loaded live Kaggle trained model bundle!");
      } catch (err) {
        showToast("Upload failed: " + err.message);
      }
    });
  }

  // ---- DUAL-GATEWAY ESCROW CHECKOUT MODAL ----
  let ckPet = null, ckAmount = 50, ckGateway = "stripe";
  function updateCheckoutBreakdown() {
    if (!ckPet) return;
    const sh = getShelter(ckPet.shelterId);
    const tr = FurForwardEngine.computeTrustTier(sh);
    const instant = tr.frozen ? 0 : Math.min(tr.maxPayoutRM, Math.round(ckAmount * (tr.instantCapPct / 100)));
    const held = Math.max(0, ckAmount - instant);
    const box = document.getElementById("ckEscrowBreakdown");
    const bankAllowed = tr.level >= 2 && !tr.frozen;
    const bankBtn = document.querySelector("[data-gw='bank']");
    bankBtn.disabled = !bankAllowed;
    bankBtn.style.opacity = bankAllowed ? "1" : "0.5";
    if (ckGateway === "bank" && !bankAllowed) ckGateway = "stripe";
    document.querySelectorAll(".gw-card").forEach((c) => c.classList.toggle("active", c.dataset.gw === ckGateway));
    box.className = "result-banner " + (tr.frozen ? "fail" : "pass");
    box.innerHTML = tr.frozen
      ? `<strong>Payouts frozen</strong> due to community scam reports.`
      : `<strong>${sh.name} (${tr.label})</strong><br/>Gateway: <strong>${ckGateway.toUpperCase()}</strong> (Sandbox Demo) • Instant release: <strong>${fmt(instant)} (${tr.instantCapPct}%)</strong> • Held in escrow until vet/photo proof: <strong>${fmt(held)}</strong>`;
  }

  function openCheckout(pet) {
    ckPet = pet;
    const rcBtn = document.getElementById("ckReceiptBtn");
    if (rcBtn) rcBtn.style.display = "none";
    const sh = getShelter(pet.shelterId);
    const remainingRM = getPetRemainingRM(pet);
    const targetRM = getPetTargetRM(pet);
    const raisedRM = getPetRaisedRM(pet.id);
    if (remainingRM <= 0.01) {
      showToast(`${pet.name}'s full care goal (${fmt(targetRM)}) is already 100% funded! Anti-overfunding lock active.`);
      return;
    }
    const mealRM = +(pet.dailyCareRM / 2).toFixed(2);
    const fx = FurForwardPayments.FX_FROM_MYR[currentCurrency] || FurForwardPayments.FX_FROM_MYR.MYR;
    document.getElementById("ckTitle").textContent = `💛 Fund ${pet.name}'s Care (Not Adopting)`;
    document.getElementById("ckSubtitle").textContent = `Raised ${fmt(raisedRM)} of ${fmt(targetRM)} (${fmt(remainingRM)} remaining). Give any partial amount up to ${fmt(remainingRM)} — anti-overfunding cap prevents excess collection.`;
    const pu = pet.bestPaidUnlock || pet.bestUnlock;
    const rawOpts = [
      { label: `1 Meal (${fmt(mealRM)})`, val: mealRM },
      { label: `1 Day Food (${fmt(pet.dailyCareRM)})`, val: pet.dailyCareRM },
      { label: `7 Days Food (${fmt(pet.dailyCareRM * 7)})`, val: +(pet.dailyCareRM * 7).toFixed(2) },
    ];
    if (pu && pu.key !== "meal" && pu.key !== "care" && pu.costRM > 0) {
      rawOpts.push({ label: `${pu.title} (${fmt(pu.costRM)})`, val: pu.costRM });
    }
    const opts = rawOpts.filter((o) => o.val <= remainingRM + 0.01);
    opts.push({ label: `Remaining Goal (${fmt(remainingRM)})`, val: remainingRM });
    ckAmount = Math.min(mealRM, remainingRM);
    const customInput = document.getElementById("ckCustomAmount");
    const customLabel = document.getElementById("ckCustomLabel");
    if (customLabel) customLabel.textContent = `Custom (${currentCurrency}):`;
    if (customInput) customInput.value = (ckAmount * fx.rate).toFixed(2);

    const chips = document.getElementById("ckAmountChips");
    chips.innerHTML = opts.map((o) => `<button type="button" class="chip ${o.val === ckAmount ? "active" : ""}" data-amt="${o.val}">${o.label}</button>`).join("");
    chips.querySelectorAll("[data-amt]").forEach((b) => {
      b.addEventListener("click", () => {
        ckAmount = Number(b.dataset.amt);
        chips.querySelectorAll("[data-amt]").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        if (customInput) customInput.value = (ckAmount * fx.rate).toFixed(2);
        updateCheckoutBreakdown();
      });
    });
    updateCheckoutBreakdown();
    document.getElementById("checkoutModal").classList.add("open");
  }

  const ckCustomEl = document.getElementById("ckCustomAmount");
  if (ckCustomEl) {
    ckCustomEl.addEventListener("input", () => {
      const fx = FurForwardPayments.FX_FROM_MYR[currentCurrency] || FurForwardPayments.FX_FROM_MYR.MYR;
      const entered = parseFloat(ckCustomEl.value);
      if (isNaN(entered) || entered <= 0) return;
      ckAmount = entered / (fx.rate || 1);
      document.querySelectorAll("#ckAmountChips [data-amt]").forEach((x) => x.classList.remove("active"));
      updateCheckoutBreakdown();
    });
  }

  document.querySelectorAll(".gw-card").forEach((card) => {
    card.addEventListener("click", () => {
      if (card.disabled) return;
      ckGateway = card.dataset.gw;
      updateCheckoutBreakdown();
    });
  });
  let ckFrequency = "One-Time";
  let lastReceiptData = null;
  document.querySelectorAll("[data-freq]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-freq]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      ckFrequency = btn.dataset.freq || "One-Time";
    });
  });

  function downloadOfficialReceipt(r) {
    if (!r) return;
    const c = document.createElement("canvas");
    c.width = 920; c.height = 540;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, 920, 540);
    ctx.strokeStyle = "#0f6e5c";
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 880, 500);
    ctx.fillStyle = "#0f6e5c";
    ctx.fillRect(20, 20, 880, 92);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px Inter, system-ui, sans-serif";
    ctx.fillText("PawPulse Care  •  Official Escrow Donation Receipt", 48, 76);
    ctx.fillStyle = "#1b2a26";
    ctx.font = "700 22px Inter, system-ui, sans-serif";
    ctx.fillText(`Receipt ID: ${r.id}`, 48, 160);
    ctx.fillText(`Date: ${r.dateStr}`, 520, 160);
    ctx.fillStyle = "#5a6a64";
    ctx.font = "600 20px Inter, system-ui, sans-serif";
    ctx.fillText(`Donor: ${r.donorName}`, 48, 212);
    ctx.fillText(`Pet Supported: ${r.petName}`, 48, 250);
    ctx.fillText(`Verified Shelter: ${r.shelterName}`, 48, 288);
    ctx.fillText(`Gateway & Plan: ${r.gateway} (${r.frequency})`, 48, 326);
    ctx.fillStyle = "#dff1ec";
    ctx.fillRect(48, 362, 824, 90);
    ctx.fillStyle = "#0a4d40";
    ctx.font = "800 30px Inter, system-ui, sans-serif";
    ctx.fillText(`Amount Unlocked: ${r.amountStr}  •  ~${r.days} Safe Care Days`, 72, 418);
    ctx.fillStyle = "#5a6a64";
    ctx.font = "600 17px Inter, system-ui, sans-serif";
    ctx.fillText("100% Escrow-Protected Ledger  •  Verified NGO Partner Transparency", 48, 492);
    const a = document.createElement("a");
    a.download = `pawpulse-receipt-${r.id}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
    showToast("Downloaded Official Donation Receipt PNG!");
  }

  const ckReceiptBtn = document.getElementById("ckReceiptBtn");
  if (ckReceiptBtn) ckReceiptBtn.addEventListener("click", () => downloadOfficialReceipt(lastReceiptData));

  document.getElementById("ckClose").addEventListener("click", () => document.getElementById("checkoutModal").classList.remove("open"));
  document.getElementById("ckConfirmBtn").addEventListener("click", () => {
    if (!ckPet) return;
    const sh = getShelter(ckPet.shelterId);
    const tr = FurForwardEngine.computeTrustTier(sh);
    if (tr.frozen) { showToast("Blocked: shelter payouts are frozen."); return; }
    const remainingRM = getPetRemainingRM(ckPet);
    if (remainingRM <= 0.01) {
      showToast(`${ckPet.name}'s care goal is already 100% funded!`);
      document.getElementById("checkoutModal").classList.remove("open");
      return;
    }
    if (ckAmount > remainingRM + 0.02) {
      const fx = FurForwardPayments.FX_FROM_MYR[currentCurrency] || FurForwardPayments.FX_FROM_MYR.MYR;
      ckAmount = remainingRM;
      const customInput = document.getElementById("ckCustomAmount");
      if (customInput) customInput.value = (ckAmount * fx.rate).toFixed(2);
      updateCheckoutBreakdown();
      showToast(`Anti-overfunding cap: max remaining needed for ${ckPet.name} is ${fmt(remainingRM)}. Adjusted automatically — click Confirm to proceed.`);
      return;
    }
    sh.raisedRM = (sh.raisedRM || 0) + ckAmount;
    saveShelters();
    addPetRaisedRM(ckPet.id, ckAmount);
    if (getPetRemainingRM(ckPet) <= 0.01) fundedSet.add(ckPet.id);
    const freqLabel = ckFrequency === "Monthly" ? "Monthly Care Sponsor" : "One-Time Gift";
    recordDonorEvent({ type: "donation", petName: ckPet.name, amountRM: ckAmount, note: `${freqLabel} via ${ckGateway.toUpperCase()} (${sh.name})` });
    const eqDays = Math.min(ckPet.expectedDays, +(ckAmount / ckPet.dailyCareRM).toFixed(1));
    addImpact(ckAmount, eqDays, `${freqLabel} recorded: ${fmt(ckAmount)} for ${ckPet.name}!`);
    const donorObj = (typeof currentDonor !== "undefined" && currentDonor) ? currentDonor : null;
    lastReceiptData = {
      id: "PPC-" + Date.now().toString().slice(-6),
      dateStr: new Date().toLocaleDateString(),
      donorName: donorObj ? donorObj.name : "Kind Guest Donor",
      petName: `${ckPet.name} (${ckPet.species})`,
      shelterName: sh.name,
      gateway: ckGateway.toUpperCase(),
      frequency: freqLabel,
      amountStr: fmt(ckAmount),
      days: eqDays,
    };
    const bd = document.getElementById("ckEscrowBreakdown");
    if (bd) {
      bd.className = "result-banner pass";
      bd.innerHTML = `✅ <strong>Thank you! ${freqLabel} confirmed (${fmt(ckAmount)}).</strong> Download your official receipt below or close anytime.`;
    }
    if (ckReceiptBtn) ckReceiptBtn.style.display = "block";
    const ptsEarned = Math.max(25, Math.min(250, Math.round(ckAmount * 5) + 25));
    if (typeof awardPawPoints === "function") awardPawPoints(ptsEarned, `Funded ${ckPet.name}`);
    if (typeof showGreetingModal === "function") {
      showGreetingModal({
        emoji: "💛🐾",
        title: `Thank You, ${lastReceiptData.donorName}!`,
        body: `Your ${freqLabel.toLowerCase()} of <strong>${fmt(ckAmount)}</strong> just unlocked ~<strong>${eqDays} safe care days</strong> for <strong>${escHtml(ckPet.name)}</strong> at <strong>${escHtml(sh.name)}</strong>. Every act of kindness brings a shelter soul closer to home.`,
        points: ptsEarned,
        showReceipt: true,
      });
    }
    try { renderPets(); } catch (e) { console.error("renderPets:", e); }
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
  });

  // ---- ADOPTION REQUEST MODAL (FREE INQUIRY -> ADMIN INBOX) ----
  let adPet = null;
  function openAdoptModal(pet) {
    adPet = pet;
    const sh = getShelter(pet.shelterId);
    document.getElementById("adTitle").textContent = `🏡 Apply to Adopt ${pet.name}`;
    document.getElementById("adSubtitle").innerHTML = `Direct free inquiry to <strong>${sh.name}</strong> — no payment is charged here!`;
    document.getElementById("adName").value = "";
    document.getElementById("adContact").value = "";
    document.getElementById("adNote").value = "";
    document.getElementById("adoptModal").classList.add("open");
  }
  function closeAdopt() { document.getElementById("adoptModal").classList.remove("open"); }
  document.getElementById("adClose").addEventListener("click", closeAdopt);
  document.getElementById("adCancelBtn").addEventListener("click", closeAdopt);
  document.getElementById("adSubmitBtn").addEventListener("click", () => {
    if (!adPet) return;
    const name = document.getElementById("adName").value.trim();
    const contact = document.getElementById("adContact").value.trim();
    if (!name || !contact) { showToast("Please enter your name and email/WhatsApp."); return; }
    adoptions.unshift({
      id: "AD-" + Date.now().toString().slice(-6),
      petId: adPet.id,
      petName: adPet.name,
      shelterId: adPet.shelterId,
      applicant: name,
      contact,
      home: document.getElementById("adHome").value,
      note: document.getElementById("adNote").value.trim(),
      status: "Pending Review",
      createdAt: new Date().toLocaleDateString(),
    });
    saveAdoptions();
    recordDonorEvent({ type: "adoption", petName: adPet.name, amountRM: 0, note: `Free adoption inquiry sent to ${getShelter(adPet.shelterId).name}` });
    closeAdopt();
    launchHeartBurst();
    celebrateMascot(`Yay! Adoption request sent for ${adPet.name}! Hope they go home soon! 🏡💛`);
    showToast(`Adoption inquiry submitted for ${adPet.name} (free — viewable in Admin Portal).`);
    if (typeof awardPawPoints === "function") awardPawPoints(100, `Applied to adopt ${adPet.name}`);
    if (typeof showGreetingModal === "function") {
      showGreetingModal({
        emoji: "🏡💛",
        title: `Thank You for Opening Your Heart, ${escHtml(name)}!`,
        body: `Your free adoption application for <strong>${escHtml(adPet.name)}</strong> has been sent to <strong>${escHtml(getShelter(adPet.shelterId).name)}</strong>. Thank you for choosing rescue — you are giving a waiting companion a loving forever family!`,
        points: 100,
        showReceipt: false,
      });
    }
    renderAdoptionInbox();
  });

  function renderAdoptionInbox() {
    const box = document.getElementById("adoptionInbox");
    if (!box) return;
    if (!adoptions.length) {
      box.innerHTML = `<span style="color:var(--muted);">No adoption requests yet. Visitors can tap <strong>🏡 Adopt Me</strong> on any pet card!</span>`;
      return;
    }
    box.innerHTML = adoptions.map((a) => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:10px;margin-bottom:6px;flex-wrap:wrap;">
        <div>
          <strong>${a.petName}</strong> ← ${a.applicant} (${a.contact})<br/>
          <span style="color:var(--muted);font-size:0.76rem;">${a.home} • ${a.createdAt}${a.note ? " • “" + a.note + "”" : ""}</span>
        </div>
        <button type="button" class="chip ${a.status === "Approved" ? "active" : ""}" data-adapprove="${a.id}">
          ${a.status === "Approved" ? "✓ Approved" : "Approve"}
        </button>
      </div>`).join("");
    box.querySelectorAll("[data-adapprove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rec = adoptions.find((x) => x.id === btn.dataset.adapprove);
        if (!rec) return;
        rec.status = rec.status === "Approved" ? "Pending Review" : "Approved";
        if (rec.status === "Approved") {
          adoptedPetIds.add(rec.petId);
          launchHeartBurst();
          celebrateMascot(`🏡 Happy tail! ${rec.petName} is adopted and automatically removed from fundraising!`);
          showToast(`Approved! ${rec.petName} moved to Happily Adopted & removed from live Hub.`);
        } else {
          adoptedPetIds.delete(rec.petId);
          showToast(`${rec.petName} returned to the live Rescue Unlock Hub.`);
        }
        saveAdoptedIds();
        saveAdoptions();
        try { renderPets(); } catch (e) { console.error("renderPets:", e); }
        refreshYouthList();
        refreshDonorHeroStats();
        renderAdoptionInbox();
      });
    });
  }

  // ---- REPORT SUSPICIOUS SHELTER MODAL ----
  let rpShelterId = null;
  function openReportModal(shelterId, petName) {
    rpShelterId = shelterId;
    const sh = getShelter(shelterId);
    document.getElementById("rpTitle").textContent = `🚩 Report ${sh.name}`;
    document.getElementById("rpNote").value = "";
    document.getElementById("reportModal").classList.add("open");
    void petName;
  }
  function closeReport() { document.getElementById("reportModal").classList.remove("open"); }
  document.getElementById("rpClose").addEventListener("click", closeReport);
  document.getElementById("rpCancelBtn").addEventListener("click", closeReport);
  document.getElementById("rpSubmitBtn").addEventListener("click", () => {
    if (!rpShelterId) return;
    const note = (document.getElementById("rpNote").value || "").trim();
    if (note.length < 12) {
      showToast("Please describe the issue (at least 12 characters) so accidental clicks don't harm shelters.");
      return;
    }
    let reported = [];
    try { reported = JSON.parse(localStorage.getItem("pawpulse_reported_shelters_v1") || "[]") || []; } catch (_) {}
    if (reported.includes(rpShelterId)) {
      closeReport();
      showToast("You already submitted a report for this shelter — duplicate reports are blocked to prevent spam.");
      return;
    }
    reported.push(rpShelterId);
    try { localStorage.setItem("pawpulse_reported_shelters_v1", JSON.stringify(reported)); } catch (_) {}

    const sh = getShelter(rpShelterId);
    sh.reports = (sh.reports || 0) + 1;
    saveShelters();
    closeReport();
    const tr = FurForwardEngine.computeTrustTier(sh);
    showToast(tr.frozen
      ? `Audit Freeze triggered for ${sh.name}! All escrow payouts locked pending independent review.`
      : (tr.underReview
        ? `Under Independent Review: ${sh.name}'s escrow is safely held while platform moderators verify.`
        : `Verified report logged for ${sh.name}. Unverified shelters lock at 5+ unique reports.`));
    try { renderPets(); } catch (e) { console.error("renderPets:", e); }
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
  });

  // ---- TAB 5: SHELTER ADMIN PORTAL (AUTH + PROFILE + PAYMENTS + PET MANAGER) ----
  const shSelect = document.getElementById("trustShelterSelect");
  const authGate = document.getElementById("adminAuthGate");
  const adminDash = document.getElementById("adminDashboard");
  const authMsg = document.getElementById("authMsg");

  function showAuthMsg(text, ok) {
    authMsg.style.display = "block";
    authMsg.className = "result-banner " + (ok ? "pass" : "fail");
    authMsg.innerHTML = text;
  }

  function switchAuthMode(mode) {
    document.querySelectorAll("[data-authmode]").forEach((b) => b.classList.toggle("active", b.dataset.authmode === mode));
    document.getElementById("authLoginView").style.display = mode === "login" ? "block" : "none";
    document.getElementById("authRegisterView").style.display = mode === "register" ? "block" : "none";
    document.getElementById("authForgotView").style.display = mode === "forgot" ? "block" : "none";
    authMsg.style.display = "none";
  }
  document.querySelectorAll("[data-authmode]").forEach((b) => {
    b.addEventListener("click", () => switchAuthMode(b.dataset.authmode));
  });

  function readImageAsDataUrl(fileInput, cb) {
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) { cb(null); return; }
    const reader = new FileReader();
    reader.onload = () => cb(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => cb(null);
    reader.readAsDataURL(file);
  }

  function renderAdminHeader(sess, sh) {
    document.getElementById("adminActiveShelterName").textContent = sh.name;
    document.getElementById("adminActiveMeta").textContent = `Logged in as ${sess.email}${sh.location ? " • " + sh.location : ""}`;
    document.getElementById("adminFocusBadge").textContent = sh.animalFocus || "All Animals";
    const logo = document.getElementById("adminLogoPreview");
    logo.innerHTML = sh.logoDataUrl
      ? `<img src="${sh.logoDataUrl}" alt="${sh.name}" style="width:100%;height:100%;object-fit:cover;border-radius:14px;" />`
      : "🏥";
  }

  function renderCustomPetsList(activeShelterId) {
    const box = document.getElementById("customPetsList");
    const mine = customPets.filter((p) => p.shelterId === activeShelterId);
    if (!mine.length) {
      box.innerHTML = `<span style="color:var(--muted);">No custom pets published under this shelter yet.</span>`;
      return;
    }
    box.innerHTML = `<strong>Published by this shelter (${mine.length}):</strong>` + mine.map((p) => {
      const pPhotos = Array.isArray(p.photos) && p.photos.length ? p.photos : (p.photoDataUrl ? [p.photoDataUrl] : []);
      return `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;margin-top:5px;border:1px solid var(--border);border-radius:8px;gap:8px;">
        <span style="display:flex;align-items:center;gap:6px;">
          ${pPhotos.length ? `<img src="${pPhotos[0]}" alt="${p.name}" data-admin-zoom="${p.id}" style="width:28px;height:28px;border-radius:6px;object-fit:cover;cursor:zoom-in;border:1px solid var(--border);" title="Click to view ${pPhotos.length} photo(s)" />` : (p.species === "Dog" ? "🐕" : "🐈")}
          <span>
          <strong>${p.name}</strong> (${p.ageMonths}m${pPhotos.length ? ` • ${pPhotos.length} photo${pPhotos.length > 1 ? "s" : ""}` : ""})
          <small style="display:block;color:var(--muted);font-size:0.72rem;">Goal: ${fmt(getPetTargetRM(p))} • Raised: ${fmt(getPetRaisedRM(p.id))}</small>
        </span>
        </span>
        <span style="display:flex;gap:6px;align-items:center;">
          <button type="button" class="btn-soft" style="padding:4px 8px;font-size:0.74rem;border-radius:6px;border:1px solid var(--border);cursor:pointer;" data-editbill="${p.id}">+ Bill / Target</button>
          <button type="button" class="btn-report" data-delpet="${p.id}">Delete</button>
        </span>
      </div>`;
    }).join("");
    box.querySelectorAll("[data-editbill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pet = scoredPets.find((x) => x.id === btn.dataset.editbill);
        if (!pet) return;
        const fx = FurForwardPayments.FX_FROM_MYR[currentCurrency] || FurForwardPayments.FX_FROM_MYR.MYR;
        const cur = getPetBill(pet);
        const need = window.prompt(`Verified extra need for ${pet.name} (e.g. Surgery, Boarding, Vaccines):`, cur.need || "Extra Vet & Shelter Care");
        if (need === null) return;
        const curDisp = +(cur.costRM * fx.rate).toFixed(2);
        const amtStr = window.prompt(`Extra cost in ${currentCurrency} (adds to ${pet.name}'s funding goal):`, String(curDisp));
        if (amtStr === null) return;
        const amtDisp = parseFloat(amtStr);
        if (isNaN(amtDisp) || amtDisp < 0) { showToast("Enter a valid non-negative amount."); return; }
        savePetBillOverride(pet.id, need, amtDisp / (fx.rate || 1));
        renderShelterPets(shelterId);
        try { renderPets(); } catch (e) { console.error("renderPets:", e); }
        showToast(`Updated ${pet.name}'s verified care bill & funding goal!`);
      });
    });
    box.querySelectorAll("[data-admin-zoom]").forEach((img) => {
      img.addEventListener("click", () => {
        const pet = scoredPets.find((x) => x.id === img.dataset.adminZoom);
        if (pet) openPhotoGallery(pet, 0);
      });
    });
    box.querySelectorAll("[data-delpet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        customPets = customPets.filter((x) => x.id !== btn.dataset.delpet);
        saveCustomPets();
        rebuildScoredPets();
        try { renderPets(); } catch (e) { console.error("renderPets:", e); }
        refreshYouthList();
        renderSim();
        renderCustomPetsList(activeShelterId);
        showToast("Removed pet from live hub.");
      });
    });
  }

  function loadShelterForm() {
    const sh = getShelter(shSelect.value);
    document.getElementById("shelterNameInput").value = sh.name || "";
    document.getElementById("shelterFocusInput").value = sh.animalFocus || "All Animals";
    document.getElementById("shelterLocationInput").value = sh.location || "";
    document.getElementById("shelterPhoneInput").value = sh.phone || "";
    document.getElementById("shelterBioInput").value = sh.bio || "";
    document.getElementById("trustRegInput").value = sh.trustRegNo || "";
    document.getElementById("stripeIdInput").value = sh.stripeId || "";
    document.getElementById("stripePkInput").value = sh.stripePk || "";
    document.getElementById("paypalEmailInput").value = sh.paypalEmail || "";
    document.getElementById("paypalIdInput").value = sh.paypalId || "";
    document.getElementById("docsVerifiedChk").checked = !!sh.docsVerified;
    document.getElementById("receiptsInput").value = sh.receipts || 0;
    document.getElementById("gwValidationMsg").textContent = "";
    const sess = FurForwardAuth.getSession();
    if (sess) renderAdminHeader(sess, sh);
    renderCustomPetsList(sh.id);
    const linkBox = document.getElementById("paypalLinkPreview");
    const ppUrl = FurForwardPayments.buildPayPalDonateUrl({ businessEmail: sh.paypalEmail, amountRM: 20, currency: currentCurrency, itemName: `Support ${sh.name}`, sandbox: true });
    const ppCurNote = (currentCurrency === "INR" || currentCurrency === "CNY") ? " (PayPal cross-border checkout charges USD equivalent)" : "";
    linkBox.innerHTML = ppUrl
      ? `<a href="${ppUrl}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:700;">Preview Direct PayPal Sandbox Donate Link (${fmt(20)})${ppCurNote} →</a>`
      : `<span style="color:var(--muted);">Enter a valid PayPal Business Email to auto-generate a direct Donate link.</span>`;
    const tr = FurForwardEngine.computeTrustTier(sh);
    const pill = document.getElementById("trustTierBadge");
    pill.textContent = tr.frozen ? "AUTO-FROZEN" : tr.label;
    pill.className = "tier-pill " + (tr.frozen ? "tier-0" : `tier-${tr.level}`);
    const box = document.getElementById("escrowSummaryBox");
    box.className = "result-banner " + (tr.frozen ? "fail" : "pass");
    box.innerHTML = tr.frozen
      ? `<strong>⚠ Escrow Locked (${tr.reports} scam reports)</strong><br/>Total raised: ${fmt(sh.raisedRM || 0)} • Instant payout: <strong>${fmt(0)}</strong> • Frozen in escrow: <strong>${fmt(sh.raisedRM || 0)}</strong>`
      : `Total raised: <strong>${fmt(sh.raisedRM || 0)}</strong> • Eligible instant release (${tr.instantCapPct}%, cap ${fmt(tr.maxPayoutRM)}): <strong>${fmt(tr.releasedRM)}</strong> • Held in escrow: <strong>${fmt(tr.escrowHeldRM)}</strong>`;
    document.getElementById("capL1").textContent = fmt(150);
    document.getElementById("capL2").textContent = fmt(1500);
    document.getElementById("capL3").textContent = fmt(5000);
    document.querySelectorAll("#tierTrack .tier-step").forEach((el) => {
      el.classList.remove("active", "frozen");
      if (tr.frozen && el.dataset.t === "0") el.classList.add("frozen");
      else if (!tr.frozen && Number(el.dataset.t) === tr.level) el.classList.add("active");
    });
  }

  function renderPublicShelters() {
    const grid = document.getElementById("publicSheltersGrid");
    if (!grid) return;
    const locInput = document.getElementById("shelterLocationFilter");
    const q = locInput ? locInput.value.trim().toLowerCase() : "";
    const allIds = Object.keys(shelters);
    const fosterSel = document.getElementById("fosterShelterSelect");
    if (fosterSel) {
      fosterSel.innerHTML = allIds.map((id) => `<option value="${id}">${shelters[id].name} (${shelters[id].location || "Malaysia"})</option>`).join("");
    }
    const ids = q
      ? allIds.filter((id) => {
          const s = shelters[id];
          return `${s.name} ${s.location || ""} ${s.animalFocus || ""}`.toLowerCase().includes(q);
        })
      : allIds;
    if (!ids.length) {
      grid.innerHTML = `<div class="notice" style="grid-column:1/-1;">No shelters matched "<strong>${q}</strong>". Clear the filter to view all registered shelters.</div>`;
      return;
    }
    grid.innerHTML = ids.map((id) => {
      const sh = shelters[id];
      const tr = FurForwardEngine.computeTrustTier(sh);
      const gw = [(sh.stripeId || sh.stripePk) ? "Stripe" : "", (sh.paypalEmail || sh.paypalId) ? "PayPal" : ""].filter(Boolean).join(" + ") || "Not connected yet";
      const petCount = scoredPets.filter((p) => p.shelterId === id && !adoptedPetIds.has(p.id)).length;
      const logoHtml = sh.logoDataUrl
        ? `<img src="${sh.logoDataUrl}" alt="${sh.name}" style="width:100%;height:100%;object-fit:cover;border-radius:14px;" />`
        : "🏥";
      return `
        <article class="card">
          <div class="card-top">
            <div class="pet-title">
              <div class="pet-avatar" style="overflow:hidden;">${logoHtml}</div>
              <div>
                <div class="pet-name">${sh.name}</div>
                <div class="pet-meta">${sh.animalFocus || "All Animals"} • ${sh.location || "Malaysia"}</div>
              </div>
            </div>
            <span class="tier-pill ${tr.frozen ? "tier-0" : `tier-${tr.level}`}" title="${tr.label}">${tr.frozen ? "FROZEN" : (tr.level === 3 ? "3/3 Highest ★" : tr.level === 2 ? "2/3 Verified ✓" : tr.level === 1 ? "1/3 Basic" : "0/3 Unverified")}</span>
          </div>
          <p style="font-size:0.82rem;color:var(--muted);">${sh.bio || "Registered rescue organization."}</p>
          <div class="unlock-box" style="font-size:0.8rem;">
            <div><strong>Gateways:</strong> ${gw} • <strong>Active Pets:</strong> ${petCount}</div>
            <div><strong>Escrow Held:</strong> ${fmt(tr.escrowHeldRM)} • <strong>Reports:</strong> ${sh.reports || 0}/3</div>
            ${sh.phone ? `<div style="margin-top:2px;"><strong>Hotline:</strong> <a href="tel:${sh.phone.replace(/[^+\d]/g, "")}" style="color:var(--brand-dark);font-weight:700;text-decoration:none;">📞 ${sh.phone}</a></div>` : ""}
            ${sh.trustRegNo ? `<div style="margin-top:2px;font-size:0.74rem;"><strong>Reg ID:</strong> ${sh.trustRegNo}</div>` : ""}
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-outline" style="flex:1;font-size:0.8rem;" data-pub-report="${id}">🚩 Report Suspicious Activity</button>
          </div>
        </article>`;
    }).join("");
    grid.querySelectorAll("[data-pub-report]").forEach((btn) => {
      btn.addEventListener("click", () => openReportModal(btn.dataset.pubReport, ""));
    });
  }

  const shLocInput = document.getElementById("shelterLocationFilter");
  if (shLocInput) shLocInput.addEventListener("input", renderPublicShelters);
  const shClearBtn = document.getElementById("shelterClearLocBtn");
  if (shClearBtn) {
    shClearBtn.addEventListener("click", () => {
      if (shLocInput) shLocInput.value = "";
      renderPublicShelters();
    });
  }
  const fosterForm = document.getElementById("fosterForm");
  if (fosterForm) {
    fosterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (document.getElementById("fosterName").value || "").trim();
      const contact = (document.getElementById("fosterContact").value || "").trim();
      const city = (document.getElementById("fosterCity").value || "").trim();
      const role = document.getElementById("fosterRole").value;
      const shId = document.getElementById("fosterShelterSelect").value;
      if (!name || !contact || !city) { showToast("Please fill your name, contact, and city."); return; }
      const sh = getShelter(shId);
      try {
        const prev = JSON.parse(localStorage.getItem("pawpulse_foster_v1") || "[]");
        prev.unshift({ id: "FV-" + Date.now().toString().slice(-5), name, contact, city, role, shelterId: shId, shelterName: sh.name, time: new Date().toLocaleString() });
        localStorage.setItem("pawpulse_foster_v1", JSON.stringify(prev.slice(0, 30)));
      } catch (_) {}
      const st = document.getElementById("fosterStatus");
      if (st) {
        st.style.display = "block";
        st.className = "result-banner pass";
        st.innerHTML = `🤝 <strong>Thank you, ${name}!</strong> Your <strong>${role}</strong> offer from <strong>${city}</strong> has been logged for <strong>${sh.name}</strong>.`;
      }
      celebrateMascot(`Woof! Thank you for offering to ${role}! 💛`);
      fosterForm.reset();
    });
  }

  function renderTrustTab() {
    renderPublicShelters();
    const sess = FurForwardAuth.getSession();
    if (!sess) {
      authGate.style.display = "flex";
      adminDash.style.display = "none";
      return;
    }
    authGate.style.display = "none";
    adminDash.style.display = "block";
    const ids = Object.keys(shelters);
    const prev = shSelect.value || sess.shelterId;
    shSelect.innerHTML = ids.map((id) => `<option value="${id}">${shelters[id].name}</option>`).join("");
    if (prev && shelters[prev]) shSelect.value = prev;
    loadShelterForm();
    renderSosInbox();
    renderAdoptionInbox();
  }

  // Auth Handlers (Seeded Demo + Login + Register + Forgot Password)
  FurForwardAuth.ensureSeededAdmin();
  document.getElementById("fillDemoAdminBtn").addEventListener("click", () => {
    document.getElementById("loginEmail").value = "admin@selangor-rescue.example";
    document.getElementById("loginPassword").value = "FurForward2026!";
  });
  document.getElementById("loginSubmitBtn").addEventListener("click", async () => {
    const res = await FurForwardAuth.login({
      email: document.getElementById("loginEmail").value,
      password: document.getElementById("loginPassword").value,
    });
    if (!res.ok) { showAuthMsg(res.error, false); return; }
    showToast(`Signed in as ${res.email}`);
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
  });
  document.getElementById("regSubmitBtn").addEventListener("click", async () => {
    const shelterName = document.getElementById("regShelterName").value.trim();
    const animalFocus = document.getElementById("regAnimalFocus").value;
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    if (!shelterName) { showAuthMsg("Enter your Shelter or Trust name.", false); return; }
    const slug = shelterName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || ("trust-" + Date.now());
    const shelterId = shelters[slug] ? `${slug}-${Date.now().toString().slice(-3)}` : slug;
    const res = await FurForwardAuth.register({ email, password, shelterId });
    if (!res.ok) { showAuthMsg(res.error, false); return; }
    shelters[shelterId] = { id: shelterId, name: shelterName, animalFocus, location: "", bio: "", logoDataUrl: "", trustRegNo: "", stripeId: "", stripePk: "", paypalEmail: "", paypalId: "", docsVerified: false, receipts: 0, reports: 0, raisedRM: 0 };
    saveShelters();
    shSelect.value = shelterId;
    showToast(`Registered ${shelterName} at Level 0 (100% escrow).`);
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
  });
  document.getElementById("sendResetCodeBtn").addEventListener("click", async () => {
    const res = await FurForwardAuth.startPasswordReset(document.getElementById("forgotEmail").value);
    if (!res.ok) { showAuthMsg(res.error, false); return; }
    document.getElementById("resetCodeStep").style.display = "block";
    showAuthMsg(`Demo reset code generated: <strong>${res.demoCode}</strong> (expires in 10 min; live production sends via email).`, true);
  });
  document.getElementById("confirmResetBtn").addEventListener("click", async () => {
    const res = await FurForwardAuth.completePasswordReset({
      email: document.getElementById("forgotEmail").value,
      code: document.getElementById("resetCodeInput").value,
      newPassword: document.getElementById("resetNewPass").value,
    });
    if (!res.ok) { showAuthMsg(res.error, false); return; }
    switchAuthMode("login");
    showAuthMsg("Password updated! You can now sign in with your new password.", true);
  });
  document.getElementById("adminLogoutBtn").addEventListener("click", () => {
    FurForwardAuth.logout();
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
    showToast("Signed out of Admin Portal.");
  });

  // Upload shelter logo/cover photo (local DataURL, zero server cost)
  document.getElementById("shelterPhotoInput").addEventListener("change", (e) => {
    readImageAsDataUrl(e.target, (dataUrl) => {
      if (!dataUrl) return;
      const sh = getShelter(shSelect.value);
      sh.logoDataUrl = dataUrl;
      saveShelters();
      loadShelterForm();
      showToast("Shelter logo updated locally!");
    });
  });

  // Multi-photo staging buffer + compression + AI Photo Coach + 64-bit dHash guard
  let stagedPetPhotos = []; // [{ dataUrl, hash, coach }]
  function compressPhotoToDataUrl(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve(null);
      reader.onload = () => {
        const raw = typeof reader.result === "string" ? reader.result : null;
        if (!raw) { resolve(null); return; }
        const img = new Image();
        img.onerror = () => resolve(raw);
        img.onload = () => {
          const maxSide = 900;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
            else { w = Math.round((w * maxSide) / h); h = maxSide; }
          }
          const c = document.createElement("canvas");
          c.width = w; c.height = h;
          c.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.src = raw;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderAdminPhotoStrip() {
    const strip = document.getElementById("adminPhotoStrip");
    const coachBox = document.getElementById("photoCoachBox");
    if (!strip) return;
    strip.innerHTML = stagedPetPhotos.map((item, idx) => `
      <div class="admin-thumb">
        <img src="${item.dataUrl}" alt="Upload ${idx + 1}" data-stage-zoom="${idx}" title="Click to zoom" />
        <button type="button" data-stage-crop="${idx}" aria-label="Crop & edit photo" title="Crop / Rotate / Brighten" style="left:4px;right:auto;background:rgba(15,110,92,0.9);color:#fff;">✂️</button>
        <button type="button" data-stage-del="${idx}" aria-label="Remove photo">×</button>
      </div>`).join("");
    strip.querySelectorAll("[data-stage-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stagedPetPhotos.splice(Number(btn.dataset.stageDel), 1);
        renderAdminPhotoStrip();
      });
    });
    strip.querySelectorAll("[data-stage-crop]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openPhotoCropper(Number(btn.dataset.stageCrop));
      });
    });
    strip.querySelectorAll("[data-stage-zoom]").forEach((img) => {
      img.addEventListener("click", () => {
        openPhotoGallery({ name: document.getElementById("newPetName").value.trim() || "Preview Pet", species: document.getElementById("newPetSpecies").value, ageMonths: Number(document.getElementById("newPetAge").value) || 12, photos: stagedPetPhotos.map((x) => x.dataUrl) }, Number(img.dataset.stageZoom));
      });
    });
    if (coachBox) {
      if (!stagedPetPhotos.length) { coachBox.style.display = "none"; return; }
      const last = stagedPetPhotos[stagedPetPhotos.length - 1].coach;
      if (last) {
        coachBox.style.display = "block";
        coachBox.className = "result-banner " + (last.score >= 70 ? "pass" : "fail");
        coachBox.innerHTML = `<strong>📸 AI Photo Coach (${stagedPetPhotos.length}/6 photos ready): ${last.score}/100</strong> (${last.resolution}, light ${last.brightness}, sharpness ${last.sharpness})<br/>${last.tips.join(" • ")}`;
      }
    }
  }

  const newPetPhotoEl = document.getElementById("newPetPhoto");
  if (newPetPhotoEl) {
    newPetPhotoEl.addEventListener("change", async (e) => {
      const files = Array.from((e.target && e.target.files) || []);
      for (const file of files) {
        if (stagedPetPhotos.length >= 6) {
          showToast("Maximum 6 photos per pet reached.");
          break;
        }
        const dataUrl = await compressPhotoToDataUrl(file);
        if (!dataUrl) continue;
        const hash = FurForwardEngine.computeImageDHash ? await FurForwardEngine.computeImageDHash(dataUrl) : null;
        if (hash) {
          const dupExisting = customPets.find((ex) => {
            const hashes = Array.isArray(ex.photoHashes) ? ex.photoHashes : (ex.photoHash ? [ex.photoHash] : []);
            return hashes.some((h) => FurForwardEngine.hammingDistance(h, hash) <= 4);
          });
          const dupStaged = stagedPetPhotos.some((s) => s.hash && FurForwardEngine.hammingDistance(s.hash, hash) <= 4);
          if (dupExisting || dupStaged) {
            showToast(dupExisting ? `Blocked duplicate photo! Matches "${dupExisting.name}".` : "Skipped duplicate photo already selected.");
            continue;
          }
        }
        const coach = FurForwardEngine.analyzePhotoQuality ? await FurForwardEngine.analyzePhotoQuality(dataUrl) : null;
        stagedPetPhotos.push({ dataUrl, hash, coach });
      }
      newPetPhotoEl.value = "";
      renderAdminPhotoStrip();
      if (files.length === 1 && stagedPetPhotos.length) {
        openPhotoCropper(stagedPetPhotos.length - 1);
      }
    });
  }

  // Interactive In-Browser Photo Crop, Pan, Rotate & Brightness Studio
  let cropTargetIdx = -1;
  let cropImgObj = null;
  let cropState = { zoom: 1, bright: 1, rot: 0, panX: 0, panY: 0 };
  const cropModal = document.getElementById("photoCropModal");
  const cropCanvas = document.getElementById("cropCanvas");

  function drawCropCanvas() {
    if (!cropCanvas || !cropImgObj) return;
    const ctx = cropCanvas.getContext("2d");
    const W = cropCanvas.width, H = cropCanvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.filter = `brightness(${cropState.bright})`;
    ctx.translate(W / 2 + cropState.panX, H / 2 + cropState.panY);
    ctx.rotate((cropState.rot * Math.PI) / 180);
    const swap = cropState.rot % 180 !== 0;
    const iw = swap ? cropImgObj.height : cropImgObj.width;
    const ih = swap ? cropImgObj.width : cropImgObj.height;
    const baseScale = Math.max(W / iw, H / ih) * cropState.zoom;
    ctx.drawImage(cropImgObj, (-cropImgObj.width * baseScale) / 2, (-cropImgObj.height * baseScale) / 2, cropImgObj.width * baseScale, cropImgObj.height * baseScale);
    ctx.restore();
    // Subtle rule-of-thirds crop guide
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 3, 0); ctx.lineTo(W / 3, H);
    ctx.moveTo((2 * W) / 3, 0); ctx.lineTo((2 * W) / 3, H);
    ctx.moveTo(0, H / 3); ctx.lineTo(W, H / 3);
    ctx.moveTo(0, (2 * H) / 3); ctx.lineTo(W, (2 * H) / 3);
    ctx.stroke();
  }

  function openPhotoCropper(idx) {
    if (!stagedPetPhotos[idx] || !cropModal) return;
    cropTargetIdx = idx;
    cropState = { zoom: 1, bright: 1, rot: 0, panX: 0, panY: 0 };
    const zEl = document.getElementById("cropZoom");
    const bEl = document.getElementById("cropBright");
    if (zEl) zEl.value = "1";
    if (bEl) bEl.value = "1";
    const zLbl = document.getElementById("cropZoomLbl");
    const bLbl = document.getElementById("cropBrightLbl");
    if (zLbl) zLbl.textContent = "1.0×";
    if (bLbl) bLbl.textContent = "100%";
    const img = new Image();
    img.onload = () => {
      cropImgObj = img;
      drawCropCanvas();
      cropModal.classList.add("open");
    };
    img.src = stagedPetPhotos[idx].dataUrl;
  }

  if (cropCanvas) {
    let dragging = false, lastX = 0, lastY = 0;
    cropCanvas.addEventListener("pointerdown", (e) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      cropCanvas.setPointerCapture(e.pointerId);
    });
    cropCanvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      cropState.panX += (e.clientX - lastX);
      cropState.panY += (e.clientY - lastY);
      lastX = e.clientX; lastY = e.clientY;
      drawCropCanvas();
    });
    cropCanvas.addEventListener("pointerup", () => { dragging = false; });
    cropCanvas.addEventListener("pointercancel", () => { dragging = false; });
  }
  const cropZoomEl = document.getElementById("cropZoom");
  if (cropZoomEl) {
    cropZoomEl.addEventListener("input", () => {
      cropState.zoom = parseFloat(cropZoomEl.value) || 1;
      const lbl = document.getElementById("cropZoomLbl");
      if (lbl) lbl.textContent = cropState.zoom.toFixed(2) + "×";
      drawCropCanvas();
    });
  }
  const cropBrightEl = document.getElementById("cropBright");
  if (cropBrightEl) {
    cropBrightEl.addEventListener("input", () => {
      cropState.bright = parseFloat(cropBrightEl.value) || 1;
      const lbl = document.getElementById("cropBrightLbl");
      if (lbl) lbl.textContent = Math.round(cropState.bright * 100) + "%";
      drawCropCanvas();
    });
  }
  const cropRotateBtn = document.getElementById("cropRotateBtn");
  if (cropRotateBtn) {
    cropRotateBtn.addEventListener("click", () => {
      cropState.rot = (cropState.rot + 90) % 360;
      drawCropCanvas();
    });
  }
  const closeCropModal = () => { if (cropModal) cropModal.classList.remove("open"); };
  const cropCloseBtn = document.getElementById("cropCloseBtn");
  const cropCancelBtn = document.getElementById("cropCancelBtn");
  if (cropCloseBtn) cropCloseBtn.addEventListener("click", closeCropModal);
  if (cropCancelBtn) cropCancelBtn.addEventListener("click", closeCropModal);
  const cropSaveBtn = document.getElementById("cropSaveBtn");
  if (cropSaveBtn) {
    cropSaveBtn.addEventListener("click", async () => {
      if (cropTargetIdx < 0 || !stagedPetPhotos[cropTargetIdx] || !cropImgObj) return;
      const out = document.createElement("canvas");
      out.width = 800; out.height = 600;
      const octx = out.getContext("2d");
      octx.filter = `brightness(${cropState.bright})`;
      octx.translate(400 + cropState.panX * (800 / 360), 300 + cropState.panY * (600 / 270));
      octx.rotate((cropState.rot * Math.PI) / 180);
      const swap = cropState.rot % 180 !== 0;
      const iw = swap ? cropImgObj.height : cropImgObj.width;
      const ih = swap ? cropImgObj.width : cropImgObj.height;
      const baseScale = Math.max(800 / iw, 600 / ih) * cropState.zoom;
      octx.drawImage(cropImgObj, (-cropImgObj.width * baseScale) / 2, (-cropImgObj.height * baseScale) / 2, cropImgObj.width * baseScale, cropImgObj.height * baseScale);
      const croppedUrl = out.toDataURL("image/jpeg", 0.84);
      const hash = FurForwardEngine.computeImageDHash ? await FurForwardEngine.computeImageDHash(croppedUrl) : null;
      const coach = FurForwardEngine.analyzePhotoQuality ? await FurForwardEngine.analyzePhotoQuality(croppedUrl) : null;
      stagedPetPhotos[cropTargetIdx] = { dataUrl: croppedUrl, hash, coach };
      renderAdminPhotoStrip();
      closeCropModal();
      showToast("Cropped & enhanced pet photo ready!");
    });
  }

  // Add new rescue pet (Dog / Cat) with 1 or multiple photos -> live Hub
  document.getElementById("addPetBtn").addEventListener("click", () => {
    const name = document.getElementById("newPetName").value.trim();
    if (!name) { showToast("Enter a pet name first."); return; }
    const sh = getShelter(shSelect.value);
    const colorMap = { 1: "Black", 2: "Brown", 3: "Golden", 4: "Grey", 5: "Cream", 7: "White" };
    const colorCode = Number(document.getElementById("newPetColor").value);
    const species = document.getElementById("newPetSpecies").value;
    const photos = stagedPetPhotos.map((s) => s.dataUrl);
    const photoHashes = stagedPetPhotos.map((s) => s.hash).filter(Boolean);
    const pet = {
      id: "USER-" + Date.now().toString().slice(-6),
      shelterId: sh.id,
      name,
      species,
      ageMonths: Math.max(1, Number(document.getElementById("newPetAge").value) || 12),
      colorCode,
      colorLabel: colorMap[colorCode] || "Mixed",
      maturitySize: Number(document.getElementById("newPetSize").value),
      furLength: 2,
      gender: 1,
      health: Number(document.getElementById("newPetHealth").value),
      vaccinated: document.getElementById("newPetVax").checked,
      dewormed: document.getElementById("newPetDeworm").checked,
      sterilized: document.getElementById("newPetSteril").checked,
      fee: 0,
      photoAmt: photos.length || 1,
      photos,
      photoDataUrl: photos[0] || "",
      photoHashes,
      photoHash: photoHashes[0] || null,
      description: document.getElementById("newPetDesc").value.trim() || `${species} rescued by ${sh.name}. Looking for a loving forever home!`,
      customNeed: (document.getElementById("newPetCustomNeed").value || "").trim(),
      customCostRM: Math.max(0, Number(document.getElementById("newPetCustomCost").value) || 0),
      emoji: species === "Dog" ? "🐕" : "🐈",
      location: sh.location || "Malaysia",
    };
    customPets.unshift(pet);
    saveCustomPets();
    rebuildScoredPets();
    try { renderPets(); } catch (e) { console.error("renderPets:", e); }
    refreshYouthList();
    renderSim();
    renderPublicShelters();
    renderCustomPetsList(sh.id);
    stagedPetPhotos = [];
    renderAdminPhotoStrip();
    document.getElementById("newPetName").value = "";
    document.getElementById("newPetDesc").value = "";
    document.getElementById("newPetCustomNeed").value = "";
    document.getElementById("newPetCustomCost").value = "";
    showToast(`Published ${pet.name}${photos.length ? ` with ${photos.length} verified photo(s)` : ""}!`);
  });

  shSelect.addEventListener("change", loadShelterForm);
  document.getElementById("newTrustBtn").addEventListener("click", () => {
    const name = prompt("Enter new Trust / Animal Shelter name:");
    if (!name || !name.trim()) return;
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || ("trust-" + Date.now());
    const id = shelters[slug] ? `${slug}-${Date.now().toString().slice(-3)}` : slug;
    shelters[id] = { id, name: name.trim(), animalFocus: "All Animals", location: "", bio: "", logoDataUrl: "", trustRegNo: "", stripeId: "", stripePk: "", paypalEmail: "", paypalId: "", docsVerified: false, receipts: 0, reports: 0, raisedRM: 0 };
    saveShelters();
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
    shSelect.value = id;
    loadShelterForm();
    showToast(`Registered ${name.trim()} at Level 0 (100% escrow until verified).`);
  });
  document.getElementById("saveShelterConnBtn").addEventListener("click", () => {
    const sh = getShelter(shSelect.value);
    const trustRegNo = document.getElementById("trustRegInput").value.trim();
    const stripeId = document.getElementById("stripeIdInput").value.trim();
    const stripePk = document.getElementById("stripePkInput").value.trim();
    const paypalEmail = document.getElementById("paypalEmailInput").value.trim();
    const paypalId = document.getElementById("paypalIdInput").value.trim();
    const msgEl = document.getElementById("gwValidationMsg");

    const check = FurForwardPayments.validateConfig({ stripeId, stripePk, paypalEmail, paypalId });
    if (!check.ok) {
      msgEl.style.color = "#a73a20";
      msgEl.textContent = check.errors.join(" ");
      showToast("Validation failed — see red security notice.");
      return;
    }

    const notes = [];
    if (document.getElementById("docsVerifiedChk").checked && trustRegNo.length < 5) {
      notes.push("Enter Trust Reg No. (5+ chars) to unlock Level 2–3.");
    }
    if (check.warnings.length) notes.push(...check.warnings);
    if (!notes.length && check.info.length) notes.push(...check.info);
    msgEl.style.color = check.warnings.length ? "#8c5d06" : "#0a4d40";
    msgEl.textContent = notes.join(" ") || "Saved securely ($0/mo running cost).";

    sh.name = document.getElementById("shelterNameInput").value.trim() || sh.name;
    sh.animalFocus = document.getElementById("shelterFocusInput").value;
    sh.location = document.getElementById("shelterLocationInput").value.trim();
    sh.phone = document.getElementById("shelterPhoneInput").value.trim();
    sh.bio = document.getElementById("shelterBioInput").value.trim();
    sh.trustRegNo = trustRegNo;
    sh.stripeId = stripeId;
    sh.stripePk = stripePk;
    sh.paypalEmail = paypalEmail;
    sh.paypalId = paypalId;
    sh.docsVerified = document.getElementById("docsVerifiedChk").checked;
    sh.receipts = Math.max(0, Number(document.getElementById("receiptsInput").value) || 0);
    saveShelters();
    try { renderPets(); } catch (e) { console.error("renderPets:", e); }
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
    showToast(`Saved profile & payment IDs for ${sh.name}!`);
  });
  document.getElementById("disconnectStripeBtn").addEventListener("click", () => {
    const sh = getShelter(shSelect.value);
    if (!sh.stripeId && !sh.stripePk) {
      showToast(`${sh.name} has no Stripe account connected.`);
      return;
    }
    sh.stripeId = "";
    sh.stripePk = "";
    saveShelters();
    try { renderPets(); } catch (e) { console.error("renderPets:", e); }
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
    showToast(`Disconnected Stripe for ${sh.name}. Trust level recalculated.`);
  });
  document.getElementById("disconnectPaypalBtn").addEventListener("click", () => {
    const sh = getShelter(shSelect.value);
    if (!sh.paypalEmail && !sh.paypalId) {
      showToast(`${sh.name} has no PayPal account connected.`);
      return;
    }
    sh.paypalEmail = "";
    sh.paypalId = "";
    saveShelters();
    try { renderPets(); } catch (e) { console.error("renderPets:", e); }
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
    showToast(`Disconnected PayPal for ${sh.name}. Trust level recalculated.`);
  });
  document.getElementById("clearReportsBtn").addEventListener("click", () => {
    const sh = getShelter(shSelect.value);
    sh.reports = 0;
    saveShelters();
    try { renderPets(); } catch (e) { console.error("renderPets:", e); }
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
    showToast(`Cleared demo scam reports for ${sh.name}.`);
  });
  try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }

  // Dynamic donor stats + Donor vs Judge Tech Mode toggle
  function refreshDonorHeroStats() {
    const petEl = document.getElementById("statPetCount");
    const adEl = document.getElementById("statAdoptedCount");
    const shEl = document.getElementById("statVerifiedShelters");
    if (petEl) petEl.textContent = String(scoredPets.filter((p) => !adoptedPetIds.has(p.id)).length);
    if (adEl) adEl.textContent = String(adoptedPetIds.size);
    if (shEl) {
      const verifiedCount = Object.values(shelters).filter((s) => FurForwardEngine.computeTrustTier(s).level >= 2 && !FurForwardEngine.computeTrustTier(s).frozen).length;
      shEl.textContent = String(verifiedCount);
    }
  }
  refreshDonorHeroStats();

  // Helper to switch tabs cleanly (or pop up Trust Portal modal instantly!)
  function openTrustModal() {
    const tm = document.getElementById("trustModal");
    try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
    if (tm) tm.classList.add("open");
  }
  function closeTrustModal() {
    const tm = document.getElementById("trustModal");
    if (tm) tm.classList.remove("open");
  }
  const trustModalClose = document.getElementById("trustModalClose");
  if (trustModalClose) trustModalClose.addEventListener("click", closeTrustModal);
  const trustModalEl = document.getElementById("trustModal");
  if (trustModalEl) {
    trustModalEl.addEventListener("click", (e) => {
      if (e.target === trustModalEl) closeTrustModal();
    });
  }

  function goToTab(tabId) {
    if (tabId === "trust") {
      openTrustModal();
      return;
    }
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabId));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === "tab-" + tabId));
  }

  // Clickable 10-Second Rescue Story Beats (1. Waiting -> 2. You Help -> 3. Adopted Home)
  document.querySelectorAll("[data-beat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-beat]").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      const cap = document.getElementById("storyCaption");
      if (btn.dataset.beat === "waiting") {
        const vulnCount = scoredPets.filter((p) => p.vulnerable).length;
        if (cap) cap.textContent = `${vulnCount} senior, injured, or dark-coat pets are waiting the longest right now. Showing them below!`;
        goToTab("hub");
        document.querySelectorAll(".chip[data-filter]").forEach((c) => c.classList.toggle("active", c.dataset.filter === "vulnerable"));
        currentFilter = "vulnerable";
        try { renderPets(); } catch (e) { console.error("renderPets:", e); }
        document.getElementById("petGrid").scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (btn.dataset.beat === "help") {
        if (cap) cap.textContent = "Help with even 1 meal by card/PayPal — OR rewrite a pet bio for FREE in 30 seconds to unlock sponsor support!";
        goToTab("youth");
        document.getElementById("tab-youth").scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        if (cap) cap.textContent = "Every shared meal & kind bio brings a shelter pet closer to a loving forever home! Match your Shelter Twin below 💛";
        celebrateMascot("Woof! Together we help pets go HOME faster! 🏡💛");
        launchHeartBurst();
        goToTab("twin");
        document.getElementById("tab-twin").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  function refreshCurrencyCopy() {
    const minMap = { USD: "$0.01", INR: "₹1", MYR: "RM 0.05", EUR: "€0.01", GBP: "£0.01", SGD: "S$0.01", CNY: "¥0.10" };
    const minText = minMap[currentCurrency] || fmt(0.05);
    const heroMin = document.getElementById("heroMinGift");
    const empMin = document.getElementById("empathyMinGift");
    if (heroMin) heroMin.textContent = minText;
    if (empMin) empMin.textContent = minText;
    document.querySelectorAll(".impact-chip[data-rm]").forEach((chip) => {
      const rm = Number(chip.dataset.rm || 4.4);
      const amt = fmt(rm);
      const icon = chip.dataset.icon || "💛";
      const label = chip.dataset.label || "";
      chip.textContent = `${icon} ${amt} • ${label}`;
      if (chip.dataset.impactBeat === "waiting") {
        chip.dataset.impactMsg = `🍲 Even ${amt} provides a warm, nourishing meal today — calming shelter anxiety and helping pets trust again.`;
      } else if (chip.dataset.impactBeat === "help") {
        chip.dataset.impactMsg = `🩺 ${amt} covers a basic vet check & vaccines — cutting estimated shelter waiting time by ~5–7 days.`;
      } else {
        chip.dataset.impactMsg = `🏡 ${amt} unlocks full safe care until adoption — giving a forgotten pet their peaceful walk home.`;
      }
      if (chip.classList.contains("active")) {
        const cap = document.getElementById("storyCaption");
        if (cap) cap.textContent = chip.dataset.impactMsg;
      }
    });
  }
  refreshCurrencyCopy();

  document.querySelectorAll(".impact-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".impact-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      const cap = document.getElementById("storyCaption");
      if (cap && chip.dataset.impactMsg) cap.textContent = chip.dataset.impactMsg;
      const beatName = chip.dataset.impactBeat;
      if (beatName) {
        document.querySelectorAll("[data-beat]").forEach((b) => b.classList.toggle("selected", b.dataset.beat === beatName));
      }
    });
  });

  // Zero-cost Kopi AI Companion Drawer (smart local search + 1-click actions)
  const kopiDrawer = document.getElementById("kopiDrawer");
  const kopiMessages = document.getElementById("kopiMessages");
  const kopiInput = document.getElementById("kopiInput");
  const mascotBtn = document.getElementById("mascotBtn");
  const mascotClose = document.getElementById("mascotClose");

  function appendKopiMsg(html, who) {
    if (!kopiMessages) return;
    const div = document.createElement("div");
    div.className = "kopi-msg " + who;
    div.innerHTML = html;
    kopiMessages.appendChild(div);
    kopiMessages.scrollTop = kopiMessages.scrollHeight;
  }

  function handleKopiQuery(raw) {
    const q = String(raw || "").trim().toLowerCase();
    if (!q) return;

    // 1. Check live pet search first
    const matchedPet = scoredPets.find((p) => q.includes(p.name.toLowerCase()));
    if (matchedPet) {
      const mpu = matchedPet.bestPaidUnlock || matchedPet.bestUnlock;
      appendKopiMsg(
        `Found <strong>${matchedPet.name}</strong> (${matchedPet.species}, ${matchedPet.ageMonths}m) — waiting ~${matchedPet.expectedDays}d. Best care: <strong>${mpu.title} (${fmt(mpu.costRM)})</strong> saves ~${mpu.daysSaved} days!`,
        "bot"
      );
      openCheckout(matchedPet);
      return;
    }

    // 2. Intent routing (English + Hindi/Marathi keywords!)
    if (/about|what is|info|information|pawpulse|furforward|site|mission|purpose|how it works|kya hai|क्या है|माहिती|बद्दल/.test(q)) {
      const minMap = { USD: "$0.01", INR: "₹1", MYR: "RM 0.05", EUR: "€0.01", GBP: "£0.01", SGD: "S$0.01", CNY: "¥0.10" };
      const minGift = minMap[currentCurrency] || fmt(0.05);
      appendKopiMsg(
        `<strong>About PawPulse Care 🐾</strong><br/>` +
        `An AI-powered fundraising, emergency rescue &amp; adoption platform for shelter dogs &amp; cats.<br/>` +
        `• <strong>Donate Care:</strong> Start from <strong>${minGift}</strong> — fund meals, vaccines, or full safe stays.<br/>` +
        `• <strong>Adopt Free / Rescue SOS:</strong> Apply to adopt for <strong>FREE</strong> or send an instant <strong>🚨 Street Rescue SOS</strong>.<br/>` +
        `• <strong>Escrow Shield:</strong> Verified NGOs (3/3 = Highest Trust) unlock payouts; 0/3 stays 100% locked in escrow.`,
        "bot"
      );
    } else if (/share|whatsapp|instagram|facebook|post|promote|प्रचार|शेयर/.test(q)) {
      appendKopiMsg("Opening the <strong>📣 Share &amp; Create Social Post</strong> studio with your 1080×1080 Ad Poster &amp; caption!", "bot");
      sharePetOrSite(null);
    } else if (/adopt|गोद|family|home/.test(q)) {
      appendKopiMsg("Every pet on PawPulse Care can be adopted for <strong>FREE</strong>! Tap <strong>🏡 Adopt Me</strong> on any pet card to send your application directly to the verified shelter.", "bot");
      goToTab("hub");
    } else if (/sos|accident|injur|road|street|emergency|ambulance|अपघात|जखमी/.test(q)) {
      appendKopiMsg("Found an injured or sick stray? Opening the <strong>🚨 Emergency Street-Rescue SOS</strong> form so you can share GPS &amp; photo straight to a shelter!", "bot");
      openSosModal();
    } else if (/urgent|longest|wait|help me|senior|old|injured|black|dog|cat|pet|donate|मदद|दान/.test(q) && !/add|new/.test(q)) {
      const mostUrgent = [...scoredPets].sort((a, b) => b.longStayProb - a.longStayProb)[0];
      appendKopiMsg(`<strong>${mostUrgent.name}</strong> needs help most urgently (~${mostUrgent.expectedDays}d predicted wait). Opening safe escrow options!`, "bot");
      goToTab("hub");
      openCheckout(mostUrgent);
    } else if (/free|student|youth|no money|bio|rewrite|skill|sponsor|पैसे|फ्री/.test(q)) {
      appendKopiMsg("No spare cash? In <strong>Skill-to-Sponsor (Youth)</strong>, spend 30s improving a weak pet bio. TrustShield blocks spam, admins review it, and a sponsor unlocks a micro-gift for the pet! Opening Tab 3…", "bot");
      goToTab("youth");
    } else if (/scam|report|fake|fraud|bug|problem|issue|रिपोर्ट|खोटा|फसवणूक/.test(q)) {
      const firstShelter = scoredPets[0];
      appendKopiMsg("To report a suspicious shelter, tap <strong>🚩 Report</strong> on any pet card (requires a written reason; duplicate clicks from the same user are blocked). Verified NGOs enter <strong>Independent Review</strong> first instead of instant freeze! Opening report dialog…", "bot");
      if (firstShelter) openReportModal(firstShelter.shelterId, firstShelter.name);
    } else if (/safe|escrow|trust|l0|l1|l2|l3|money|surakshit|सुरक्षित/.test(q)) {
      appendKopiMsg("<strong>Trust &amp; Anti-Fraud Shield:</strong> Fake/unregistered accounts stay at <strong>0/3 (100% Escrow Locked)</strong> so they cannot withdraw funds. Verified NGOs (2/3–3/3) cannot be auto-frozen by 1–3 troll clicks — disputes go to <strong>Independent Audit</strong> while donor funds stay safely held in escrow!", "bot");
    } else if (/game|leaderboard|points|badge|rank|लीडरबोर्ड|गेम/.test(q)) {
      appendKopiMsg("Earn <strong>🐾 PawPoints</strong> &amp; badges in our Kindness Mini-Game &amp; Leaderboard (with <strong>🕶️ Anonymous Mode</strong>)! Opening Leaderboard tab…", "bot");
      goToTab("leaderboard");
    } else if (/lost|missing|find pet|गुम|खोया/.test(q)) {
      appendKopiMsg("Lost your dog or cat? Opening <strong>🔍 Lost Pet Photo Matcher</strong> — upload a photo to scan all listed shelter pets!", "bot");
      goToTab("twin");
    } else if (/donor|user portal|my history|history|यूज़र|डोनर/.test(q)) {
      appendKopiMsg("Opening your <strong>👤 Donor / User Portal</strong> so you can sign in and view your complete donation &amp; adoption history!", "bot");
      try {
        renderDonorModal();
        document.getElementById("donorModal").classList.add("open");
      } catch (err) { console.error(err); }
    } else if (/admin|login|password|forgot|register|add pet|paypal|stripe|लॉगिन|एडमिन/.test(q)) {
      appendKopiMsg("Opening <strong>🏥 Trust Portal</strong>! Shelter admins can sign in, register an NGO, connect Stripe/PayPal, and upload pet photos.", "bot");
      openTrustModal();
    } else if (/theme|night|light|dark|थीम|नाइट/.test(q)) {
      const tBtn = document.getElementById("themeToggleBtn");
      if (tBtn) tBtn.click();
      const nowNight = document.documentElement && document.documentElement.getAttribute("data-theme") === "night";
      appendKopiMsg(`Switched to <strong>${nowNight ? "🌙 Peaceful Night" : "☀️ Calm Light"}</strong> mode!`, "bot");
    } else if (/currency|usd|inr|rupee|dollar|rm|myr|cny|eur|gbp|sgd|रुपय|डॉलर/.test(q)) {
      const cSel = document.getElementById("currencySelect");
      const order = ["USD", "INR", "MYR", "EUR", "GBP", "SGD", "CNY"];
      let nextCur = null;
      if (/\binr\b|rupee|रुपय/.test(q)) nextCur = "INR";
      else if (/\busd\b|dollar|डॉलर/.test(q)) nextCur = "USD";
      else if (/\bmyr\b|\brm\b/.test(q)) nextCur = "MYR";
      else if (/\beur\b/.test(q)) nextCur = "EUR";
      else if (/\bgbp\b/.test(q)) nextCur = "GBP";
      else if (/\bsgd\b/.test(q)) nextCur = "SGD";
      else if (/\bcny\b/.test(q)) nextCur = "CNY";
      else nextCur = order[(order.indexOf(currentCurrency) + 1) % order.length];
      if (cSel && nextCur) {
        cSel.value = nextCur;
        cSel.dispatchEvent(new Event("change"));
      }
      appendKopiMsg(`Switched currency to <strong>${currentCurrency}</strong>! Every pet card, goal &amp; receipt updates instantly. (You can also type <em>INR</em>, <em>USD</em>, or <em>MYR</em>.)`, "bot");
    } else if (/cost|bundle|judge|sim|0\.00|price|fee/.test(q)) {
      appendKopiMsg("Server AI cost is <strong>$0.00 / 1,000 users</strong> because all ML runs right in your browser! Opening <strong>4. Judge Economics Simulator</strong>…", "bot");
      goToTab("sim");
    } else {
      appendKopiMsg("Woof! Try asking about: <strong>urgent pet</strong>, <strong>help for free</strong>, <strong>is money safe</strong>, <strong>report scam</strong>, <strong>Stripe/PayPal</strong>, <strong>currency</strong>, <strong>admin login</strong>, or any pet name (e.g. <em>Kopi</em>, <em>Milo</em>, <em>Suri</em>)!", "bot");
    }
  }

  if (mascotBtn && kopiDrawer) {
    mascotBtn.addEventListener("click", () => {
      const opening = !kopiDrawer.classList.contains("open");
      kopiDrawer.classList.toggle("open");
      const buddy = document.getElementById("mascotBuddy");
      buddy.classList.toggle("happy", opening);
      buddy.classList.toggle("looking", opening);
      buddy.classList.toggle("drawer-open", opening);
      if (opening && kopiInput) setTimeout(() => kopiInput.focus(), 120);
    });
  }

  // Periodic natural gaze: rests gently angled, turns to user every ~6s and smoothly opens mouth for a silent "Woof! Woof!"
  const woofLines = [
    "Woof! Woof! Help me reach home 🥺",
    "Woof! Even 1 meal helps a friend 💛",
    "Woof! Tap me to ask anything! 🐾",
    "Woof! Found an injured stray? Tap Rescue SOS 🚨",
  ];
  let woofIdx = 0;
  setInterval(() => {
    const buddy = document.getElementById("mascotBuddy");
    const bubble = document.getElementById("mascotBubble");
    if (!buddy || !bubble || buddy.style.display === "none" || buddy.classList.contains("drawer-open") || buddy.classList.contains("happy")) return;
    woofIdx = (woofIdx + 1) % woofLines.length;
    bubble.textContent = woofLines[woofIdx];
    buddy.classList.add("looking");
    // Two gentle silent "woof" mouth-open pulses (no jumping!)
    setTimeout(() => buddy.classList.add("barking"), 280);
    setTimeout(() => buddy.classList.remove("barking"), 720);
    setTimeout(() => buddy.classList.add("barking"), 940);
    setTimeout(() => buddy.classList.remove("barking"), 1420);
    setTimeout(() => {
      if (!buddy.classList.contains("drawer-open") && !buddy.classList.contains("happy")) {
        buddy.classList.remove("looking");
        buddy.classList.remove("barking");
      }
    }, 2800);
  }, 6200);
  const kopiClose = document.getElementById("kopiClose");
  if (kopiClose && kopiDrawer) {
    kopiClose.addEventListener("click", () => {
      kopiDrawer.classList.remove("open");
      const buddy = document.getElementById("mascotBuddy");
      buddy.classList.remove("happy");
      buddy.classList.remove("drawer-open");
    });
  }
  const kopiForm = document.getElementById("kopiForm");
  if (kopiForm) {
    kopiForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = kopiInput.value.trim();
      if (!val) return;
      appendKopiMsg(val, "user");
      kopiInput.value = "";
      handleKopiQuery(val);
    });
  }
  document.querySelectorAll("[data-kcmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const map = { about: "Information about this site", urgent: "Most urgent pet", free: "Help for free", safe: "Is my money safe?", report: "Report a scam", admin: "Admin login" };
      const text = map[btn.dataset.kcmd] || btn.dataset.kcmd;
      appendKopiMsg(text, "user");
      handleKopiQuery(text);
    });
  });
  if (mascotClose) {
    mascotClose.addEventListener("click", (e) => {
      e.stopPropagation();
      document.getElementById("mascotBuddy").style.display = "none";
      if (kopiDrawer) kopiDrawer.classList.remove("open");
    });
  }

  const viewToggle = document.getElementById("viewModeToggle");
  if (viewToggle) {
    viewToggle.addEventListener("click", () => {
      judgeTechMode = !judgeTechMode;
      document.getElementById("heroDonorStats").style.display = judgeTechMode ? "none" : "grid";
      document.getElementById("heroJudgeStats").style.display = judgeTechMode ? "grid" : "none";
      const pn = document.getElementById("previewNotice");
      if (pn && bundle.isDemoPreview) pn.style.display = judgeTechMode ? "flex" : "none";
      const hb = document.getElementById("dataModeBadge");
      if (hb && bundle.isDemoPreview) hb.style.display = judgeTechMode ? "inline-flex" : "none";
      document.getElementById("heroTitle").textContent = judgeTechMode
        ? "Don't just fund the wait. Fund the unlock."
        : "Every pet deserves a faster way home.";
      document.getElementById("heroDesc").textContent = judgeTechMode
        ? "Edge-native causal fundraising OS built for PetFinder.my — AI Fur Good. Zero paid LLM APIs, <15 KB browser inference bundle, fairness-constrained knapsack allocation, and TrustShield abuse protection."
        : "Fund verified vaccines, sterilization, and daily care with safe escrow protection — or spend 30 seconds helping improve a rescue listing with zero cash required. Every donation protects overlooked senior and injured pets first.";
      viewToggle.textContent = judgeTechMode
        ? "View: Judge Tech (Switch to Donor)"
        : "View: Donor (Switch to Judge Tech)";
    });
  }

  // ---- OPTIONAL DONOR ACCOUNT & PERSONAL HISTORY MODAL ----
  let dnMode = "login";
  const donorModal = document.getElementById("donorModal");
  const dnAuthMsg = document.getElementById("dnAuthMsg");

  function showDnMsg(text, ok) {
    dnAuthMsg.style.display = "block";
    dnAuthMsg.className = "result-banner " + (ok ? "pass" : "fail");
    dnAuthMsg.textContent = text;
  }

  function renderDonorModal() {
    dnAuthMsg.style.display = "none";
    const authView = document.getElementById("dnAuthView");
    const histView = document.getElementById("dnHistoryView");
    if (!donorSession) {
      authView.style.display = "block";
      histView.style.display = "none";
      const credWrap = document.getElementById("dnCredentialsWrap");
      const forgotWrap = document.getElementById("dnForgotWrap");
      if (credWrap) credWrap.style.display = dnMode === "forgot" ? "none" : "block";
      if (forgotWrap) forgotWrap.style.display = dnMode === "forgot" ? "block" : "none";
      document.getElementById("dnNameWrap").style.display = dnMode === "signup" ? "block" : "none";
      document.getElementById("dnAuthSubmitBtn").textContent = dnMode === "signup" ? "Create Free Account" : "Log In & View My History";
      document.querySelectorAll("[data-dnmode]").forEach((b) => b.classList.toggle("active", b.dataset.dnmode === dnMode));
      return;
    }
    authView.style.display = "none";
    histView.style.display = "block";
    const mine = donorHistory.filter((h) => h.userEmail === donorSession.email);
    const totalFundedRM = mine.filter((h) => h.type === "donation").reduce((s, h) => s + (h.amountRM || 0), 0);
    const adoptCount = mine.filter((h) => h.type === "adoption").length;
    const bioCount = mine.filter((h) => h.type === "bio").length;
    document.getElementById("dnUserLabel").textContent = `${donorSession.name} (${donorSession.email})`;
    document.getElementById("dnUserStats").textContent = `Funded: ${fmt(totalFundedRM)} • Adoptions: ${adoptCount} • Free Bio Edits: ${bioCount}`;
    const listEl = document.getElementById("dnLedgerList");
    if (!mine.length) {
      listEl.innerHTML = `<div class="result-banner">No activity saved under this account yet. Fund any pet's care, send a free adoption request, or rewrite a bio — every action will appear here!</div>`;
      return;
    }
    listEl.innerHTML = mine.map((h) => {
      const icon = h.type === "donation" ? "💛" : h.type === "adoption" ? "🏡" : "✍️";
      const val = h.type === "donation" ? fmt(h.amountRM) : (h.type === "adoption" ? "Free Inquiry" : "Free Youth Help");
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:10px;background:#fff;">
        <div><strong>${icon} ${h.petName}</strong> — ${h.note}<div style="font-size:0.72rem;color:var(--muted);">${h.at}</div></div>
        <span class="pill pill-green" style="white-space:nowrap;">${val}</span>
      </div>`;
    }).join("");
  }

  document.getElementById("donorAccountBtn").addEventListener("click", () => {
    renderDonorModal();
    donorModal.classList.add("open");
  });
  document.getElementById("dnClose").addEventListener("click", () => donorModal.classList.remove("open"));
  document.querySelectorAll("[data-dnmode]").forEach((b) => {
    b.addEventListener("click", () => { dnMode = b.dataset.dnmode; renderDonorModal(); });
  });
  document.getElementById("dnAuthSubmitBtn").addEventListener("click", () => {
    const email = document.getElementById("dnEmailInput").value.trim().toLowerCase();
    const pass = document.getElementById("dnPassInput").value;
    const name = document.getElementById("dnNameInput").value.trim() || email.split("@")[0];
    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email)) { showDnMsg("Enter a valid email address.", false); return; }
    if (!pass || pass.length < 6) { showDnMsg("Password must be at least 6 characters.", false); return; }
    const hash = simpleHash(`${email}:${pass}`);
    if (dnMode === "signup") {
      if (donorUsers[email]) { showDnMsg("Account already exists. Switch to Log In.", false); return; }
      donorUsers[email] = { email, name, hash };
      donorSession = { email, name };
      // Attach any guest actions from this session to the newly created account!
      donorHistory.forEach((h) => { if (h.userEmail === "guest") h.userEmail = email; });
      saveDonorState();
      updateDonorHeaderBtn();
      renderDonorModal();
      showToast(`Welcome ${name}! Your impact history is now saved.`);
    } else {
      const rec = donorUsers[email];
      if (!rec || rec.hash !== hash) { showDnMsg("Incorrect email or password.", false); return; }
      donorSession = { email: rec.email, name: rec.name };
      saveDonorState();
      updateDonorHeaderBtn();
      renderDonorModal();
      showToast(`Welcome back, ${rec.name}!`);
    }
  });
  document.getElementById("dnLogoutBtn").addEventListener("click", () => {
    donorSession = null;
    saveDonorState();
    updateDonorHeaderBtn();
    renderDonorModal();
    showToast("Logged out of donor account.");
  });

  const dnSendResetBtn = document.getElementById("dnSendResetBtn");
  if (dnSendResetBtn) {
    dnSendResetBtn.addEventListener("click", () => {
      const email = document.getElementById("dnForgotEmail").value.trim().toLowerCase();
      const rec = donorUsers[email];
      if (!rec) { showDnMsg("No donor account found for that email.", false); return; }
      const code = String(Math.floor(100000 + Math.random() * 900000));
      rec.resetCode = code;
      rec.resetExpires = Date.now() + 10 * 60 * 1000;
      saveDonorState();
      document.getElementById("dnResetCodeStep").style.display = "block";
      showDnMsg(`Demo reset code generated: ${code} (expires in 10 min; live production sends via email).`, true);
    });
  }
  const dnConfirmResetBtn = document.getElementById("dnConfirmResetBtn");
  if (dnConfirmResetBtn) {
    dnConfirmResetBtn.addEventListener("click", () => {
      const email = document.getElementById("dnForgotEmail").value.trim().toLowerCase();
      const code = document.getElementById("dnResetCode").value.trim();
      const newPass = document.getElementById("dnResetNewPass").value;
      const rec = donorUsers[email];
      if (!rec || !rec.resetCode) { showDnMsg("Request a reset code first.", false); return; }
      if (Date.now() > (rec.resetExpires || 0)) { showDnMsg("Reset code expired. Send a new one.", false); return; }
      if (code !== rec.resetCode) { showDnMsg("Incorrect 6-digit code.", false); return; }
      if (!newPass || newPass.length < 6) { showDnMsg("New password must be at least 6 characters.", false); return; }
      rec.hash = simpleHash(`${email}:${newPass}`);
      delete rec.resetCode;
      delete rec.resetExpires;
      saveDonorState();
      dnMode = "login";
      document.getElementById("dnResetCodeStep").style.display = "none";
      renderDonorModal();
      showDnMsg("Password updated! Sign in now with your new password.", true);
    });
  }

  // ---- EMERGENCY STREET-RESCUE SOS WORKFLOW ----
  const SOS_KEY = "pawpulse_sos_alerts_v1";
  let sosAlerts = [];
  try {
    const rawSos = JSON.parse(localStorage.getItem(SOS_KEY) || "[]");
    if (Array.isArray(rawSos)) sosAlerts = rawSos;
  } catch (_) {}
  function saveSosAlerts() {
    try { localStorage.setItem(SOS_KEY, JSON.stringify(sosAlerts)); } catch (_) {}
  }

  function renderSosInbox() {
    const box = document.getElementById("sosInbox");
    if (!box) return;
    if (!sosAlerts.length) {
      box.innerHTML = `<span style="color:var(--muted);">No emergency SOS alerts yet. Citizens can report injured strays using the red <strong>🚨 Rescue SOS</strong> button.</span>`;
      return;
    }
    box.innerHTML = sosAlerts.map((a) => {
      const urgColor = a.urgency === "CRITICAL" ? "#a73a20" : a.urgency === "URGENT" ? "#8c5d06" : "#0a4d40";
      return `<div style="padding:9px 10px;border:1px solid var(--border);border-radius:10px;margin-bottom:6px;background:#fff;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
          <div>
            <strong style="color:${urgColor};">[${a.urgency}] ${a.species}</strong> • ${a.location}
            <div style="font-size:0.75rem;color:var(--muted);">${a.shelterName} • Reporter: ${a.contact} • ${a.createdAt}</div>
            ${a.note ? `<div style="font-size:0.78rem;margin-top:3px;">“${a.note}”</div>` : ""}
          </div>
          <button type="button" class="chip ${a.status === "Rescued" ? "active" : ""}" data-sos-status="${a.id}">
            ${a.status === "Rescued" ? "✓ Rescued" : a.status === "Dispatched" ? "🚑 Dispatched" : "Mark Dispatched"}
          </button>
        </div>
        ${a.photoDataUrl ? `<img src="${a.photoDataUrl}" alt="SOS photo" style="margin-top:6px;max-height:110px;border-radius:8px;border:1px solid var(--border);" />` : ""}
      </div>`;
    }).join("");
    box.querySelectorAll("[data-sos-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rec = sosAlerts.find((x) => x.id === btn.dataset.sosStatus);
        if (!rec) return;
        rec.status = rec.status === "Open" ? "Dispatched" : (rec.status === "Dispatched" ? "Rescued" : "Open");
        saveSosAlerts();
        renderSosInbox();
        showToast(`SOS alert marked as ${rec.status}.`);
      });
    });
  }

  function openSosModal() {
    const sel = document.getElementById("sosShelter");
    if (sel) {
      sel.innerHTML = Object.values(shelters).map((s) =>
        `<option value="${s.id}">${s.name}${s.phone ? " (" + s.phone + ")" : ""}</option>`
      ).join("");
    }
    const st = document.getElementById("sosGpsStatus");
    if (st) st.textContent = "";
    document.getElementById("sosModal").classList.add("open");
  }
  function closeSosModal() { document.getElementById("sosModal").classList.remove("open"); }

  const openSosBtn = document.getElementById("openSosBtn");
  if (openSosBtn) openSosBtn.addEventListener("click", openSosModal);
  const sosClose = document.getElementById("sosClose");
  if (sosClose) sosClose.addEventListener("click", closeSosModal);
  const sosCancelBtn = document.getElementById("sosCancelBtn");
  if (sosCancelBtn) sosCancelBtn.addEventListener("click", closeSosModal);

  const sosGpsBtn = document.getElementById("sosGpsBtn");
  if (sosGpsBtn) {
    sosGpsBtn.addEventListener("click", () => {
      const st = document.getElementById("sosGpsStatus");
      if (!navigator.geolocation) {
        if (st) st.textContent = "GPS not supported in this browser — type landmark manually.";
        return;
      }
      if (st) st.textContent = "Locating…";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(5);
          const lon = pos.coords.longitude.toFixed(5);
          document.getElementById("sosLocation").value = `GPS: ${lat}, ${lon}`;
          if (st) st.textContent = `Coordinates captured (${lat}, ${lon}).`;
        },
        () => {
          if (st) st.textContent = "Location permission denied — please type street/landmark manually.";
        },
        { timeout: 6000 }
      );
    });
  }

  const sosSubmitBtn = document.getElementById("sosSubmitBtn");
  if (sosSubmitBtn) {
    sosSubmitBtn.addEventListener("click", () => {
      const loc = document.getElementById("sosLocation").value.trim();
      const contact = document.getElementById("sosContact").value.trim();
      if (!loc || !contact) {
        showToast("Please enter location and your phone/WhatsApp.");
        return;
      }
      const sh = getShelter(document.getElementById("sosShelter").value);
      readImageAsDataUrl(document.getElementById("sosPhoto"), (photoDataUrl) => {
        sosAlerts.unshift({
          id: "SOS-" + Date.now().toString().slice(-6),
          urgency: document.getElementById("sosUrgency").value,
          species: document.getElementById("sosSpecies").value,
          shelterId: sh.id,
          shelterName: sh.name,
          location: loc,
          note: document.getElementById("sosNote").value.trim(),
          contact,
          photoDataUrl: photoDataUrl || "",
          status: "Open",
          createdAt: new Date().toLocaleString(),
        });
        saveSosAlerts();
        recordDonorEvent({ type: "bio", petName: "Street Rescue SOS", amountRM: 0, note: `SOS alert sent to ${sh.name} (${loc})` });
        closeSosModal();
        document.getElementById("sosLocation").value = "";
        document.getElementById("sosNote").value = "";
        document.getElementById("sosContact").value = "";
        document.getElementById("sosPhoto").value = "";
        renderSosInbox();
        showToast(`🚨 SOS sent to ${sh.name}!${sh.phone ? " Hotline: " + sh.phone : ""}`);
      });
    });
  }
  renderSosInbox();

  // Share a specific pet (to split care cost with friends!) or share the whole website
  let activeShareUrl = "";
  let activeShareTitle = "";
  let activeShareText = "";

  async function copyShareText(msg, label) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(msg);
        showToast(label || "Copied share message & link!");
        return;
      } catch (_) {}
    }
    const ta = document.createElement("textarea");
    ta.value = msg;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast(label || "Copied share message & link!"); }
    catch (_) { showToast("Ready to share!"); }
    ta.remove();
  }

  function buildSharePoster(pet, minGift) {
    const canvas = document.getElementById("sharePosterCanvas");
    if (!canvas || typeof canvas.getContext !== "function") return;
    const ctx = canvas.getContext("2d");
    const W = 1080, H = 1080;

    // Warm sunlit cream-ivory studio poster background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#fdfaf3");
    bgGrad.addColorStop(1, "#f2ebe0");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle soft nature accent shapes
    ctx.fillStyle = "rgba(15, 110, 92, 0.06)";
    ctx.beginPath(); ctx.arc(980, 120, 260, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(100, 980, 220, 0, Math.PI * 2); ctx.fill();

    // Top brand header pill + Verified badge
    ctx.fillStyle = "#0f6e5c";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(56, 44, 380, 64, 32);
    else ctx.rect(56, 44, 380, 64);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 32px Inter, system-ui, sans-serif";
    ctx.fillText("PawPulse Care", 96, 87);

    ctx.fillStyle = "#fbf1d6";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(664, 44, 360, 64, 32);
    else ctx.rect(664, 44, 360, 64);
    ctx.fill();
    ctx.fillStyle = "#8c5d06";
    ctx.font = "800 25px Inter, system-ui, sans-serif";
    ctx.fillText("100% ESCROW VERIFIED", 698, 85);

    const drawTextOverlay = () => {
      // 3-pillar clean white impact tiles
      const pillars = pet
        ? [
            { top: fmt(pet.dailyCareRM / 2), sub: "1 Warm Meal" },
            { top: "FREE", sub: "Apply to Adopt" },
            { top: "100%", sub: "Escrow Safe" }
          ]
        : [
            { top: minGift + "+", sub: "Care From" },
            { top: "FREE", sub: "Adopt Rescues" },
            { top: "SOS", sub: "Street Rescue" }
          ];
      pillars.forEach((pl, idx) => {
        const px = 56 + idx * 328;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(px, 686, 312, 134, 24);
        else ctx.rect(px, 686, 312, 134);
        ctx.fill();
        ctx.strokeStyle = "#dfd7ca";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#0f6e5c";
        ctx.font = "800 42px Inter, system-ui, sans-serif";
        ctx.fillText(pl.top, px + 28, 752);
        ctx.fillStyle = "#5a6a64";
        ctx.font = "700 24px Inter, system-ui, sans-serif";
        ctx.fillText(pl.sub, px + 28, 796);
      });

      // Bold emerald CTA banner at bottom
      const ctaGrad = ctx.createLinearGradient(56, 850, 1024, 1024);
      ctaGrad.addColorStop(0, "#0b5244");
      ctaGrad.addColorStop(1, "#137a66");
      ctx.fillStyle = ctaGrad;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(56, 848, 968, 176, 30);
      else ctx.rect(56, 848, 968, 176);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 42px Inter, system-ui, sans-serif";
      const headline = pet ? `Help ${pet.name} Reach a Loving Home` : "Every Heartbeat Deserves a Safe Way Home";
      ctx.fillText(headline.slice(0, 40), 92, 922);

      ctx.fillStyle = "#f9df9d";
      ctx.font = "700 27px Inter, system-ui, sans-serif";
      ctx.fillText("Tap the Shared Link to Donate, Adopt Free, or Send Rescue SOS", 92, 980);
    };

    const drawPhotoScrim = () => {
      const scrim = ctx.createLinearGradient(0, 470, 0, 652);
      scrim.addColorStop(0, "rgba(15, 42, 35, 0)");
      scrim.addColorStop(1, "rgba(15, 42, 35, 0.78)");
      ctx.fillStyle = scrim;
      ctx.fillRect(56, 470, 968, 182);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 38px Inter, system-ui, sans-serif";
      ctx.fillText(pet ? `Meet ${pet.name} (${pet.species} • ${pet.ageMonths}m)` : "Verified Shelter Dogs & Cats Waiting for Love", 88, 618);
    };

    const drawPhotoInFrame = (imgEl) => {
      ctx.fillStyle = "#e6f2ed";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(56, 134, 968, 518, 32);
      else ctx.rect(56, 134, 968, 518);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(56, 134, 968, 518, 32);
      else ctx.rect(56, 134, 968, 518);
      ctx.clip();
      const scale = Math.max(968 / imgEl.width, 518 / imgEl.height);
      const dw = imgEl.width * scale;
      const dh = imgEl.height * scale;
      ctx.drawImage(imgEl, 56 + (968 - dw) / 2, 134 + (518 - dh) / 2, dw, dh);
      drawPhotoScrim();
      ctx.restore();
      drawTextOverlay();
    };

    const petPhotoSrc = pet && Array.isArray(pet.photos) && pet.photos.length
      ? pet.photos[0]
      : (pet && pet.photoDataUrl ? pet.photoDataUrl : "assets/beagle_puppy.png");

    if (typeof Image !== "undefined") {
      if (!pet) {
        // Multi-pet collage for whole-site advertising poster
        const uploadedPet = scoredPets.find((x) => (Array.isArray(x.photos) && x.photos.length) || x.photoDataUrl);
        const secondSrc = uploadedPet
          ? (Array.isArray(uploadedPet.photos) && uploadedPet.photos.length ? uploadedPet.photos[0] : uploadedPet.photoDataUrl)
          : "assets/beagle_puppy_woof.png";
        const img1 = new Image();
        const img2 = new Image();
        img1.crossOrigin = "anonymous";
        img2.crossOrigin = "anonymous";
        let loaded = 0;
        const renderDual = () => {
          loaded++;
          if (loaded < 2) return;
          const drawTile = (im, x, y, w, h) => {
            ctx.fillStyle = "#e6f2ed";
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, w, h, 28);
            else ctx.rect(x, y, w, h);
            ctx.fill();
            ctx.save();
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, w, h, 28);
            else ctx.rect(x, y, w, h);
            ctx.clip();
            const sc = Math.max(w / im.width, h / im.height);
            ctx.drawImage(im, x + (w - im.width * sc) / 2, y + (h - im.height * sc) / 2, im.width * sc, im.height * sc);
            ctx.restore();
          };
          drawTile(img1, 56, 134, 472, 518);
          drawTile(img2, 552, 134, 472, 518);
          drawPhotoScrim();
          drawTextOverlay();
        };
        img1.onload = renderDual;
        img2.onload = renderDual;
        img1.onerror = () => { drawTextOverlay(); };
        img2.onerror = () => { drawPhotoInFrame(img1); };
        img1.src = "assets/beagle_puppy.png";
        img2.src = secondSrc;
      } else {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => drawPhotoInFrame(img);
        img.onerror = () => {
          ctx.fillStyle = "rgba(255,255,255,0.14)";
          ctx.fillRect(64, 162, 952, 480);
          ctx.font = "180px sans-serif";
          ctx.fillText(pet.species === "Cat" ? "Cat" : "Dog", 390, 455);
          drawTextOverlay();
        };
        img.src = petPhotoSrc;
      }
    } else {
      drawTextOverlay();
    }
  }

  function downloadSharePoster(fileName) {
    const canvas = document.getElementById("sharePosterCanvas");
    if (!canvas || typeof canvas.toDataURL !== "function") return;
    const link = document.createElement("a");
    link.download = fileName || "pawpulse-care-ad.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function sharePetOrSite(pet) {
    const baseUrl = window.location.href.split("?")[0].split("#")[0];
    const url = pet ? `${baseUrl}?pet=${encodeURIComponent(pet.id)}` : baseUrl;
    const pu = pet ? (pet.bestPaidUnlock || pet.bestUnlock || { title: "Care Fund", costRM: 10 }) : null;
    const sh = pet ? getShelter(pet.shelterId) : null;
    const minMap = { USD: "$0.01", INR: "₹1", MYR: "RM 0.05", EUR: "€0.01", GBP: "£0.01", SGD: "S$0.01", CNY: "¥0.10" };
    const minGift = minMap[currentCurrency] || fmt(0.05);

    const adBody = pet
      ? [
          `🐾 *Meet ${pet.name}* (${pet.species} • ${pet.ageMonths}m) — Waiting at *${sh ? sh.name : "Verified Shelter"}* 💛`,
          `“${pet.description}”`,
          ``,
          `🍲 1 Warm Meal: *${fmt(pet.dailyCareRM / 2)}* | 🩺 ${pu.title}: *${fmt(pu.costRM)}*`,
          `🏡 Adopt *${pet.name}* for FREE • 🔒 100% Escrow-Protected`,
          ``,
          `👉 Help or Adopt ${pet.name} now:`,
          url
        ].join("\n")
      : [
          `🌿 *PawPulse Care* — Every Heartbeat Deserves a Safe Way Home! 🐾`,
          ``,
          `💛 Donate verified care starting from *${minGift}*`,
          `🏡 Apply to adopt rescued dogs & cats for *FREE*`,
          `🚨 Send an instant *Street Rescue SOS* to nearby shelters`,
          `🔒 100% Escrow-Protected — every gift directly heals forgotten pets!`,
          ``,
          `👉 Visit & help a pet today:`,
          url
        ].join("\n");

    const waSafeBody = pet
      ? [
          `*Meet ${pet.name}* (${pet.species}, ${pet.ageMonths}m) - Waiting at *${sh ? sh.name : "Verified Shelter"}*`,
          `"${pet.description}"`,
          ``,
          `- 1 Warm Meal: *${fmt(pet.dailyCareRM / 2)}* | ${pu.title}: *${fmt(pu.costRM)}*`,
          `- Adopt *${pet.name}* for FREE | 100% Escrow-Protected`,
          ``,
          `Help or Adopt ${pet.name} now:`,
          url
        ].join("\n")
      : [
          `*PawPulse Care* - Every Heartbeat Deserves a Safe Way Home!`,
          ``,
          `- Donate verified care starting from *${minGift}*`,
          `- Apply to adopt rescued dogs & cats for *FREE*`,
          `- Send an instant *Street Rescue SOS* to nearby shelters`,
          `- 100% Escrow-Protected - every gift heals forgotten pets!`,
          ``,
          `Visit & help a pet today:`,
          url
        ].join("\n");

    activeShareUrl = url;
    activeShareTitle = pet ? `Help ${pet.name} on PawPulse Care` : "PawPulse Care — Every Heartbeat Deserves a Safe Way Home";
    activeShareText = adBody;

    const modal = document.getElementById("shareModal");
    const preview = document.getElementById("sharePreviewText");
    const waBtn = document.getElementById("shareWhatsappBtn");
    const xBtn = document.getElementById("shareXBtn");
    const fbBtn = document.getElementById("shareFbBtn");
    const liBtn = document.getElementById("shareLiBtn");
    const tgBtn = document.getElementById("shareTgBtn");
    const nativeBtn = document.getElementById("shareNativeBtn");
    const titleEl = document.getElementById("shareModalTitle");
    if (titleEl) titleEl.textContent = pet ? `📣 Share ${pet.name} & Split Care` : "📣 Share & Create Social Post";
    if (preview) preview.value = adBody;
    if (waBtn) waBtn.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(waSafeBody)}`;
    const shortSocialText = pet
      ? `🐾 Meet ${pet.name} (${pet.species}) waiting at ${sh ? sh.name : "a verified shelter"}! Even ${fmt(pet.dailyCareRM / 2)} buys a warm meal, or adopt for FREE via 100% escrow-verified care 💛`
      : `🌿 PawPulse Care — Donate verified pet care from ${minGift}, adopt for FREE, or send a Street Rescue SOS! 100% escrow-protected 🐾`;
    if (xBtn) xBtn.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortSocialText)}&url=${encodeURIComponent(url)}`;
    if (fbBtn) fbBtn.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(shortSocialText)}`;
    if (liBtn) liBtn.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    if (tgBtn) tgBtn.href = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(adBody)}`;
    const canWebShare = (window.location.protocol === "https:" || window.location.protocol === "http:") && typeof navigator.share === "function";
    if (nativeBtn) nativeBtn.style.display = canWebShare ? "inline-flex" : "none";
    buildSharePoster(pet, minGift);
    if (modal) modal.classList.add("open");
  }

  const shareDownloadImgBtn = document.getElementById("shareDownloadImgBtn");
  if (shareDownloadImgBtn) {
    shareDownloadImgBtn.addEventListener("click", () => {
      downloadSharePoster("pawpulse-care-ad.png");
      showToast("Saved 1080×1080 Ad Poster PNG! Ready for WhatsApp, Instagram & Facebook.");
    });
  }
  const shareWaBtnEl = document.getElementById("shareWhatsappBtn");
  if (shareWaBtnEl) {
    shareWaBtnEl.addEventListener("click", async () => {
      try {
        const canvas = document.getElementById("sharePosterCanvas");
        if (canvas && typeof canvas.toBlob === "function" && navigator.clipboard && typeof window.ClipboardItem === "function") {
          const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
          if (blob) {
            await navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]);
            const tip = document.getElementById("shareTipBox");
            if (tip) tip.innerHTML = "✅ <strong>Ad Poster copied!</strong> Just press <strong>Ctrl+V</strong> (or Paste) in WhatsApp to attach the photo.";
            showToast("Opening WhatsApp! Ad Poster copied — press Ctrl+V to attach.");
          }
        }
      } catch (_) {}
    });
  }
  const shareIgBtn = document.getElementById("shareIgBtn");
  if (shareIgBtn) {
    shareIgBtn.addEventListener("click", () => {
      downloadSharePoster("pawpulse-instagram-ad.png");
      copyShareText(activeShareText, "Ad Poster saved & Instagram caption copied! Open Instagram to post.");
    });
  }

  const shareModal = document.getElementById("shareModal");
  const shareModalClose = document.getElementById("shareModalClose");
  if (shareModalClose && shareModal) {
    shareModalClose.addEventListener("click", () => shareModal.classList.remove("open"));
  }
  if (shareModal) {
    shareModal.addEventListener("click", (e) => {
      if (e.target === shareModal) shareModal.classList.remove("open");
    });
  }
  const shareCopyBtn = document.getElementById("shareCopyBtn");
  if (shareCopyBtn) {
    shareCopyBtn.addEventListener("click", () => {
      copyShareText(activeShareText, "Copied WhatsApp-ready ad & link!");
    });
  }
  const shareNativeBtn = document.getElementById("shareNativeBtn");
  if (shareNativeBtn) {
    shareNativeBtn.addEventListener("click", async () => {
      try {
        const canvas = document.getElementById("sharePosterCanvas");
        if (canvas && typeof canvas.toBlob === "function" && typeof File === "function") {
          const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
          if (blob) {
            const file = new File([blob], "pawpulse-care-ad.png", { type: "image/png" });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({ title: activeShareTitle, text: activeShareText, url: activeShareUrl, files: [file] });
              return;
            }
          }
        }
        await navigator.share({ title: activeShareTitle, text: activeShareText, url: activeShareUrl });
      } catch (_) {}
    });
  }

  const orgAdminBtn = document.getElementById("orgAdminBtn");
  if (orgAdminBtn) {
    orgAdminBtn.addEventListener("click", openTrustModal);
  }

  // Deep-link auto-open (?pet=PF-DEMO-01) so friends redirected from a shared link land straight on that exact pet!
  try {
    const params = new URLSearchParams(window.location.search);
    const sharedPetId = params.get("pet");
    if (sharedPetId) {
      const targetPet = scoredPets.find((p) => p.id === sharedPetId);
      if (targetPet) {
        goToTab("hub");
        openCheckout(targetPet);
        showToast(`Opened ${targetPet.name} from shared link — pitch in any amount!`);
      }
    }
  } catch (_) {}

  // ---- FULL-SCREEN MULTI-PHOTO ZOOM GALLERY LIGHTBOX ----
  let lbPhotos = [], lbIdx = 0, lbPet = null;
  const lbModal = document.getElementById("photoGalleryModal");

  function renderLightboxFrame() {
    if (!lbPhotos.length) return;
    document.getElementById("lbMainImg").src = lbPhotos[lbIdx];
    document.getElementById("lbCounter").textContent = `${lbIdx + 1} / ${lbPhotos.length}`;
    const prevBtn = document.getElementById("lbPrev");
    const nextBtn = document.getElementById("lbNext");
    if (prevBtn) prevBtn.style.display = lbPhotos.length > 1 ? "grid" : "none";
    if (nextBtn) nextBtn.style.display = lbPhotos.length > 1 ? "grid" : "none";
    document.getElementById("lbThumbs").innerHTML = lbPhotos.length > 1 ? lbPhotos.map((src, i) => `
      <img src="${src}" alt="Photo ${i + 1}" class="${i === lbIdx ? "active" : ""}" data-lb-idx="${i}" />`).join("") : "";
    document.querySelectorAll("[data-lb-idx]").forEach((img) => {
      img.addEventListener("click", () => { lbIdx = Number(img.dataset.lbIdx); renderLightboxFrame(); });
    });
  }

  function openPhotoGallery(pet, startIdx = 0) {
    const photos = Array.isArray(pet.photos) && pet.photos.length ? pet.photos : (pet.photoDataUrl ? [pet.photoDataUrl] : []);
    if (!photos.length || !lbModal) return;
    lbPet = pet;
    lbPhotos = photos;
    lbIdx = Math.max(0, Math.min(photos.length - 1, startIdx));
    document.getElementById("lbTitle").textContent = `${pet.name} — Photos (${photos.length})`;
    document.getElementById("lbSubtitle").textContent = `${pet.species} • ${pet.ageMonths} months${pet.location ? " • " + pet.location : ""}`;
    const act = document.getElementById("lbActions");
    if (pet.id) {
      const pu = pet.bestPaidUnlock || pet.bestUnlock;
      act.innerHTML = `
        <button type="button" class="btn btn-brand" id="lbAdoptBtn" style="flex:1;">🏡 Adopt ${pet.name} (Free)</button>
        ${pu ? `<button type="button" class="btn btn-primary" id="lbFundBtn" style="flex:1;">💛 Fund Care (${fmt(pu.costRM)}+)</button>` : ""}`;
      const ab = document.getElementById("lbAdoptBtn");
      const fb = document.getElementById("lbFundBtn");
      if (ab) ab.addEventListener("click", () => { lbModal.classList.remove("open"); openAdoptModal(pet); });
      if (fb) fb.addEventListener("click", () => { lbModal.classList.remove("open"); openCheckout(pet); });
    } else {
      act.innerHTML = "";
    }
    renderLightboxFrame();
    lbModal.classList.add("open");
  }

  const lbClose = document.getElementById("lbClose");
  if (lbClose && lbModal) lbClose.addEventListener("click", () => lbModal.classList.remove("open"));
  if (lbModal) lbModal.addEventListener("click", (e) => { if (e.target === lbModal) lbModal.classList.remove("open"); });
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");
  if (lbPrev) lbPrev.addEventListener("click", () => { if (lbPhotos.length > 1) { lbIdx = (lbIdx - 1 + lbPhotos.length) % lbPhotos.length; renderLightboxFrame(); } });
  if (lbNext) lbNext.addEventListener("click", () => { if (lbPhotos.length > 1) { lbIdx = (lbIdx + 1) % lbPhotos.length; renderLightboxFrame(); } });
  document.addEventListener("keydown", (e) => {
    if (!lbModal || !lbModal.classList.contains("open")) return;
    if (e.key === "Escape") lbModal.classList.remove("open");
    if (e.key === "ArrowLeft" && lbPhotos.length > 1) { lbIdx = (lbIdx - 1 + lbPhotos.length) % lbPhotos.length; renderLightboxFrame(); }
    if (e.key === "ArrowRight" && lbPhotos.length > 1) { lbIdx = (lbIdx + 1) % lbPhotos.length; renderLightboxFrame(); }
  });

  // Global live currency switcher (MYR / USD / INR / EUR / GBP / SGD)
  if (currencySelect) {
    currencySelect.addEventListener("change", () => {
      currentCurrency = currencySelect.value;
      try { localStorage.setItem(CURRENCY_KEY, currentCurrency); } catch (_) {}
      if (currencyAutoBadge) currencyAutoBadge.style.display = "none";
      refreshImpactWallet();
      refreshCurrencyCopy();
      try { renderPets(); } catch (e) { console.error("renderPets:", e); }
      runTwinMatch();

  // Lost Pet Photo Visual Matcher (100% client-side Canvas RGB/coat-signature comparison)
  let lostPetImgDataUrl = "";
  function extractImgSignature(dataUrl) {
    return new Promise((resolve) => {
      if (!dataUrl || typeof Image === "undefined") { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = 24; c.height = 24;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, 24, 24);
          const d = ctx.getImageData(0, 0, 24, 24).data;
          let r = 0, g = 0, b = 0, n = 0;
          const vec = [];
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 40) continue;
            r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
            if (i % 16 === 0) vec.push(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
          }
          if (!n) { resolve(null); return; }
          r /= n; g /= n; b /= n;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          let coat = "Mixed";
          if (lum < 0.25) coat = "Black";
          else if (lum > 0.78 && Math.max(r, g, b) - Math.min(r, g, b) < 35) coat = "White";
          else if (r > g + 15 && g > b + 10) coat = lum > 0.58 ? "Golden" : "Brown";
          else if (Math.abs(r - g) < 22 && Math.abs(g - b) < 22) coat = "Gray";
          resolve({ r, g, b, lum, coat, vec });
        } catch (_) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  async function runLostPetSearch() {
    const out = document.getElementById("lostPetResults");
    const speciesSel = document.getElementById("lostPetSpecies");
    if (!out) return;
    if (!lostPetImgDataUrl) {
      out.innerHTML = `<div class="notice" style="margin:0;">Please upload a photo of your lost pet first to scan shelter listings.</div>`;
      return;
    }
    const wantSpecies = speciesSel ? speciesSel.value : "Any";
    const userSig = await extractImgSignature(lostPetImgDataUrl);
    const metaEl = document.getElementById("lostPetScanMeta");
    if (metaEl && userSig) {
      metaEl.textContent = `Detected coat tone: ${userSig.coat} • Scanning ${scoredPets.length} listed pets…`;
    }
    const candidates = scoredPets.filter((p) => !adoptedPetIds.has(p.id) && (wantSpecies === "Any" || p.species === wantSpecies));
    const scored = [];
    for (const p of candidates) {
      let score = 52;
      const pPhoto = (Array.isArray(p.photos) && p.photos.length) ? p.photos[0] : p.photoDataUrl;
      if (userSig && pPhoto) {
        const pSig = await extractImgSignature(pPhoto);
        if (pSig) {
          const dist = Math.hypot(userSig.r - pSig.r, userSig.g - pSig.g, userSig.b - pSig.b) / 441.67;
          score = Math.round(Math.max(40, Math.min(98, (1 - dist) * 100)));
        }
      } else if (userSig) {
        const lbl = String(p.colorLabel || "").toLowerCase();
        if (lbl.includes(userSig.coat.toLowerCase())) score = 88;
        else if ((userSig.coat === "Golden" || userSig.coat === "Brown") && (lbl.includes("brown") || lbl.includes("gold") || lbl.includes("cream") || lbl.includes("cinnamon"))) score = 84;
        else if (userSig.coat === "Black" && lbl.includes("dark")) score = 82;
        else if (userSig.lum > 0.55 && (lbl.includes("white") || lbl.includes("cream") || lbl.includes("gold"))) score = 74;
        else score = 60;
      }
      scored.push({ pet: p, score });
    }
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 3);
    if (!top.length) {
      out.innerHTML = `<div class="notice" style="margin:0;">No ${wantSpecies} listings found right now. Try switching Species to "Any" or send a Rescue SOS alert!</div>`;
      return;
    }
    out.innerHTML = top.map(({ pet, score }) => {
      const sh = getShelter(pet.shelterId);
      const pPhoto = (Array.isArray(pet.photos) && pet.photos.length) ? pet.photos[0] : pet.photoDataUrl;
      const thumb = pPhoto
        ? `<img src="${pPhoto}" alt="${pet.name}" style="width:54px;height:54px;object-fit:cover;border-radius:10px;border:1px solid var(--border);flex-shrink:0;" />`
        : `<div style="width:54px;height:54px;border-radius:10px;background:var(--surface-alt);display:grid;place-items:center;font-size:1.5rem;flex-shrink:0;">${pet.emoji || (pet.species === "Cat" ? "🐈" : "🐕")}</div>`;
      return `
        <div style="display:flex;gap:10px;align-items:center;padding:10px;border-radius:12px;border:1px solid var(--border);background:var(--surface-alt);">
          ${thumb}
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong>${pet.name}</strong>
              <span class="pill pill-green">${score}% Visual Match</span>
            </div>
            <div style="font-size:0.76rem;color:var(--muted);margin-top:2px;">${pet.species} • ${pet.colorLabel || "Mixed"} • ${sh ? sh.name : "Verified Shelter"}</div>
            <div style="font-size:0.74rem;color:var(--brand-dark);font-weight:700;margin-top:2px;">📞 ${sh && sh.phone ? sh.phone : "Contact via Shelter Directory"}</div>
          </div>
          <button type="button" class="btn btn-soft" data-lost-view="${pet.id}" style="padding:7px 10px;font-size:0.76rem;flex-shrink:0;">View</button>
        </div>`;
    }).join("");
    out.querySelectorAll("[data-lost-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pet = scoredPets.find((x) => x.id === btn.dataset.lostView);
        if (pet) openCheckout(pet);
      });
    });
  }

  const lostInput = document.getElementById("lostPetPhotoInput");
  if (lostInput) {
    lostInput.addEventListener("change", () => {
      const f = lostInput.files && lostInput.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        lostPetImgDataUrl = String(reader.result || "");
        const wrap = document.getElementById("lostPetPreviewWrap");
        const imgEl = document.getElementById("lostPetPreviewImg");
        if (wrap) wrap.style.display = "flex";
        if (imgEl) imgEl.src = lostPetImgDataUrl;
        runLostPetSearch();
      };
      reader.readAsDataURL(f);
    });
  }
  const lostBtn = document.getElementById("lostPetSearchBtn");
  if (lostBtn) lostBtn.addEventListener("click", runLostPetSearch);
      renderSim();
      try { renderTrustTab(); } catch (e) { console.error("renderTrustTab:", e); }
      if (document.getElementById("checkoutModal").classList.contains("open") && ckPet) {
        openCheckout(ckPet);
      }
      const extra = (currentCurrency === "INR" || currentCurrency === "CNY") ? " (approx. FX preview; PayPal cross-border settles in USD)" : " (approx. FX preview)";
      showToast(`Switched display currency to ${currentCurrency}${extra}`);
    });
  }

  // Enchanting Gratitude Greeting Modal (on Donation & Adoption)
  function showGreetingModal(opts) {
    const gm = document.getElementById("greetingModal");
    if (!gm) return;
    const em = document.getElementById("greetingEmoji");
    const ti = document.getElementById("greetingTitle");
    const bo = document.getElementById("greetingBody");
    const pt = document.getElementById("greetingPointsPill");
    const rc = document.getElementById("greetingReceiptBtn");
    if (em) em.textContent = (opts && opts.emoji) || "💛🐾";
    if (ti) ti.textContent = (opts && opts.title) || "Thank You From All of Us!";
    if (bo) bo.innerHTML = (opts && opts.body) || "Your kindness just made a shelter pet's world safer and brighter.";
    if (pt) pt.textContent = `+${(opts && opts.points) || 50} PawPoints Earned!`;
    if (rc) rc.style.display = (opts && opts.showReceipt) ? "inline-flex" : "none";
    gm.classList.add("open");
    launchHeartBurst();
  }
  const gCloseBtn = document.getElementById("greetingCloseBtn");
  if (gCloseBtn) gCloseBtn.addEventListener("click", () => {
    const gm = document.getElementById("greetingModal");
    if (gm) gm.classList.remove("open");
  });
  const gRcBtn = document.getElementById("greetingReceiptBtn");
  if (gRcBtn) gRcBtn.addEventListener("click", () => downloadOfficialReceipt(lastReceiptData));
  const gShBtn = document.getElementById("greetingShareBtn");
  if (gShBtn) gShBtn.addEventListener("click", () => {
    const gm = document.getElementById("greetingModal");
    if (gm) gm.classList.remove("open");
    sharePetOrSite(ckPet || adPet || null);
  });

  // Privacy-First Gamification & Kindness Leaderboard (supports Anonymous Mode)
  const PAW_PTS_KEY = "pawpulse_points_v1";
  const PAW_ANON_KEY = "pawpulse_stay_anon_v1";
  const LB_KEY = "pawpulse_leaderboard_v1";
  let myProfilePts = { id: "U-" + Math.random().toString(36).slice(2, 7).toUpperCase(), name: "", anon: false, points: 0 };
  try {
    const savedPts = JSON.parse(localStorage.getItem(PAW_PTS_KEY) || "null");
    if (savedPts && typeof savedPts === "object") myProfilePts = { ...myProfilePts, ...savedPts };
  } catch (_) {}
  try {
    const savedAnon = localStorage.getItem(PAW_ANON_KEY);
    if (savedAnon === "1") myProfilePts.anon = true;
    else if (savedAnon === "0") myProfilePts.anon = false;
  } catch (_) {}
  if (!myProfilePts.name) myProfilePts.name = `Kind Guest #${myProfilePts.id.slice(-4)}`;
  try { localStorage.setItem(PAW_PTS_KEY, JSON.stringify(myProfilePts)); } catch (_) {}

  let leaderboardEntries = [
    { id: "SEED-1", name: "Aarav M.", points: 420, badge: "Rescue Legend" },
    { id: "SEED-2", name: "🕶️ Anonymous Guardian", points: 310, badge: "Care Guardian" },
    { id: "SEED-3", name: "Mei Ling T.", points: 185, badge: "Meal Hero" },
  ];
  try {
    const savedLb = JSON.parse(localStorage.getItem(LB_KEY) || "null");
    if (Array.isArray(savedLb) && savedLb.length) leaderboardEntries = savedLb;
  } catch (_) {}

  function getKindnessBadge(pts) {
    if (pts >= 400) return "🏆 Rescue Legend";
    if (pts >= 200) return "🌟 Care Guardian";
    if (pts >= 75) return "💛 Meal Hero";
    return "🐾 Kind Starter";
  }

  function renderLeaderboard() {
    const box = document.getElementById("leaderboardList");
    const badgeEl = document.getElementById("myPawPointsBadge");
    const anonEl = document.getElementById("lbAnonToggle");
    if (anonEl) anonEl.checked = !!myProfilePts.anon;
    if (badgeEl) {
      badgeEl.textContent = `🐾 Your PawPoints: ${myProfilePts.points} pts (${getKindnessBadge(myProfilePts.points)})`;
    }
    if (!box) return;
    const sorted = [...leaderboardEntries].sort((a, b) => (b.points || 0) - (a.points || 0)).slice(0, 8);
    box.innerHTML = sorted.map((row, idx) => {
      const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
      const isMe = row.id === myProfilePts.id;
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:10px;border:1px solid ${isMe ? "var(--brand)" : "var(--border)"};background:${isMe ? "var(--brand-soft)" : "var(--surface-alt)"};">
          <span style="font-weight:700;font-size:0.84rem;">${medal} ${escHtml(row.name)} ${isMe ? "<small style='color:var(--brand-dark);'>(You)</small>" : ""}</span>
          <span style="font-size:0.78rem;font-weight:700;color:var(--brand-dark);">${row.points} pts • ${escHtml(row.badge || getKindnessBadge(row.points))}</span>
        </div>`;
    }).join("");
  }

  function saveLeaderboardEntry() {
    const donorObj = (typeof currentDonor !== "undefined" && currentDonor) ? currentDonor : null;
    if (donorObj && donorObj.name) myProfilePts.name = donorObj.name;
    else if (!myProfilePts.name) myProfilePts.name = `Kind Guest #${myProfilePts.id.slice(-4)}`;
    const publicName = myProfilePts.anon ? "🕶️ Anonymous Guardian" : myProfilePts.name;
    const entry = { id: myProfilePts.id, name: publicName, points: myProfilePts.points, badge: getKindnessBadge(myProfilePts.points) };
    const idx = leaderboardEntries.findIndex((x) => x.id === myProfilePts.id);
    if (idx >= 0) leaderboardEntries[idx] = entry;
    else leaderboardEntries.push(entry);
    try { localStorage.setItem(PAW_PTS_KEY, JSON.stringify(myProfilePts)); } catch (_) {}
    try { localStorage.setItem(PAW_ANON_KEY, myProfilePts.anon ? "1" : "0"); } catch (_) {}
    try { localStorage.setItem(LB_KEY, JSON.stringify(leaderboardEntries)); } catch (_) {}
    cloudUpsert("lb:" + entry.id, "leaderboard", entry);
    renderLeaderboard();
  }

  function awardPawPoints(pts, reason) {
    myProfilePts.points = (Number(myProfilePts.points) || 0) + Number(pts || 0);
    saveLeaderboardEntry();
    if (reason) showToast(`+${pts} PawPoints earned (${reason})!`);
  }

  const lbAnonEl = document.getElementById("lbAnonToggle");
  if (lbAnonEl) {
    lbAnonEl.checked = !!myProfilePts.anon;
    lbAnonEl.addEventListener("change", () => {
      myProfilePts.anon = !!lbAnonEl.checked;
      try { localStorage.setItem(PAW_ANON_KEY, myProfilePts.anon ? "1" : "0"); } catch (_) {}
      saveLeaderboardEntry();
      showToast(myProfilePts.anon ? "🕶️ Anonymous Mode SAVED — your name stays hidden across refreshes!" : "Your name is now visible on the Kindness Leaderboard.");
    });
  }
  const navLbBtn = document.getElementById("navLeaderboardBtn");
  if (navLbBtn) {
    navLbBtn.addEventListener("click", () => {
      closeNavMenu();
      goToTab("leaderboard");
    });
  }
  const openLbTabBtn = document.getElementById("openLeaderboardTabBtn");
  if (openLbTabBtn) {
    openLbTabBtn.addEventListener("click", () => {
      goToTab("leaderboard");
    });
  }
  let miniGameTaps = 0;
  let miniGameClaimed = false;
  const miniFeedBtn = document.getElementById("miniGameFeedBtn");
  if (miniFeedBtn) {
    miniFeedBtn.addEventListener("click", () => {
      if (miniGameClaimed) {
        launchHeartBurst();
        celebrateMascot("Woof! You already claimed today's +25 treat bonus! 💛");
        return;
      }
      miniGameTaps = Math.min(5, miniGameTaps + 1);
      const cntEl = document.getElementById("miniGameCount");
      const barEl = document.getElementById("miniGameBar");
      const stEl = document.getElementById("miniGameStatus");
      if (cntEl) cntEl.textContent = String(miniGameTaps);
      if (barEl) barEl.style.width = `${(miniGameTaps / 5) * 100}%`;
      if (miniGameTaps >= 5) {
        miniGameClaimed = true;
        if (stEl) stEl.textContent = "✅ +25 PawPoints Claimed!";
        awardPawPoints(25, "Treat & Cheer Mini-Game");
        launchHeartBurst();
        celebrateMascot("Yay! Treats received! +25 PawPoints added! 🦴💛");
      } else {
        if (stEl) stEl.textContent = `${5 - miniGameTaps} more taps for +25 pts!`;
      }
    });
  }
  renderLeaderboard();

  // Real-time Supabase Cloud Sync (pulls live pets, shelters, raised goals, bills & adoptions across all devices)
  async function syncFromCloud() {
    if (typeof PawPulseCloud === "undefined" || !PawPulseCloud || typeof PawPulseCloud.fetchAll !== "function") return;
    const res = await PawPulseCloud.fetchAll();
    if (!res.ok || !Array.isArray(res.rows) || !res.rows.length) return;
    let changed = false;
    const cloudPets = [];
    for (const row of res.rows) {
      if (!row || !row.kind || !row.payload) continue;
      if (row.kind === "pet" && row.payload.id) {
        cloudPets.push(row.payload);
      } else if (row.kind === "shelter" && row.payload.id) {
        shelters[row.payload.id] = { ...(shelters[row.payload.id] || {}), ...row.payload };
        changed = true;
      } else if (row.kind === "pet_raised" && row.payload.petId) {
        const cur = getPetRaisedRM(row.payload.petId);
        const inc = Number(row.payload.amountRM) || 0;
        if (inc > cur) { petRaisedMap[row.payload.petId] = +inc.toFixed(2); changed = true; }
      } else if (row.kind === "pet_bill" && row.payload.petId) {
        petBillOverrides[row.payload.petId] = {
          customNeed: String(row.payload.customNeed || "").trim(),
          customCostRM: +Math.max(0, Number(row.payload.customCostRM) || 0).toFixed(2),
        };
        changed = true;
      } else if (row.kind === "adoptions" && Array.isArray(row.payload)) {
        const existingIds = new Set(adoptions.map((a) => a.id));
        for (const ad of row.payload) {
          if (ad && ad.id && !existingIds.has(ad.id)) { adoptions.push(ad); changed = true; }
        }
      } else if (row.kind === "leaderboard" && row.payload && row.payload.id) {
        const incEntry = { ...row.payload };
        if (incEntry.id === myProfilePts.id && myProfilePts.anon) {
          incEntry.name = "🕶️ Anonymous Guardian";
        }
        const idx = leaderboardEntries.findIndex((x) => x.id === incEntry.id);
        if (idx >= 0) leaderboardEntries[idx] = incEntry;
        else leaderboardEntries.push(incEntry);
        try { localStorage.setItem(LB_KEY, JSON.stringify(leaderboardEntries)); } catch (_) {}
        renderLeaderboard();
      }
    }
    if (cloudPets.length) {
      const byId = new Map(customPets.map((p) => [p.id, p]));
      for (const cp of cloudPets) {
        byId.set(cp.id, cp);
      }
      customPets = Array.from(byId.values());
      try { localStorage.setItem(CUSTOM_PETS_KEY, JSON.stringify(customPets)); } catch (_) {}
      changed = true;
    }
    if (changed) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(shelters)); } catch (_) {}
      try { localStorage.setItem(PET_RAISED_KEY, JSON.stringify(petRaisedMap)); } catch (_) {}
      try { localStorage.setItem(PET_BILLS_KEY, JSON.stringify(petBillOverrides)); } catch (_) {}
      rebuildScoredPets();
      try { renderPets(); } catch (_) {}
      try { renderPublicShelters(); } catch (_) {}
      try { refreshYouthList(); } catch (_) {}
    }
  }
  syncFromCloud();
  setInterval(syncFromCloud, 25000);

  // Interactive Game-Style Guided Tour
  (function initSiteTour() {
    const tourBtn = document.getElementById("siteTourBtn");
    const overlay = document.getElementById("tourOverlay");
    const spotlight = document.getElementById("tourSpotlight");
    const arrowEl = document.getElementById("tourArrow");
    const cardEl = document.getElementById("tourCard");
    const badgeEl = document.getElementById("tourStepBadge");
    const titleEl = document.getElementById("tourTitle");
    const bodyEl = document.getElementById("tourBody");
    const dotsEl = document.getElementById("tourDots");
    const prevBtn = document.getElementById("tourPrevBtn");
    const nextBtn = document.getElementById("tourNextBtn");
    const skipBtn = document.getElementById("tourSkipBtn");
    const closeBtn = document.getElementById("tourCloseBtn");
    if (!tourBtn || !overlay || !spotlight || !cardEl) return;

    const TOUR_STEPS = [
      {
        selector: "#navMenuBtn",
        title: "Menu & Auto-Detected Currency",
        body: "Open the Menu anytime for Night Mode, Share, Donor Sign-In, Trust Portal, and your local currency — automatically detected on-device with zero IP tracking."
      },
      {
        selector: "#heroSosBtn",
        title: "Emergency Street Rescue SOS",
        body: "Spotted an injured stray? Tap here to send an instant SOS alert with optional GPS and photo directly to verified local shelters."
      },
      {
        selector: "#heroFreeHelpBtn",
        title: "Help for FREE (No Money Needed)",
        body: "You can save lives without spending a cent — share pet stories, volunteer, foster, or create social kits to earn PawPoints."
      },
      {
        selector: "#heroDonorStats",
        title: "Live Shelter Impact & Judge View",
        body: "Track verified pets, adoptions, and our 25%+ fairness floor for vulnerable animals. Switch to Judge Tech View inside the Menu to inspect all 5 browser AI engines."
      },
      {
        selector: ".tabs",
        title: "6 Interactive Rescue Hubs",
        body: "Switch between the Rescue Unlock Hub, Lost Pet Photo Matcher, Free Social Kit, Verified Shelters, Judge Economics Simulator, and Kindness Leaderboard."
      },
      {
        selector: "#petGrid",
        tab: "hub",
        title: "AI-Prioritized Pet Cards",
        body: "Each card shows the pet's long-stay risk, highest-impact care goal, and 100% escrow-protected micro-donations starting from $0.01 / ₹1 — or apply to adopt for free!"
      },
      {
        selector: "#siteTourBtn",
        title: "You're All Set! 🐾",
        body: "Every action helps a shelter pet find a safe home faster. Tap this ? Guide button anytime if you want a quick refresher!"
      }
    ];

    let stepIdx = 0;
    let tourOpen = false;

    function positionTour() {
      if (!tourOpen) return;
      const step = TOUR_STEPS[stepIdx];
      const target = document.querySelector(step.selector);
      const pad = 8;
      let rect = { top: window.innerHeight * 0.35, left: window.innerWidth * 0.2, width: window.innerWidth * 0.6, height: 80 };
      if (target) {
        const r = target.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          rect = {
            top: Math.max(8, r.top - pad),
            left: Math.max(8, r.left - pad),
            width: Math.min(window.innerWidth - 16, r.width + pad * 2),
            height: Math.min(window.innerHeight - 16, r.height + pad * 2)
          };
        }
      }

      spotlight.style.top = rect.top + "px";
      spotlight.style.left = rect.left + "px";
      spotlight.style.width = rect.width + "px";
      spotlight.style.height = rect.height + "px";

      const cardW = Math.min(360, window.innerWidth - 24);
      const cardH = cardEl.offsetHeight || 200;
      const spaceBelow = window.innerHeight - (rect.top + rect.height);
      const placeBelow = spaceBelow >= cardH + 46 || rect.top < cardH + 46;

      let cardTop = placeBelow
        ? Math.min(window.innerHeight - cardH - 12, rect.top + rect.height + 38)
        : Math.max(12, rect.top - cardH - 38);
      let cardLeft = Math.max(12, Math.min(window.innerWidth - cardW - 12, rect.left + rect.width / 2 - cardW / 2));

      cardEl.style.top = cardTop + "px";
      cardEl.style.left = cardLeft + "px";

      if (arrowEl) {
        const targetCenterX = Math.max(24, Math.min(window.innerWidth - 24, rect.left + rect.width / 2));
        arrowEl.style.left = (targetCenterX - 18) + "px";
        if (placeBelow) {
          arrowEl.style.top = (rect.top + rect.height + 2) + "px";
          arrowEl.style.transform = "rotate(180deg)";
        } else {
          arrowEl.style.top = (rect.top - 36) + "px";
          arrowEl.style.transform = "rotate(0deg)";
        }
      }
    }

    function renderStep() {
      const step = TOUR_STEPS[stepIdx];
      if (step.tab) {
        const tabBtn = document.querySelector(`.tab-btn[data-tab="${step.tab}"]`);
        if (tabBtn && !tabBtn.classList.contains("active")) tabBtn.click();
      }
      badgeEl.textContent = `Step ${stepIdx + 1} of ${TOUR_STEPS.length}`;
      titleEl.textContent = step.title;
      bodyEl.textContent = step.body;
      prevBtn.disabled = stepIdx === 0;
      prevBtn.style.opacity = stepIdx === 0 ? "0.45" : "1";
      nextBtn.textContent = stepIdx === TOUR_STEPS.length - 1 ? "Finish 🎉" : "Next →";

      dotsEl.innerHTML = TOUR_STEPS.map((_, i) => `<span class="tour-dot${i === stepIdx ? " active" : ""}"></span>`).join("");

      const target = document.querySelector(step.selector);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      setTimeout(positionTour, 220);
      positionTour();
    }

    function openTour() {
      closeNavMenu();
      stepIdx = 0;
      tourOpen = true;
      overlay.hidden = false;
      overlay.setAttribute("aria-hidden", "false");
      renderStep();
    }

    function closeTour() {
      tourOpen = false;
      overlay.hidden = true;
      overlay.setAttribute("aria-hidden", "true");
    }

    tourBtn.addEventListener("click", openTour);
    closeBtn.addEventListener("click", closeTour);
    skipBtn.addEventListener("click", closeTour);
    prevBtn.addEventListener("click", () => {
      if (stepIdx > 0) { stepIdx -= 1; renderStep(); }
    });
    nextBtn.addEventListener("click", () => {
      if (stepIdx < TOUR_STEPS.length - 1) { stepIdx += 1; renderStep(); }
      else closeTour();
    });
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeTour();
    });
    window.addEventListener("resize", positionTour);
    window.addEventListener("scroll", positionTour, { passive: true });
    document.addEventListener("keydown", (e) => {
      if (!tourOpen) return;
      if (e.key === "Escape") closeTour();
      else if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        if (stepIdx < TOUR_STEPS.length - 1) { stepIdx += 1; renderStep(); }
        else closeTour();
      } else if (e.key === "ArrowLeft") {
        if (stepIdx > 0) { stepIdx -= 1; renderStep(); }
      }
    });
  })();
})();
