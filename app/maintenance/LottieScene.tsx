"use client";
// Plays /road-repair.json (vector Lottie) with lottie-web's light build: sharp at any size, no eval.
import { useEffect, useRef } from "react";

export default function LottieScene() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let anim: { destroy: () => void; goToAndStop: (f: number, isFrame?: boolean) => void } | null = null;
    let cancelled = false;
    (async () => {
      try {
        const [{ default: lottie }, data] = await Promise.all([
          import("lottie-web/build/player/lottie_light"),
          fetch("/road-repair.json").then((r) => r.json()),
        ]);
        if (cancelled || !box.current) return;
        const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        anim = lottie.loadAnimation({
          container: box.current,
          renderer: "svg",
          loop: !still,
          autoplay: !still,
          animationData: data,
          rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
        });
        if (still) anim?.goToAndStop(120, true);
      } catch {
        /* animation is decorative; ignore failures */
      }
    })();
    return () => { cancelled = true; anim?.destroy(); };
  }, []);
  return <div ref={box} className="mt-lottie" aria-hidden />;
}
