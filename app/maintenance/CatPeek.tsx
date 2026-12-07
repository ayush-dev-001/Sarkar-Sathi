"use client";
// Orange cat peeping up from the bottom edge of the page, saying hi. Decorative only.
import { useEffect, useRef, useState } from "react";
import type { Lang } from "./MaintenanceView";

const HI: Record<Lang, string> = { en: "Hi! 👋", hi: "नमस्ते! 👋", te: "హాయ్! 👋" };

export default function CatPeek({ lang }: { lang: Lang }) {
  const box = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);

  useEffect(() => {
    type Anim = {
      destroy: () => void; goToAndStop: (f: number, isFrame?: boolean) => void;
      playSegments: (s: [number, number], force?: boolean) => void; loop: boolean | number;
      addEventListener: (e: string, cb: () => void) => void;
    };
    let anim: Anim | null = null;
    let cancelled = false;
    (async () => {
      try {
        const [{ default: lottie }, data] = await Promise.all([
          import("lottie-web/build/player/lottie_light"),
          fetch("/cat-peek.json").then((r) => r.json()),
        ]);
        if (cancelled || !box.current) return;
        const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        anim = lottie.loadAnimation({
          container: box.current, renderer: "svg", loop: false, autoplay: !still, animationData: data,
          rendererSettings: { preserveAspectRatio: "xMidYMax meet" },
        }) as Anim;
        if (still) { anim.goToAndStop(40, true); setUp(true); return; }
        // Peek up once, then keep looking around (eyes) without popping up again.
        anim.addEventListener("complete", () => { if (anim) { anim.loop = true; anim.playSegments([26, 77], true); } });
        setTimeout(() => !cancelled && setUp(true), 1000);
      } catch { /* decorative */ }
    })();
    return () => { cancelled = true; anim?.destroy(); };
  }, []);

  return (
    <div className="cat" aria-hidden>
      <span className={`cat-say${up ? " on" : ""}`}>{HI[lang]}</span>
      <div className="cat-crop"><div ref={box} className="cat-anim" /></div>
    </div>
  );
}
