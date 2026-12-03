// Scroll-story engine for the landing page.
// Plain DOM code: started from a React useEffect, returns a cleanup function.
import { pixelSvg } from "../pixel-icons";

type Pose = { x: number; y: number; r: number; s: number; o: number };

const HEADLINE = "Sarkari Saathi";
const HERO_ICONS = ["plane", "phone", "passport", "wheat", "hospital", "rupee", "house"];

const CARDS = [
  { id: "passport", hi: "पासपोर्ट", en: "Passport", icon: "passport", bg: "#C9D6E3", tag: "Step-by-step" },
  { id: "pm-kisan", hi: "पीएम किसान", en: "PM-Kisan", icon: "wheat", bg: "#D5E3C9", tag: "Eligibility" },
  { id: "ayushman", hi: "आयुष्मान भारत", en: "Ayushman Bharat", icon: "hospital", bg: "#F1D3C2", tag: "Health" },
  { id: "ration-card", hi: "राशन कार्ड", en: "Ration Card", icon: "house", bg: "#EBD9B4", tag: "Documents" },
  { id: "income-certificate", hi: "आय प्रमाण पत्र", en: "Income Certificate", icon: "document", bg: "#D9D3E6", tag: "Nearest CSC" },
  { id: "pension", hi: "वृद्धावस्था पेंशन", en: "Old-age Pension", icon: "rupee", bg: "#CFE4EC", tag: "Official fee" },
  { id: "scholarship", hi: "छात्रवृत्ति", en: "Scholarship", icon: "cap", bg: "#E6D3DA", tag: "Students" },
  { id: "ujjwala", hi: "उज्ज्वला", en: "Ujjwala", icon: "flame", bg: "#F3D9B9", tag: "Eligibility" },
  { id: "pm-awas", hi: "पीएम आवास", en: "PM Awas", icon: "house", bg: "#D6DDE9", tag: "Step-by-step" },
  { id: "jan-dhan", hi: "जन धन", en: "Jan Dhan", icon: "bank", bg: "#DCE6D3", tag: "Documents" },
  { id: "kisan-credit-card", hi: "किसान क्रेडिट कार्ड", en: "Kisan Credit Card", icon: "rupee", bg: "#EFE0C7", tag: "Farmers" },
  { id: "birth-certificate", hi: "जन्म प्रमाण पत्र", en: "Birth Certificate", icon: "document", bg: "#E3D7EC", tag: "Nearest CSC" },
];

// ---------- math helpers ----------
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const eInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eOut = (t: number) => 1 - Math.pow(1 - t, 3);
const backOut = (t: number, s = 1.15) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
const follow = (w: number, dt: number) => 1 - Math.pow(1 - w, dt / 16.67);

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const bx = (t: number) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const by = (t: number) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) {
      t = (lo + hi) / 2;
      if (bx(t) < x) lo = t; else hi = t;
    }
    return by(t);
  };
}
const eGlide = cubicBezier(0.25, 0.75, 0.2, 1);
const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), r: lerp(a.r, b.r, t), s: lerp(a.s, b.s, t), o: lerp(a.o, b.o, t),
});

export function startLanding(root: HTMLElement, opts: { skipIntro?: boolean } = {}): () => void {
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const story = $("#story");
  const manifesto = $("#manifesto");
  const holder = $(".hl");
  const heroSub = $(".hero-sub");
  const plane = $(".plane");
  const cardsLayer = $(".cards");
  const processEl = $(".process");
  const sky = $(".sky");
  const skyBg = $(".sky-bg");
  const phoneWrap = $(".phone-wrap");
  const phone = $(".phone");
  const blackout = $(".blackout");
  const track = $(".track");
  const skyWordBoxes = Array.from(root.querySelectorAll<HTMLElement>(".skyw"));

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const instant = reduced || !!opts.skipIntro;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  let W = 0, H = 0, mob = false, n = 1, u = 1, hfs = 0, ic = 0, cw = 0, navH = 0;
  let disposed = false;
  const timers: number[] = [];
  const later = (s: number, fn: () => void) => timers.push(window.setTimeout(fn, s * 1000));

  // ---------- sizing ----------
  function measure() {
    W = window.innerWidth;
    H = window.innerHeight;
    mob = W < 820 && W < H * 1.1;
    u = Math.min(W / 1440, H / 800);
    n = mob ? Math.min(1, W / 560) : clamp(W / 1440, 0.62, 1.25);
    hfs = mob ? Math.min(W * 0.12, H * 0.09) : Math.min(W * 0.074, H * 0.135);
    ic = hfs * 0.62;
    const pfs = mob ? Math.min(W * 0.085, 40) : Math.min(W * 0.0335, H * 0.062);
    const sfs = mob ? Math.min(W * 0.09, 44) : Math.min(W * 0.042, H * 0.078);
    const mfs = mob ? Math.min(W * 0.11, H * 0.075) : Math.min(W * 0.05, H * 0.1);
    const phw = mob ? Math.min(W * 0.42, H * 0.24) : Math.min(W * 0.13, H * 0.25);
    cw = mob ? Math.min(W * 0.3, H * 0.2) : Math.min(W / 1440, H / 780) * 218;
    navH = 86 * n;
    const s = root.style;
    s.setProperty("--u", String(u));
    s.setProperty("--n", String(n));
    s.setProperty("--hfs", hfs + "px");
    s.setProperty("--ic", ic + "px");
    s.setProperty("--pfs", pfs + "px");
    s.setProperty("--sfs", sfs + "px");
    s.setProperty("--mfs", mfs + "px");
    s.setProperty("--phw", phw + "px");
    s.setProperty("--cw", String(cw));
    root.classList.toggle("is-mob", mob);
  }

  // ---------- hero headline ----------
  const chars = HEADLINE.split("");
  const letterCount = chars.filter((c) => c !== " ").length; // 13
  const charEls: HTMLSpanElement[] = chars.map((c) => {
    const sp = document.createElement("span");
    sp.className = "ch";
    sp.textContent = c === " " ? " " : c;
    holder.appendChild(sp);
    return sp;
  });
  const iconEls: HTMLDivElement[] = HERO_ICONS.map((name) => {
    const d = document.createElement("div");
    d.className = "ic";
    d.innerHTML = pixelSvg(name);
    holder.appendChild(d);
    return d;
  });
  let charW: number[] = [];
  let revealed = 0; // characters shown
  let consumed = 0; // icons consumed

  const iconsLeftFor = (shown: number) => {
    const lettersShown = chars.slice(0, shown).filter((c) => c !== " ").length;
    return Math.ceil((7 * (letterCount - lettersShown)) / 13);
  };

  function measureChars() {
    charW = charEls.map((el) => el.getBoundingClientRect().width);
  }

  function placeHeadline() {
    const gap = ic * 0.2;
    const left = 7 - consumed;
    let lettersW = 0;
    for (let i = 0; i < revealed; i++) lettersW += charW[i];
    const iconsW = left > 0 ? left * ic + (left - 1) * gap : 0;
    const mid = revealed > 0 && left > 0 ? gap * 1.6 : 0;
    const total = lettersW + mid + iconsW;
    let x = (W - total) / 2;
    for (let i = 0; i < chars.length; i++) {
      charEls[i].style.transform = `translateX(${x}px)`;
      if (i < revealed) x += charW[i];
    }
    x += mid;
    for (let j = 0; j < 7; j++) {
      if (j < consumed) continue;
      iconEls[j].style.transform = `translateX(${x}px)`;
      x += ic + gap;
    }
  }

  function iconSlot0(): { x: number; y: number } {
    const gap = ic * 0.2;
    const total = 7 * ic + 6 * gap;
    const hr = holder.getBoundingClientRect();
    return { x: (W - total) / 2 + ic / 2, y: hr.top };
  }

  function finishHeadline() {
    revealed = chars.length;
    consumed = 7;
    charEls.forEach((c) => { c.style.opacity = "1"; c.style.clipPath = "none"; });
    iconEls.forEach((i) => (i.style.opacity = "0"));
    placeHeadline();
    heroSub.style.opacity = "1";
    heroSub.style.transform = "none";
    plane.style.opacity = "0";
  }

  function consumeIcon(el: HTMLElement, step: number) {
    el.animate(
      [
        { transform: el.style.transform + " scale(1,1) rotate(0deg)", filter: "brightness(1)", opacity: 1, offset: 0 },
        { transform: el.style.transform + " scale(1.25,.16) rotate(-28deg)", filter: "brightness(0)", opacity: 1, offset: 0.45 },
        { transform: el.style.transform + " scale(1.25,.16) rotate(-90deg)", filter: "brightness(0)", opacity: 0, offset: 1 },
      ],
      { duration: step * 1000, easing: "ease-out", fill: "forwards" }
    );
  }

  function runIntro() {
    if (instant) { finishHeadline(); return; }
    const t0 = performance.now();
    // logo / nav / button
    root.querySelectorAll<HTMLElement>("[data-intro]").forEach((el) => {
      const kind = el.dataset.intro;
      const i = Number(el.dataset.i || 0);
      if (kind === "logo") el.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 150, duration: 200, easing: "cubic-bezier(.33,1,.68,1)", fill: "both" });
      if (kind === "link") el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { delay: 200 + i * 30, duration: 220, easing: "cubic-bezier(.33,1,.68,1)", fill: "both" });
      if (kind === "btn") el.animate([{ clipPath: "inset(0 0 0 100% round 12px)" }, { clipPath: "inset(0 0 0 0 round 12px)" }], { delay: 230, duration: 190, easing: "cubic-bezier(.33,1,.68,1)", fill: "both" });
    });

    // paper plane flight (Catmull-Rom through time-stamped points)
    const pts: [number, number, number][] = [
      [0.33, -3, 73], [0.45, 4, 71], [0.6, 13, 65], [0.7, 22, 55], [0.8, 31, 44], [0.87, 32.5, 47.5],
      [0.93, 26, 48], [1.0, 21.5, 45], [1.07, 22.5, 51.5], [1.15, 27, 52],
    ];
    const slot = iconSlot0();
    const P = pts.map(([t, x, y]) => ({ t, x: (x / 100) * W, y: (y / 100) * H }));
    P.push({ t: 1.27, x: slot.x, y: slot.y });
    const cr = (p0: number, p1: number, p2: number, p3: number, s: number) =>
      0.5 * (2 * p1 + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (-p0 + 3 * p1 - 3 * p2 + p3) * s * s * s);
    const at = (t: number) => {
      let i = 0;
      while (i < P.length - 2 && t > P[i + 1].t) i++;
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
      const s = clamp((t - b.t) / (c.t - b.t));
      return { x: cr(a.x, b.x, c.x, d.x, s), y: cr(a.y, b.y, c.y, d.y, s) };
    };
    const fly = () => {
      if (disposed) return;
      const t = (performance.now() - t0) / 1000;
      if (t < 0.33) { requestAnimationFrame(fly); return; }
      if (t <= 1.27) {
        const p = at(t), q = at(Math.min(1.27, t + 0.016));
        const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI + 18;
        plane.style.opacity = "1";
        plane.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%,-50%) rotate(${ang}deg)`;
        requestAnimationFrame(fly);
      } else if (t <= 1.33) {
        const k = (t - 1.27) / 0.06;
        plane.style.transform = `translate(${slot.x}px, ${slot.y}px) translate(-50%,-50%) scale(${1 - 0.4 * k})`;
        plane.style.opacity = String(1 - k);
        requestAnimationFrame(fly);
      } else plane.style.opacity = "0";
    };
    requestAnimationFrame(fly);

    // icons pop in
    placeHeadline();
    iconEls.forEach((el, j) => {
      const delay = j === 0 ? 1.27 : 1.27 + 0.03 + (j - 1) * 0.07;
      later(delay, () => {
        el.style.opacity = "1";
        el.animate([{ scale: "0" }, { scale: "1" }], { duration: 320, easing: "cubic-bezier(.34,1.45,.64,1)" });
      });
    });

    // icon → letter morph
    const STEP = 0.22;
    for (let k = 1; k <= chars.length; k++) {
      later(1.9 + (k - 1) * STEP, () => {
        root.classList.add("hl-glide");
        revealed = k;
        const need = 7 - iconsLeftFor(k);
        while (consumed < need) { consumeIcon(iconEls[consumed], STEP); consumed++; }
        const el = charEls[k - 1];
        el.style.opacity = "1";
        el.animate([{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% -10% -20% 0)" }],
          { delay: STEP * 0.32 * 1000, duration: STEP * 0.58 * 1000, easing: "linear", fill: "both" });
        placeHeadline();
        if (k === chars.length) {
          later(0.25, () => heroSub.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "ease-out", fill: "forwards" }));
        }
      });
    }
  }

  // ---------- cards ----------
  const cardEls: HTMLDivElement[] = CARDS.map((c) => {
    const d = document.createElement("div");
    d.className = "card";
    d.style.background = c.bg;
    d.style.setProperty("--card-bg", c.bg);
    d.innerHTML = `<div class="cimg"></div><span class="tag">${c.tag}</span><div class="cicon">${pixelSvg(c.icon)}</div><div class="cname"><b lang="hi">${c.hi}</b><span>${c.en}</span></div>`;
    const img = new Image();
    img.onload = () => {
      (d.querySelector(".cimg") as HTMLElement).style.backgroundImage = `url(${img.src})`;
      d.classList.add("has-img");
    };
    img.src = `/cards/${c.id}.webp`;
    cardsLayer.appendChild(d);
    return d;
  });
  const disp: Pose[] = CARDS.map(() => ({ x: 0, y: 0, r: 0, s: 1, o: 0 }));
  let dispInit = false;
  const step = (R: number) => 2 * Math.asin(Math.min(1, (1.05 * cw) / (2 * R)));
  const DEG = 180 / Math.PI;

  const hidden = (): Pose => ({ x: W * 0.5, y: H * 1.4, r: 0, s: 1, o: 0 });
  function fanPose(i: number): Pose {
    if (i >= 6) return hidden();
    if (mob) {
      const R = W * 1.35, th = (i - 2.5) * step(R), cx = W * 0.5, cy = H * 0.86 + R;
      return { x: cx + R * Math.sin(th), y: cy - R * Math.cos(th) + cw * 0.2, r: th * DEG, s: 1, o: 1 };
    }
    const R = (1250 * W) / 1440, th = (i - 2.5) * step(R), cx = W * 0.55, cy = H * 0.86 + R;
    return { x: cx + R * Math.sin(th) - W * 0.02, y: cy - R * Math.cos(th), r: th * DEG, s: 1, o: 1 };
  }
  const SC_D = [[0.08, 0.46, -20], [0.2, 0.86, -12], [0.8, 0.84, 14], [0.38, 1.04, -8], [0.92, 0.42, 16], [0.62, 1.04, 9]];
  const SC_M = [[0.06, 0.6, -20], [0.45, 0.66, 12], [0.94, 0.6, 16], [0.22, 0.93, -14], [0.72, 0.96, 9], [0.5, 1.3, 0]];
  function scatterPose(i: number): Pose {
    if (i >= 6) return { x: W * 0.5, y: H * 1.25, r: 0, s: 1, o: 0 };
    const [fx, fy0, r] = (mob ? SC_M : SC_D)[i];
    const fy = H < 500 && fy0 < 0.1 ? fy0 + 0.08 : fy0;
    return { x: fx * W, y: fy * H, r, s: 1, o: 1 };
  }
  function pilePose(i: number): Pose {
    const sign = i % 2 === 0 ? 1 : -1;
    return { x: W * 0.5 + ((i % 3) - 1) * cw * 0.08, y: H * 0.66 + (((i * 7) % 5) - 2) * cw * 0.04, r: sign * (4 + i * 1.3), s: 1, o: 1 };
  }
  function wheelPose(i: number, rot: number): Pose {
    const R = mob ? W * 1.2 : (900 * W) / 1440;
    const cx = W * 0.5, cy = (mob ? H * 0.76 : H * 0.82) + R;
    const slot = ((((i + rot) % 12) + 12) % 12) - 5.5;
    const a = slot * step(R);
    const vis = Math.abs(a * DEG) < 62 ? 1 : 0;
    return { x: cx + R * Math.sin(a), y: cy - R * Math.cos(a), r: a * DEG, s: 1, o: vis };
  }
  function cardTarget(i: number, p: number): Pose {
    if (p < 0.21) return lerpPose(fanPose(i), scatterPose(i), eInOut(clamp((p - 0.004) / 0.081)));
    if (p < 0.31) return lerpPose(scatterPose(i), pilePose(i), eInOut(clamp((p - 0.21) / 0.1)));
    if (p < 0.41) return lerpPose(pilePose(i), wheelPose(i, 0), eGlide(clamp((p - 0.31) / 0.1)));
    return wheelPose(i, -3 * eInOut(clamp((p - 0.41) / 0.16)));
  }

  // load rise for hero cards
  const riseOrder = [5, 2, 0, 1, 3, 4];
  const riseAt = [0.53, 0.6, 0.63, 0.7, 0.8, 0.86];
  const riseStart: number[] = new Array(12).fill(instant ? -10 : Infinity);
  let loadT0 = performance.now();
  if (!instant) riseOrder.forEach((c, k) => (riseStart[c] = riseAt[k]));

  // ---------- process words ----------
  const pWords = Array.from(processEl.querySelectorAll<HTMLElement>(".w"));
  const pSub = processEl.querySelector<HTMLElement>(".psub")!;
  const pBtn = processEl.querySelector<HTMLElement>(".pbtn")!;
  let processShown = false;
  function revealProcess() {
    processShown = true;
    pWords.forEach((w, i) => w.animate(
      [{ opacity: 0, transform: "translateY(.35em)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
      { delay: reduced ? 0 : i * 110, duration: reduced ? 1 : 550, easing: "cubic-bezier(.33,1,.68,1)", fill: "both" }));
    pSub.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { delay: 700, duration: 500, fill: "both", easing: "ease-out" });
    pBtn.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { delay: 850, duration: 500, fill: "both", easing: "ease-out" });
  }
  function resetProcess() {
    processShown = false;
    [...pWords, pSub, pBtn].forEach((el) => { el.getAnimations().forEach((a) => a.cancel()); el.style.opacity = "0"; });
  }
  resetProcess();

  // ---------- sky / call panel ----------
  let skyP = 0;
  const skyWords = Array.from(sky.querySelectorAll<HTMLElement>(".sw"));
  let skyShown = false;
  const SKY_DELAYS = [0, 0.12, 0.24, 0.36, 0.45, 0.57, 0.69, 0.81];
  function showSkyWords() {
    skyShown = true;
    skyWords.forEach((w, i) => w.animate(
      [{ opacity: 0, transform: "translateY(.3em)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
      { delay: (SKY_DELAYS[i] ?? i * 0.12) * 1000, duration: 600, easing: "cubic-bezier(.33,1,.68,1)", fill: "both" }));
  }
  function hideSkyWords() {
    skyShown = false;
    skyWords.forEach((w) => { w.getAnimations().forEach((a) => a.cancel()); w.style.opacity = "0"; });
  }
  hideSkyWords();

  // ---------- manifesto ----------
  type MItem = { el: HTMLElement; kind: "w" | "s"; done: boolean; rot: number };
  const mItems: MItem[] = [];
  track.querySelectorAll<HTMLElement>(".mw").forEach((el) => {
    const text = el.textContent || "";
    el.textContent = "";
    if (/[^\u0000-\u024F\u2000-\u20CF]/.test(text)) {
      const s = document.createElement("span");
      s.className = "mc";
      s.textContent = text;
      el.appendChild(s);
      mItems.push({ el, kind: "w", done: false, rot: 0 });
      return;
    }
    for (const c of text) {
      const s = document.createElement("span");
      s.className = "mc";
      s.textContent = c === " " ? " " : c;
      el.appendChild(s);
    }
    mItems.push({ el, kind: "w", done: false, rot: 0 });
  });
  track.querySelectorAll<HTMLElement>(".ms").forEach((el) => {
    mItems.push({ el, kind: "s", done: false, rot: Number(el.dataset.rot || 0) });
    el.style.transform = `rotate(${el.dataset.rot || 0}deg) scale(0)`;
  });
  track.querySelectorAll<HTMLElement>("[data-icon]").forEach((el) => (el.innerHTML = pixelSvg(el.dataset.icon!)));
  function revealItem(it: MItem) {
    it.done = true;
    if (it.kind === "w") {
      Array.from(it.el.children).forEach((c, j) => (c as HTMLElement).animate(
        [{ opacity: 0, transform: "translateY(.55em) rotate(14deg)" }, { opacity: 1, transform: "none" }],
        { delay: reduced ? 0 : j * 35, duration: reduced ? 1 : 500, easing: "cubic-bezier(.33,1,.68,1)", fill: "both" }));
    } else {
      it.el.animate(
        [{ transform: `rotate(-14deg) scale(0)` }, { transform: `rotate(${it.rot}deg) scale(1)` }],
        { delay: reduced ? 0 : 120, duration: reduced ? 1 : 500, easing: "cubic-bezier(.34,1.45,.64,1)", fill: "both" });
    }
  }

  // ---------- smooth wheel scrolling ----------
  let sy = window.scrollY, ty = sy, lastWheel = -1e9;
  const smooth = finePointer && !reduced;
  const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;
  function onWheel(e: WheelEvent) {
    if (!smooth || e.ctrlKey) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    if (performance.now() - lastWheel > 250) { sy = window.scrollY; ty = sy; }
    ty = clamp(ty + d * 0.75, 0, maxScroll());
    lastWheel = performance.now();
  }
  window.addEventListener("wheel", onWheel, { passive: false });

  function jumpTo(y: number) {
    if (smooth) { sy = window.scrollY; ty = clamp(y, 0, maxScroll()); lastWheel = performance.now(); }
    else window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
  }
  function onNavClick(e: Event) {
    const a = (e.target as HTMLElement).closest<HTMLElement>("[data-jump]");
    if (!a) return;
    e.preventDefault();
    const j = a.dataset.jump!;
    const range = story.offsetHeight - H;
    if (j === "top") jumpTo(0);
    else if (j === "manifesto") jumpTo(manifesto.offsetTop);
    else jumpTo(story.offsetTop + range * Number(j));
  }
  root.addEventListener("click", onNavClick);

  // ---------- main loop ----------
  let lastT = performance.now();
  function frame(now: number) {
    if (disposed) return;
    const dt = Math.min(64, now - lastT);
    lastT = now;

    if (smooth && (now - lastWheel < 250 || Math.abs(ty - sy) > 0.5)) {
      sy += (ty - sy) * follow(0.06, dt);
      if (Math.abs(ty - sy) < 0.5) sy = ty;
      window.scrollTo(0, sy);
    } else { sy = window.scrollY; ty = sy; }

    const cur = window.scrollY;
    const storyTop = story.offsetTop;
    const range = Math.max(1, story.offsetHeight - H);
    const p = clamp((cur - storyTop) / range);

    // hero headline fade as it approaches the nav
    const hy = storyTop - cur + H * 0.41;
    holder.style.opacity = String(clamp((hy - (navH + 0.55 * hfs)) / (1.35 * hfs)));
    heroSub.parentElement!.style.visibility = hy < -H ? "hidden" : "visible";

    // cards
    const tLoad = (now - loadT0) / 1000;
    let settled = true;
    cardEls.forEach((el, i) => {
      const tg = cardTarget(i, p);
      // rise-in on load
      const rs = riseStart[i];
      if (i < 6 && tLoad < rs + 0.7) {
        const e = rs === Infinity || tLoad < rs ? 0 : backOut(clamp((tLoad - rs) / 0.7));
        const y0 = H + cw * 1.2;
        tg.y = lerp(y0, tg.y, e);
        tg.r = tg.r + 8 * (1 - e);
      }
      const d = disp[i];
      if (!dispInit || reduced || (p < 0.002 && tLoad < 2)) Object.assign(d, tg);
      else {
        const k = follow(0.055 + (i % 4) * 0.008, dt);
        d.x += (tg.x - d.x) * k; d.y += (tg.y - d.y) * k; d.r += (tg.r - d.r) * k; d.s += (tg.s - d.s) * k; d.o += (tg.o - d.o) * k;
      }
      if (Math.abs(tg.x - d.x) > 3 || Math.abs(tg.y - d.y) > 3 || Math.abs(tg.r - d.r) > 1) settled = false;
      el.style.transform = `translate(${d.x}px, ${d.y}px) rotate(${d.r}deg) scale(${d.s})`;
      el.style.opacity = String(clamp(d.o));
    });
    dispInit = true;

    // process block
    if (p < 0.05) { processEl.style.opacity = "0"; if (processShown) resetProcess(); }
    else {
      processEl.style.opacity = String(clamp((p - 0.05) / 0.025));
      if (p > 0.078 && !processShown) revealProcess();
    }
    processEl.style.visibility = p < 0.05 ? "hidden" : "visible";

    // sky / call panel (gated on the wheel finishing)
    const allowed = p >= 0.57 && settled;
    const skyTarget = allowed ? clamp((p - 0.62) / 0.12) : 0;
    skyP += (skyTarget - skyP) * (reduced ? 1 : follow(0.09, dt));
    if (Math.abs(skyTarget - skyP) < 0.0005) skyP = skyTarget;
    if (skyP < 0.001) sky.style.visibility = "hidden";
    else {
      sky.style.visibility = "visible";
      const e = eInOut(skyP);
      const ww = (mob ? 0.42 : 0.17) * W, wh = (mob ? 0.16 : 0.2) * H;
      const cy = H / 2 - (mob ? 0.06 : 0.12) * H;
      const top = lerp(cy - wh / 2, 0, e), bot = lerp(H - (cy + wh / 2), 0, e), side = lerp((W - ww) / 2, 0, e);
      sky.style.clipPath = `inset(${top}px ${side}px ${bot}px ${side}px round ${lerp(14, 0, e)}px)`;
      skyBg.style.transform = `scale(${lerp(1.18, 1, e)})`;
      // phone: yaw + bob, then zoom into the screen
      const yawP = clamp((p - 0.74) / 0.14);
      const yaw = -10 + 20 * yawP;
      const bob = Math.sin((now / 1000) * 1.6) * 6 * n;
      const gate = clamp((skyP - 0.9) / 0.1);
      const q = Math.pow(clamp((p - 0.88) / 0.09), 1.6) * gate;
      const zoom = 1 + q * q * 28;
      phoneWrap.style.transform = `translate(-50%, calc(-50% + ${bob}px)) scale(${lerp(0.5, 1, e)})`;
      phone.style.transform = `perspective(900px) rotateY(${yaw * (1 - q)}deg) scale(${zoom})`;
      blackout.style.opacity = String(clamp((q - 0.45) / 0.4));
      skyWordBoxes.forEach((b) => (b.style.opacity = String(1 - clamp(q * 3))));
      if (skyP > 0.995 && !skyShown) showSkyWords();
    }
    if (skyP < 0.5 && skyShown) hideSkyWords();
    if (skyP < 0.001) blackout.style.opacity = "0";

    // manifesto
    const mTop = manifesto.offsetTop;
    const mRange = Math.max(1, manifesto.offsetHeight - H);
    const mp = clamp((cur - mTop) / mRange);
    const x0 = W * (mob ? 0.08 : 0.06);
    const x1 = -(track.scrollWidth - W * 0.9);
    track.style.transform = `translate(${lerp(x0, x1, mp)}px, -50%)`;
    if (mTop - cur < H * 0.2) {
      const edge = W * (mob ? 0.92 : 0.86);
      for (const it of mItems) if (!it.done && it.el.getBoundingClientRect().left < edge) revealItem(it);
    }

    root.classList.toggle("dark-nav", p > 0.985 || cur >= mTop - navH);
    requestAnimationFrame(frame);
  }

  // ---------- boot ----------
  let resizeT = 0;
  function onResize() {
    window.clearTimeout(resizeT);
    resizeT = window.setTimeout(() => { measure(); measureChars(); placeHeadline(); }, 80);
  }
  window.addEventListener("resize", onResize);

  measure();
  const fontsReady = (document as Document & { fonts?: FontFaceSet }).fonts?.ready ?? Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 700))]).then(() => {
    if (disposed) return;
    measureChars();
    loadT0 = performance.now();
    runIntro();
    requestAnimationFrame(frame);
  });

  return () => {
    disposed = true;
    timers.forEach((t) => clearTimeout(t));
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("resize", onResize);
    root.removeEventListener("click", onNavClick);
    // React StrictMode runs effects twice in dev: remove what we created
    [...charEls, ...iconEls, ...cardEls].forEach((el) => el.remove());
    root.querySelectorAll("*").forEach((el) => (el as HTMLElement).getAnimations?.().forEach((a) => a.cancel()));
  };
}
