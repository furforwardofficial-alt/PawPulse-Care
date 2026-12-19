/**
 * PawPulse Care — 1-Line Drop-In Shelter Embed Widget ($0 Server Cost)
 * Usage on any shelter webpage:
 *   <script src="https://YOUR-SITE/embed/furforward-widget.js" data-shelter="spca-selangor" data-target="https://YOUR-SITE/"></script>
 */
(function () {
  const script = document.currentScript;
  const shelter = (script && script.dataset && script.dataset.shelter) || "local-shelter";
  const target = (script && script.dataset && script.dataset.target) || "index.html";

  const root = document.createElement("div");
  root.id = "furforward-embed-widget";
  root.style.cssText = [
    "position:fixed",
    "bottom:18px",
    "right:18px",
    "z-index:99999",
    "font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif",
    "max-width:290px",
    "background:#0f6e5c",
    "color:#fff",
    "border-radius:16px",
    "padding:14px 16px",
    "box-shadow:0 12px 32px rgba(15,110,92,0.35)",
    "border:1px solid rgba(255,255,255,0.2)"
  ].join(";");

  root.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <strong style="font-size:13px;letter-spacing:-0.01em;">🐾 PawPulse Care</strong>
      <button id="ff-close-btn" aria-label="Close" style="background:none;border:none;color:rgba(255,255,255,0.8);font-size:16px;cursor:pointer;line-height:1;">×</button>
    </div>
    <p style="margin:0 0 10px;font-size:12px;line-height:1.4;opacity:0.92;">
      Help <strong>${shelter}</strong> unlock faster adoptions — fund a high-ROI vaccine, match a Shelter Twin, or spend 30s improving a pet bio (RM 0 cash needed).
    </p>
    <a href="${target}" target="_blank" rel="noopener" style="display:block;text-align:center;background:#e45d3c;color:#fff;text-decoration:none;font-weight:700;font-size:12px;padding:8px 12px;border-radius:10px;">
      Launch Rescue Unlock Hub →
    </a>
    <div style="margin-top:6px;font-size:10px;opacity:0.75;text-align:center;">
      $0/1K inference • Runs 100% in browser
    </div>
  `;

  document.body.appendChild(root);
  const close = root.querySelector("#ff-close-btn");
  if (close) close.addEventListener("click", () => root.remove());
})();
