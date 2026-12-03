// Pixel-dot equaliser drawn on a canvas.
// Level sources: real mic level while listening, a simulated speech rhythm while Saathi speaks,
// and a gentle idle breath otherwise. The voice ripples outward from the speaker's head.

export type EqMode = "idle" | "listening" | "speaking";

export type Equaliser = {
  setMode(m: EqMode): void;
  setMicLevel(v: number): void; // 0..1
  level(): number; // current smoothed level 0..1 (for the mic ring)
  destroy(): void;
};

// small deterministic hash → 0..1
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function startEqualiser(canvas: HTMLCanvasElement, headX: () => number): Equaliser {
  const ctx = canvas.getContext("2d")!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mode: EqMode = "idle";
  let mic = 0;
  let smooth = 0;
  let raf = 0;
  let speakStart = 0;
  const hist: { t: number; v: number }[] = [];
  let W = 0, H = 0, dpr = 1;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // simulated speech: phrases of 1.6–2.8 s with 0.2–0.5 s pauses, ~6 syllables/s
  function speechLevel(t: number): number {
    let tt = t, k = 0;
    for (;;) {
      const len = 1.6 + rnd(k * 3.1) * 1.2;
      const pause = 0.2 + rnd(k * 7.7) * 0.3;
      if (tt < len) {
        const syl = Math.floor(tt * 6);
        const ph = tt * 6 - syl;
        const strength = 0.45 + rnd(k * 31 + syl) * 0.55;
        const env = Math.pow(Math.sin(Math.PI * ph), 2);
        const edge = Math.min(1, tt / 0.15, (len - tt) / 0.2);
        return env * strength * Math.max(0, edge);
      }
      tt -= len;
      if (tt < pause) return 0;
      tt -= pause;
      k++;
    }
  }

  function levelAt(t: number): number {
    for (let i = hist.length - 1; i >= 0; i--) if (hist[i].t <= t) return hist[i].v;
    return hist.length ? hist[0].v : 0;
  }

  function frame(now: number) {
    const t = now / 1000;
    let target = 0.06 + 0.04 * Math.sin(t * 1.3);
    if (mode === "listening") target = Math.min(1, mic * 1.6);
    if (mode === "speaking") target = speechLevel(t - speakStart);
    smooth += (target - smooth) * (target > smooth ? 0.5 : 0.18);
    hist.push({ t, v: smooth });
    while (hist.length && hist[0].t < t - 1.2) hist.shift();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const d = Math.max(3, Math.min(7, W / 230));
    const pitch = d * 1.5;
    const cols = Math.ceil(W / pitch) + 1;
    const hx = headX();
    for (let c = 0; c < cols; c++) {
      const x = c * pitch;
      const nx = x / W;
      // resting profile: a soft hill around the head + texture
      const hill = Math.exp(-Math.pow((x - hx) / (W * 0.28), 2));
      const tex = rnd(c * 0.37) * 0.5 + rnd(c * 1.91) * 0.5;
      const rest = Math.round(2 + hill * 15 + tex * 6 + 3 * Math.sin(nx * 9));
      // slanted baseline, rising slightly to the right
      const base = H * 0.97 - nx * H * 0.06;
      // voice: delayed by distance from the head, with a per-column band
      const delay = Math.abs(x - hx) / W * 0.35;
      const lv = reduced ? 0 : levelAt(t - delay);
      const band = 0.55 + 0.45 * Math.sin(c * 0.21 + t * 1.7) * Math.cos(c * 0.07 - t * 0.9);
      const extra = Math.round(4 * lv * Math.max(0, band) * (0.6 + hill * 0.6));
      const n = rest + Math.min(4, extra);
      for (let r = 0; r < n; r++) {
        const y = base - r * pitch;
        const fy = Math.max(0, Math.min(1, y / H));
        // top rows cyan, lower rows fade into the white glow
        const a = 0.25 + 0.75 * Math.pow(1 - fy, 0.6);
        const g = Math.round(220 + 35 * fy);
        ctx.fillStyle = `rgba(${Math.round(70 + 150 * fy)},${g},${Math.round(236 + 19 * fy)},${a.toFixed(3)})`;
        ctx.fillRect(x, y - d, d, d);
      }
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    setMode(m) {
      if (m === "speaking" && mode !== "speaking") speakStart = performance.now() / 1000;
      mode = m;
    },
    setMicLevel(v) { mic = v; },
    level: () => smooth,
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); },
  };
}
