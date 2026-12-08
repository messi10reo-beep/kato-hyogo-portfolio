/* Portfolio site motion: particle figures, HUD, scroll reveals. Plain JS + GSAP ScrollTrigger. */
(() => {
  "use strict";
  // Always open at the top (the hero), even from a #chapter link or a restored scroll position.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  window.scrollTo(0, 0);
  addEventListener("pagehide", () => window.scrollTo(0, 0));
  const doc = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  if (!hasGsap) doc.classList.add("no-js");
  if (reduced) doc.classList.add("no-motion");

  /* ---------- particles ---------- */
  const cv = document.getElementById("dust");
  const ctx = cv.getContext("2d");
  const off = document.createElement("canvas");
  const octx = off.getContext("2d", { willReadFrequently: true });
  const P = { list: [], w: 0, h: 0, dpr: 1, bright: 0.25, brightTo: 1, key: "", mouse: { x: -9999, y: -9999 }, t: 0 };

  function makeParticles() {
    const n = innerWidth < 760 ? 1800 : 4200;
    P.list = Array.from({ length: n }, () => ({
      x: Math.random() * P.w, y: Math.random() * P.h, vx: 0, vy: 0,
      tx: Math.random() * P.w, ty: Math.random() * P.h, on: false,
      s: Math.random() * 1.1 + 0.7, a: Math.random() * 0.6 + 0.4,
      c: Math.random() < 0.12, ph: Math.random() * Math.PI * 2,
    }));
  }

  function resize() {
    P.dpr = Math.min(devicePixelRatio || 1, 2);
    P.w = innerWidth; P.h = innerHeight;
    cv.width = P.w * P.dpr; cv.height = P.h * P.dpr;
    ctx.setTransform(P.dpr, 0, 0, P.dpr, 0, 0);
    if (!P.list.length) makeParticles();
    if (P.key) { const k = P.key; P.key = ""; setShape(k.split("|")[0], k.split("|")[1]); }
  }

  function fontFor(kind, size) {
    if (kind === "mincho") return `900 ${size}px "Zen Old Mincho", serif`;
    return `900 ${size}px "Archivo", sans-serif`;
  }

  // Render text off-screen and return pixel positions that are inked.
  function samplePoints(text, kind) {
    const boxW = P.w * (P.w < 760 ? 0.86 : 0.74);
    const boxH = P.h * (text.length > 2 ? 0.36 : 0.6);
    off.width = Math.ceil(boxW); off.height = Math.ceil(boxH);
    octx.fontStretch = kind === "display" ? "expanded" : "normal";
    let size = boxH * 0.92;
    octx.font = fontFor(kind, size);
    const mw = octx.measureText(text).width;
    if (mw > boxW * 0.98) { size *= (boxW * 0.98) / mw; octx.font = fontFor(kind, size); }
    octx.clearRect(0, 0, off.width, off.height);
    octx.fillStyle = "#fff"; octx.textAlign = "center"; octx.textBaseline = "middle";
    octx.fillText(text, off.width / 2, off.height / 2 + size * 0.04);
    return collectInked(boxW, boxH);
  }

  function collectInked(boxW, boxH) {
    const data = octx.getImageData(0, 0, off.width, off.height).data;
    const pts = [];
    for (let y = 0; y < off.height; y += 2) {
      for (let x = 0; x < off.width; x += 2) {
        if (data[(y * off.width + x) * 4 + 3] > 128) pts.push([x, y]);
      }
    }
    const cx = P.w / 2 - boxW / 2;
    const cy = P.h * (P.w < 760 ? 0.36 : 0.4) - boxH / 2;
    return pts.map(([x, y]) => [x + cx, y + cy]);
  }

  function setShape(text, kind) {
    const key = `${text}|${kind}|${P.w}x${P.h}`;
    if (P.key === key) return;
    P.key = key;
    const pts = samplePoints(text, kind);
    for (let i = pts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
    const use = Math.min(pts.length, Math.floor(P.list.length * 0.9));
    P.list.forEach((p, i) => {
      p.on = i < use;
      if (p.on) { p.tx = pts[i][0] + (Math.random() - 0.5) * 1.5; p.ty = pts[i][1] + (Math.random() - 0.5) * 1.5; }
      else { p.tx = Math.random() * P.w; p.ty = Math.random() * P.h; }
      p.vx += (Math.random() - 0.5) * 14; p.vy += (Math.random() - 0.5) * 14;
    });
  }

  function stepParticle(p) {
    const k = p.on ? 0.018 : 0.004;
    const j = p.on ? 0.012 : 0.04;
    p.vx += (p.tx - p.x) * k + Math.cos(P.t * 0.6 + p.ph) * j;
    p.vy += (p.ty - p.y) * k + Math.sin(P.t * 0.7 + p.ph) * j;
    const dx = p.x - P.mouse.x, dy = p.y - P.mouse.y, d2 = dx * dx + dy * dy;
    if (d2 < 12000) { const f = (12000 - d2) / 12000 * 2.6; const d = Math.sqrt(d2) || 1; p.vx += dx / d * f; p.vy += dy / d * f; }
    p.vx *= 0.86; p.vy *= 0.86;
    p.x += p.vx; p.y += p.vy;
    if (!p.on && Math.abs(p.tx - p.x) < 4) { p.tx = Math.random() * P.w; p.ty = Math.random() * P.h; }
  }

  function draw() {
    P.t += 0.016;
    P.bright += (P.brightTo - P.bright) * 0.06;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(7,7,10,0.34)";
    ctx.fillRect(0, 0, P.w, P.h);
    ctx.globalCompositeOperation = "lighter";
    for (const p of P.list) {
      stepParticle(p);
      const a = (p.on ? P.bright : 0.18) * p.a * (0.75 + 0.25 * Math.sin(P.t * 3 + p.ph));
      ctx.fillStyle = p.c ? `rgba(224,122,82,${a})` : `rgba(242,240,233,${a})`;
      ctx.fillRect(p.x, p.y, p.s, p.s);
    }
    requestAnimationFrame(draw);
  }

  /* ---------- cursor, HUD ---------- */
  const cur = document.querySelector(".cursor");
  const cx = document.getElementById("cx"), cy = document.getElementById("cy");
  const C = { x: innerWidth / 2, y: innerHeight / 2, lx: innerWidth / 2, ly: innerHeight / 2 };
  const pad4 = (n) => String(Math.max(0, Math.round(n))).padStart(4, "0");

  function onMove(e) {
    C.x = e.clientX; C.y = e.clientY;
    P.mouse.x = e.clientX; P.mouse.y = e.clientY;
    cx.textContent = pad4(e.clientX); cy.textContent = pad4(e.clientY);
  }

  function cursorLoop() {
    C.lx += (C.x - C.lx) * 0.2; C.ly += (C.y - C.ly) * 0.2;
    cur.style.transform = `translate(${C.lx}px, ${C.ly}px)`;
    requestAnimationFrame(cursorLoop);
  }

  function bindHover() {
    document.querySelectorAll("a, button, video").forEach((el) => {
      el.addEventListener("mouseenter", () => cur.classList.add("big"));
      el.addEventListener("mouseleave", () => cur.classList.remove("big"));
    });
    document.querySelectorAll(".res").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });
  }

  // Smooth anchor jumps in JS: CSS smooth scrolling breaks ScrollTrigger measurements.
  function bindAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const el = document.querySelector(a.getAttribute("href"));
        if (!el) return;
        e.preventDefault();
        el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
      });
    });
  }

  function bindTilt() {
    document.querySelectorAll(".tilt").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -10;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 12;
        el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
      el.addEventListener("mouseleave", () => { el.style.transform = ""; });
    });
  }

  function bindMagnet() {
    document.querySelectorAll(".magnet").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.25, y = (e.clientY - r.top - r.height / 2) * 0.35;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener("mouseleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------- text effects ---------- */
  function splitChars(el, cls) {
    const text = el.textContent;
    el.textContent = "";
    for (const ch of text) {
      const s = document.createElement("span");
      s.className = cls; s.textContent = ch === " " ? "\u00a0" : ch;
      el.appendChild(s);
    }
    return el.querySelectorAll(`.${cls}`);
  }

  function scramble(el) {
    const final = el.dataset.text || el.textContent;
    el.dataset.text = final;
    const pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/—#";
    let f = 0;
    const total = 26;
    const tick = () => {
      el.textContent = [...final].map((c, i) => (c === " " || i < (f / total) * final.length ? c : pool[(Math.random() * pool.length) | 0])).join("");
      if (++f <= total) requestAnimationFrame(tick); else el.textContent = final;
    };
    tick();
  }

  function countUp(el) {
    const to = +el.dataset.to, from = el.dataset.from ? +el.dataset.from : 0;
    const o = { v: from };
    gsap.to(o, { v: to, duration: 1.6, ease: "power3.out", onUpdate: () => { el.textContent = Math.round(o.v); } });
  }

  /* ---------- scroll choreography ---------- */
  function setupStages() {
    const navLinks = document.querySelectorAll(".hud-nav a");
    const chOut = document.getElementById("cch");
    document.querySelectorAll(".stage").forEach((st) => {
      ScrollTrigger.create({
        trigger: st, start: "top 55%", end: "bottom 45%",
        onToggle: (self) => {
          if (!self.isActive) return;
          setShape(st.dataset.shape, st.dataset.font);
          P.brightTo = 1;
          markChapter(st.dataset.ch, navLinks, chOut);
        },
      });
    });
    document.querySelectorAll(".ch-body").forEach((b) => {
      ScrollTrigger.create({ trigger: b, start: "top 45%", end: "bottom 45%", onToggle: (s) => { if (s.isActive) { P.brightTo = 0.2; markChapter(b.dataset.ch, navLinks, chOut); } } });
    });
  }

  function markChapter(ch, navLinks, out) {
    out.textContent = ch || "00";
    navLinks.forEach((a) => a.classList.toggle("on", a.dataset.k === ch));
  }

  function setupReveals() {
    document.querySelectorAll(".split").forEach((el) => {
      const chars = splitChars(el, "ch");
      gsap.from(chars, { yPercent: 110, opacity: 0, rotate: 8, duration: 0.9, ease: "expo.out", stagger: 0.025,
        scrollTrigger: { trigger: el.closest(".stage") || el, start: "top 70%" } });
    });
    gsap.utils.toArray(".reveal").forEach((el) => {
      gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } });
    });
    gsap.utils.toArray(".clip").forEach((el) => {
      gsap.to(el, { clipPath: "inset(0 0 0% 0)", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 80%" } });
      gsap.fromTo(el.querySelector("img"), { scale: 1.25 }, { scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    });
    document.querySelectorAll(".scramble").forEach((el) => {
      ScrollTrigger.create({ trigger: el, start: "top 85%", onEnter: () => scramble(el) });
    });
  }

  function setupQuote() {
    const bq = document.querySelector(".quote blockquote");
    // Split per phrase so lines only break between phrases (Japanese-friendly wrapping).
    bq.querySelectorAll(".qp").forEach((qp) => splitChars(qp, "w"));
    const ws = bq.querySelectorAll(".w");
    gsap.to(ws, { opacity: 1, stagger: 0.04, ease: "none", scrollTrigger: { trigger: bq, start: "top 80%", end: "bottom 45%", scrub: true } });
  }

  function setupCounters() {
    document.querySelectorAll(".count").forEach((el) => {
      ScrollTrigger.create({ trigger: el, start: "top 85%", once: true, onEnter: () => countUp(el) });
    });
    gsap.utils.toArray(".bar i").forEach((el, i) => {
      gsap.to(el, { scaleY: 1, duration: 1.4, delay: i * 0.15, ease: "expo.out", scrollTrigger: { trigger: ".bars", start: "top 80%" } });
    });
  }

  function setupMarquee() {
    const mq = document.querySelector(".mq-in");
    const loop = gsap.to(mq, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
    ScrollTrigger.create({
      onUpdate: (s) => {
        const v = Math.min(Math.abs(s.getVelocity()) / 400, 6);
        gsap.to(loop, { timeScale: (s.direction < 0 ? -1 : 1) * (1 + v), duration: 0.3, overwrite: true });
      },
    });
  }

  // Desktop: phones fly in while entering, then the row pins and each step is spotlit in turn.
  function setupPhones() {
    ScrollTrigger.matchMedia({
      "(min-width: 901px)": () => {
        const phs = gsap.utils.toArray(".ph");
        gsap.from(phs, { y: 260, rotateX: 38, rotateZ: (i) => (i - 1.5) * 6, opacity: 0, stagger: 0.12, ease: "power3.out", transformPerspective: 900,
          scrollTrigger: { trigger: ".phones-wrap", start: "top 95%", end: "top 30%", scrub: 0.7 } });
        const tl = gsap.timeline({ scrollTrigger: { trigger: ".phones-wrap", start: "top 12%", end: "+=140%", pin: true, scrub: 0.5 } });
        phs.forEach((ph, i) => {
          tl.to(phs, { opacity: (j) => (j === i ? 1 : 0.28), scale: (j) => (j === i ? 1.07 : 0.95), duration: 0.6 }, i ? "+=0.4" : 0);
        });
        tl.to(phs, { opacity: 1, scale: 1, duration: 0.6 }, "+=0.4");
      },
    });
  }

  function setupProgress() {
    const bar = document.getElementById("prog");
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => { bar.style.transform = `scaleX(${s.progress})`; } });
  }

  /* ---------- boot ---------- */
  function runLoader(done) {
    const out = document.getElementById("ldn");
    const t0 = performance.now();
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    let ready = false;
    fontsReady.then(() => { ready = true; });
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / 1300);
      const shown = ready ? p : Math.min(p, 0.9);
      out.textContent = String(Math.round(shown * 100)).padStart(3, "0");
      if (shown >= 1) done(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  async function boot() {
    resize();
    addEventListener("resize", () => { resize(); if (hasGsap) ScrollTrigger.refresh(); });
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerleave", () => { P.mouse.x = -9999; P.mouse.y = -9999; });
    requestAnimationFrame(draw);
    cursorLoop();
    bindHover(); bindTilt(); bindMagnet(); bindAnchors();
    if (document.fonts) {
      await Promise.all([document.fonts.load('900 100px "Zen Old Mincho"', "加藤彪吾38"), document.fonts.load('900 100px "Archivo"', "AI86@")]).catch(() => {});
    }
    runLoader(start);
  }

  // Without GSAP or with reduced motion: show final numbers and still switch figures per chapter.
  function staticFallback() {
    document.querySelectorAll(".count").forEach((el) => { el.textContent = el.dataset.to; });
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setShape(e.target.dataset.shape, e.target.dataset.font); });
    }, { threshold: 0.5 });
    document.querySelectorAll(".stage").forEach((st) => io.observe(st));
  }

  function start() {
    document.body.classList.remove("is-loading");
    setShape("加藤彪吾", "mincho");
    P.brightTo = 1;
    if (!hasGsap || reduced) { staticFallback(); return; }
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.clearScrollMemory("manual"); // keep opening at the hero on reload
    setupPhones(); // pin first so later triggers include its spacing
    setupReveals(); setupQuote(); setupCounters(); setupMarquee(); setupStages(); setupProgress();
    ScrollTrigger.refresh();
    addEventListener("load", () => ScrollTrigger.refresh());
  }

  boot();
})();
