"use client";
// "Sadak Saaf Karo": a tiny endless runner. The road roller jumps over cones and potholes.
// Space / ArrowUp / tap = jump. Nothing is sent anywhere; best score stays in this browser.
import { useEffect, useRef, useState } from "react";
import type { Lang } from "./MaintenanceView";

const G = {
  en: { score: "Score", best: "High score", newBest: "New high score!", start: "Fix the road!", startHint: "Tap or press Space to jump over cones and potholes", over: "Oops, you hit a pothole!", again: "Tap or press Space to play again", aria: "Road roller game: jump over cones and potholes" },
  hi: { score: "स्कोर", best: "हाई स्कोर", newBest: "नया हाई स्कोर!", start: "सड़क ठीक करो!", startHint: "कोन और गड्ढों से बचने के लिए टैप करें या Space दबाएँ", over: "अरे, गड्ढे में गिर गए!", again: "फिर से खेलने के लिए टैप करें या Space दबाएँ", aria: "रोड रोलर गेम" },
  te: { score: "స్కోరు", best: "హై స్కోరు", newBest: "కొత్త హై స్కోరు!", start: "రోడ్డు బాగు చేయండి!", startHint: "కోన్లు, గుంతలు దాటడానికి ట్యాప్ చేయండి లేదా Space నొక్కండి", over: "అయ్యో, గుంతలో పడ్డారు!", again: "మళ్ళీ ఆడడానికి ట్యాప్ చేయండి లేదా Space నొక్కండి", aria: "రోడ్ రోలర్ గేమ్" },
} as const;

const W = 640, H = 260, GROUND = 215;
type Ob = { x: number; kind: "cone" | "hole"; w: number; h: number };

export default function RoadGame({ lang }: { lang: Lang }) {
  const g = G[lang];
  const canvas = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [state, setState] = useState<"ready" | "run" | "over">("ready");
  const [record, setRecord] = useState(false);
  const jumpRef = useRef<() => void>(() => {});

  useEffect(() => {
    try { setBest(Number(localStorage.getItem("ss_road_best") || 0)); } catch {}
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);

    let mode: "ready" | "run" | "over" = "ready";
    let y = 0, vy = 0, speed = 260, dist = 0, stripe = 0, spawn = 1.2, last = performance.now(), raf = 0;
    let obs: Ob[] = [];
    let bestNow = 0;
    try { bestNow = Number(localStorage.getItem("ss_road_best") || 0); } catch {}

    const reset = () => { y = 0; vy = 0; speed = 260; dist = 0; spawn = 1.2; obs = []; };
    const jump = () => {
      if (mode !== "run") { reset(); mode = "run"; setState("run"); setScore(0); setRecord(false); vy = -480; return; }
      if (y === 0) vy = -480;
    };
    jumpRef.current = jump;

    const drawRoller = (py: number) => {
      const x = 60, b = GROUND - 8 + py;
      ctx.fillStyle = "#f59e0b"; ctx.fillRect(x - 4, b - 30, 46, 20);          // body
      ctx.fillStyle = "#0ea5b7"; ctx.fillRect(x + 22, b - 46, 18, 16);         // cabin
      ctx.fillStyle = "#e0f7fa"; ctx.fillRect(x + 26, b - 42, 10, 8);          // window
      ctx.fillStyle = "#1e1b4b"; ctx.beginPath(); ctx.arc(x + 4, b - 6, 12, 0, Math.PI * 2); ctx.fill(); // roller drum
      ctx.fillStyle = "#94a3b8"; ctx.beginPath(); ctx.arc(x + 4, b - 6, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1e1b4b"; ctx.beginPath(); ctx.arc(x + 34, b - 4, 9, 0, Math.PI * 2); ctx.fill(); // rear wheel
      ctx.fillStyle = "#ea580c"; ctx.fillRect(x + 36, b - 52, 3, 6);          // beacon
    };
    const drawOb = (o: Ob) => {
      if (o.kind === "cone") {
        ctx.fillStyle = "#ea580c";
        ctx.beginPath(); ctx.moveTo(o.x, GROUND); ctx.lineTo(o.x + o.w / 2, GROUND - o.h); ctx.lineTo(o.x + o.w, GROUND); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillRect(o.x + o.w * 0.3, GROUND - o.h * 0.55, o.w * 0.4, 4);
        ctx.fillStyle = "#1e1b4b"; ctx.fillRect(o.x - 3, GROUND - 3, o.w + 6, 3);
      } else {
        ctx.fillStyle = "#3f3a37"; ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, GROUND + 4, o.w / 2, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#57534e"; ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, GROUND + 6, o.w / 2.6, 4, 0, 0, Math.PI * 2); ctx.fill();
      }
    };

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      if (mode === "run") {
        speed += dt * 8; dist += speed * dt; stripe = (stripe + speed * dt) % 48;
        vy += 1500 * dt; y = Math.min(0, y + vy * dt); if (y === 0) vy = 0;
        spawn -= dt;
        if (spawn <= 0) {
          const cone = Math.random() < 0.6;
          obs.push(cone ? { x: W + 10, kind: "cone", w: 22, h: 26 + Math.random() * 12 } : { x: W + 10, kind: "hole", w: 34 + Math.random() * 18, h: 10 });
          spawn = 0.75 + Math.random() * 0.9 - Math.min(speed - 260, 200) / 600;
        }
        obs.forEach((o) => (o.x -= speed * dt));
        obs = obs.filter((o) => o.x + o.w > -20);
        // hit test (a little forgiving)
        const px1 = 60, px2 = 60 + 38, pBottom = GROUND + y;
        for (const o of obs) {
          const overlap = o.x + 4 < px2 && o.x + o.w - 4 > px1;
          const hit = o.kind === "cone" ? overlap && pBottom > GROUND - o.h + 8 : overlap && y > -6 && o.x + 6 < px1 + 10 && o.x + o.w - 6 > px1;
          if (hit) {
            mode = "over"; setState("over");
            const s = Math.floor(dist / 10);
            if (s > bestNow) { bestNow = s; setBest(s); setRecord(true); try { localStorage.setItem("ss_road_best", String(s)); } catch {} }
            break;
          }
        }
        setScore(Math.floor(dist / 10));
      }
      // draw
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#57534e"; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = "#fbbf24";
      for (let x = -stripe; x < W; x += 48) ctx.fillRect(x, GROUND + 18, 24, 4);
      ctx.fillStyle = "#a8a29e"; ctx.fillRect(0, GROUND, W, 3);
      obs.forEach(drawOb);
      drawRoller(y);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); jump(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <div className="mg">
      <div className="mg-hud">
        <div className="mg-stat"><span>{g.score}</span><b>{score}</b></div>
        <div className="mg-stat best"><span>🏆 {g.best}</span><b>{Math.max(best, score)}</b></div>
      </div>
      <div className="mg-wrap" onPointerDown={(e) => { e.preventDefault(); jumpRef.current(); }}>
        <canvas ref={canvas} className="mg-canvas" aria-label={g.aria} />
        {state !== "run" && (
          <div className="mg-overlay">
            {state === "over" && record && <em className="mg-record">🎉 {g.newBest}</em>}
            <b>{state === "over" ? g.over : g.start}</b>
            {state === "over" && <strong className="mg-final">{score}</strong>}
            <span>{state === "over" ? g.again : g.startHint}</span>
          </div>
        )}
      </div>
    </div>
  );
}
