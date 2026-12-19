/**
 * PawPulse Care — Compact Lifelike 360° Procedural 3D Puppy (Zero External Deps)
 * Sized cleanly (92px) so it never crowds the UI.
 * Drag to rotate 360°; short tap/click opens Kopi AI Helper.
 * For cinema-grade photorealistic fur, drop a .glb mesh into assets/dog.glb.
 */
(function () {
  const canvas = document.getElementById("puppy3dCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = 92, H = 92;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + "px";
  canvas.style.height = H + "px";
  ctx.scale(dpr, dpr);

  let yaw = 0.28;
  let pitch = -0.06;
  let targetYaw = 0.28;
  let targetPitch = -0.06;
  let dragging = false;
  let dragMoved = false;
  let lastX = 0, lastY = 0;
  let lastInteract = 0;
  let happyUntil = 0;

  window.setPuppy3DHappy = function (ms) {
    happyUntil = Math.max(happyUntil, performance.now() + (ms || 5500));
  };

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    dragMoved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    lastInteract = performance.now();
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
    targetYaw += dx * 0.02;
    targetPitch = Math.max(-0.65, Math.min(0.55, targetPitch + dy * 0.015));
    lastX = e.clientX;
    lastY = e.clientY;
    lastInteract = performance.now();
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    lastInteract = performance.now();
    if (dragMoved) {
      window.__suppressPuppyClick = true;
      setTimeout(() => { window.__suppressPuppyClick = false; }, 120);
    }
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  function rot(x, y, z, cy, sy, cp, sp) {
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    return { x: x1, y: y * cp - z1 * sp, z: y * sp + z1 * cp };
  }

  function shade(rgb, amt) {
    return `rgb(${Math.max(0, Math.min(255, Math.round(rgb[0] * amt)))},${Math.max(0, Math.min(255, Math.round(rgb[1] * amt)))},${Math.max(0, Math.min(255, Math.round(rgb[2] * amt)))})`;
  }

  const L = { x: -0.45, y: -0.62, z: 0.64 };

  function pushPart(part, cy, sy, cp, sp, fov, camDist, list) {
    const p = rot(part.x, part.y, part.z, cy, sy, cp, sp);
    const depth = camDist + p.z;
    if (depth <= 10) return;
    const sc = fov / depth;
    const sx = W * 0.5 + p.x * sc;
    const syScreen = H * 0.56 + p.y * sc;
    const rx = Math.max(0.7, part.rx * sc);
    const ry = Math.max(0.7, part.ry * sc);
    list.push({
      z: p.z,
      draw() {
        ctx.save();
        ctx.translate(sx, syScreen);
        if (part.rot) ctx.rotate(part.rot);
        const grad = ctx.createRadialGradient(
          L.x * rx * 0.42, L.y * ry * 0.42, Math.max(0.4, Math.min(rx, ry) * 0.1),
          0, 0, Math.max(rx, ry)
        );
        if (part.glossy) {
          grad.addColorStop(0, part.hi || "#ffffff");
          grad.addColorStop(0.26, shade(part.rgb, 1.05));
          grad.addColorStop(1, shade(part.rgb, 0.35));
        } else {
          grad.addColorStop(0, shade(part.rgb, 1.22));
          grad.addColorStop(0.6, shade(part.rgb, 0.94));
          grad.addColorStop(1, shade(part.rgb, 0.58));
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        if (part.stroke) {
          ctx.strokeStyle = part.stroke;
          ctx.lineWidth = part.lw || 0.7;
          ctx.stroke();
        }
        ctx.restore();
      },
    });
  }

  // Lifelike golden-retriever coat palette
  const FUR = [212, 162, 92];
  const FUR_LIGHT = [238, 206, 152];
  const FUR_DARK = [166, 114, 52];
  const EAR = [142, 88, 36];
  const IRIS = [66, 40, 22];
  const NOSE = [28, 24, 22];
  const PAD = [78, 56, 46];
  const TEAL = [14, 118, 98];
  const TAG = [236, 190, 62];
  const TEAR = [110, 194, 255];
  const TONGUE = [232, 118, 128];

  function render(now) {
    const t = now * 0.001;
    const isHappy = now < happyUntil;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!dragging && !reduced && now - lastInteract > 2200) {
      targetYaw = Math.sin(t * 0.55) * 0.48;
      targetPitch = -0.05 + Math.sin(t * 0.38) * 0.05;
    }

    yaw += (targetYaw - yaw) * 0.12;
    pitch += (targetPitch - pitch) * 0.12;

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    const breathe = reduced ? 0 : Math.sin(t * 2.2) * 0.55;
    const hop = isHappy && !reduced ? -Math.abs(Math.sin(t * 8.2)) * 4.5 : 0;
    const headTilt = reduced ? 0 : Math.sin(t * 1.1) * 0.08;
    const blink = !reduced && (t % 4.1 > 3.94);
    const tailWag = reduced ? 0 : Math.sin(t * (isHappy ? 12 : 2.8)) * (isHappy ? 7.5 : 2.6);
    const earSwing = reduced ? 0 : Math.sin(t * (isHappy ? 9 : 1.9)) * (isHappy ? 1.6 : 0.7);

    ctx.clearRect(0, 0, W, H);

    // Subtle ground contact shadow
    const shScale = isHappy ? 0.8 : 1.0;
    const shGrad = ctx.createRadialGradient(W * 0.5, 78, 2, W * 0.5, 78, 26 * shScale);
    shGrad.addColorStop(0, "rgba(27,42,38,0.26)");
    shGrad.addColorStop(1, "rgba(27,42,38,0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 78, 26 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const parts = [
      // Seated torso: ribcage + chest + tapered waist + haunches
      { x: 0, y: 12 + hop + breathe * 0.4, z: -2, rx: 12.5, ry: 12 + breathe * 0.3, rgb: FUR },
      { x: 0, y: 11 + hop + breathe * 0.4, z: 7.5, rx: 8.5, ry: 9.5, rgb: FUR_LIGHT },
      { x: 0, y: 16 + hop, z: -10, rx: 13.5, ry: 11, rgb: FUR_DARK },

      // Hind legs seated
      { x: -10.5, y: 19 + hop, z: -8, rx: 6.2, ry: 8.5, rgb: FUR_DARK },
      { x: 10.5, y: 19 + hop, z: -8, rx: 6.2, ry: 8.5, rgb: FUR_DARK },
      { x: -9.5, y: 24.5 + hop, z: -1, rx: 4.5, ry: 3.1, rgb: FUR },
      { x: 9.5, y: 24.5 + hop, z: -1, rx: 4.5, ry: 3.1, rgb: FUR },

      // Front forelegs + detailed paws
      { x: -6.2, y: 18 + hop, z: 8, rx: 4.1, ry: 7.5, rgb: FUR },
      { x: 6.2, y: 18 + hop, z: 8, rx: 4.1, ry: 7.5, rgb: FUR },
      { x: -6.4, y: 24.8 + hop, z: 10.5, rx: 4.3, ry: 2.9, rgb: FUR_LIGHT },
      { x: 6.4, y: 24.8 + hop, z: 10.5, rx: 4.3, ry: 2.9, rgb: FUR_LIGHT },
      { x: -7.7, y: 25.5 + hop, z: 12.8, rx: 1.4, ry: 1.5, rgb: PAD },
      { x: -5.1, y: 25.5 + hop, z: 12.8, rx: 1.4, ry: 1.5, rgb: PAD },
      { x: 5.1, y: 25.5 + hop, z: 12.8, rx: 1.4, ry: 1.5, rgb: PAD },
      { x: 7.7, y: 25.5 + hop, z: 12.8, rx: 1.4, ry: 1.5, rgb: PAD },

      // Multi-segment tapered 3D wagging tail
      { x: tailWag * 0.25, y: 13 + hop, z: -21, rx: 4.0, ry: 3.8, rgb: EAR },
      { x: tailWag * 0.55, y: 7 + hop, z: -25.5, rx: 3.6, ry: 4.2, rgb: FUR },
      { x: tailWag * 0.85, y: 1 + hop, z: -27, rx: 3.2, ry: 3.9, rgb: FUR_LIGHT },
      { x: tailWag * 1.12, y: -4.2 + hop, z: -26.5, rx: 2.4, ry: 3.1, rgb: FUR_LIGHT },

      // Neck & teal collar + gold ID tag
      { x: 0, y: 1.5 + hop, z: 2.5, rx: 8.8, ry: 5.2, rgb: FUR },
      { x: 0, y: 3.2 + hop, z: 5, rx: 9.8, ry: 2.9, rgb: TEAL, glossy: true, hi: "#5ee7c9" },
      { x: 0, y: 3.0 + hop, z: -4.2, rx: 9.5, ry: 2.8, rgb: TEAL },
      { x: 0, y: 6.8 + hop, z: 12.5, rx: 2.8, ry: 2.8, rgb: TAG, glossy: true, hi: "#fff8d4" },

      // Anatomically proportioned head (cranium + back skull + cheek ruffs)
      { x: 0, y: -9.5 + hop + breathe * 0.4, z: 3, rx: 12.8, ry: 11.8, rgb: FUR, rot: headTilt },
      { x: 0, y: -10 + hop, z: -6.5, rx: 10.6, ry: 10, rgb: FUR_DARK },
      { x: -8.5, y: -5.5 + hop, z: 6.5, rx: 6.2, ry: 5.5, rgb: FUR_LIGHT },
      { x: 8.5, y: -5.5 + hop, z: 6.5, rx: 6.2, ry: 5.5, rgb: FUR_LIGHT },

      // Floppy retriever ears (3 soft segments each)
      { x: -12.6, y: -10 + hop + earSwing * 0.4, z: 1.5, rx: 4.5, ry: 6.5, rgb: EAR, rot: 0.22 },
      { x: -14.2, y: -3.2 + hop + earSwing * 0.8, z: 0.5, rx: 4.4, ry: 6.0, rgb: EAR, rot: 0.26 },
      { x: -14.6, y: 2.2 + hop + earSwing, z: -0.5, rx: 3.4, ry: 3.6, rgb: FUR_DARK, rot: 0.2 },

      { x: 12.6, y: -10 + hop + earSwing * 0.4, z: 1.5, rx: 4.5, ry: 6.5, rgb: EAR, rot: -0.22 },
      { x: 14.2, y: -3.2 + hop + earSwing * 0.8, z: 0.5, rx: 4.4, ry: 6.0, rgb: EAR, rot: -0.26 },
      { x: 14.6, y: 2.2 + hop + earSwing, z: -0.5, rx: 3.4, ry: 3.6, rgb: FUR_DARK, rot: -0.2 },

      // Elongated realistic muzzle bridge + lower jaw
      { x: 0, y: -5.8 + hop + breathe * 0.4, z: 14.5, rx: 6.4, ry: 4.9, rgb: FUR_LIGHT },
      { x: 0, y: -5.2 + hop + breathe * 0.4, z: 19.2, rx: 5.2, ry: 4.1, rgb: FUR_LIGHT },
      { x: 0, y: -1.8 + hop + breathe * 0.4, z: 17.5, rx: 4.0, ry: 2.2, rgb: FUR },

      // Glossy sculpted wet nose
      { x: 0, y: -6.4 + hop + breathe * 0.4, z: 23.8, rx: 3.2, ry: 2.2, rgb: NOSE, glossy: true, hi: "#8c827d" },

      // Soft emotional eyebrows (tilted slightly inward for hopeful expression!)
      { x: -5.6, y: -14.8 + hop + breathe * 0.4, z: 13.8, rx: 3.0, ry: 1.1, rgb: FUR_DARK, rot: -0.26 },
      { x: 5.6, y: -14.8 + hop + breathe * 0.4, z: 13.8, rx: 3.0, ry: 1.1, rgb: FUR_DARK, rot: 0.26 },

      // Expressive dark-brown eyes with soft specular glint
      { x: -5.6, y: -11.0 + hop + breathe * 0.4, z: 13.8, rx: 2.7, ry: blink ? 0.4 : 2.9, rgb: IRIS, glossy: true },
      { x: 5.6, y: -11.0 + hop + breathe * 0.4, z: 13.8, rx: 2.7, ry: blink ? 0.4 : 2.9, rgb: IRIS, glossy: true },
    ];

    if (!isHappy) {
      const drip = reduced ? 0 : (t * 4.5) % 4.5;
      parts.push({ x: -7.5, y: -7.8 + hop + drip * 0.65, z: 15.2, rx: 0.95, ry: 1.45, rgb: TEAR, glossy: true });
    } else {
      parts.push({ x: 0, y: -1.0 + hop, z: 21.6, rx: 2.2, ry: 2.8, rgb: TONGUE, glossy: true, hi: "#ffd4da" });
    }

    const fov = 245;
    const camDist = 104;
    const drawList = [];
    parts.forEach((pt) => pushPart(pt, cy, sy, cp, sp, fov, camDist, drawList));
    drawList.sort((a, b) => a.z - b.z);
    drawList.forEach((d) => d.draw());

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
