"use client";
import { useEffect, useState } from "react";
import RoadGame from "./RoadGame";

export type Lang = "en" | "hi" | "te";

const T = {
  en: {
    pill: "Scheduled maintenance",
    title: "We're fixing the road.",
    body: "Sarkari Saathi is getting a few improvements. We'll be back shortly — thank you for your patience.",
    play: "Play a quick game while you wait",
    hide: "Hide game",
    back: "Back",
  },
  hi: {
    pill: "रखरखाव चल रहा है",
    title: "हम सड़क ठीक कर रहे हैं।",
    body: "सरकारी साथी में कुछ सुधार किए जा रहे हैं। हम जल्द ही वापस आएँगे — धैर्य रखने के लिए धन्यवाद।",
    play: "इंतज़ार करते हुए एक छोटा गेम खेलें",
    hide: "गेम बंद करें",
    back: "वापस",
  },
  te: {
    pill: "నిర్వహణ జరుగుతోంది",
    title: "మేము రోడ్డును బాగు చేస్తున్నాము.",
    body: "సర్కారీ సాథీలో కొన్ని మెరుగుదలలు జరుగుతున్నాయి. త్వరలో తిరిగి వస్తాము — మీ ఓపికకు ధన్యవాదాలు.",
    play: "వేచి ఉండగా ఒక చిన్న గేమ్ ఆడండి",
    hide: "గేమ్ మూసివేయండి",
    back: "వెనక్కి",
  },
} as const;

const LANGS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिंदी" },
  { id: "te", label: "తెలుగు" },
];

export default function MaintenanceView() {
  const [lang, setLang] = useState<Lang>("en");
  const [play, setPlay] = useState(false);
  useEffect(() => {
    try { const s = localStorage.getItem("ss_lang"); if (s === "hi" || s === "te" || s === "en") setLang(s); } catch {}
  }, []);
  const pick = (l: Lang) => { setLang(l); try { localStorage.setItem("ss_lang", l); } catch {} };
  const t = T[lang];

  return (
    <main className="mt" lang={lang}>
      <section className={`mt-card${play ? " gaming" : ""}`}>
        <header className="mt-head">
          <span className="mt-brand"><span className="mt-logo" aria-hidden>S</span>Sarkari Saathi</span>
          <div className="mt-langs" role="radiogroup" aria-label="Language">
            {LANGS.map((l) => (
              <button key={l.id} role="radio" aria-checked={lang === l.id} className={lang === l.id ? "on" : ""} onClick={() => pick(l.id)}>
                {l.label}
              </button>
            ))}
          </div>
        </header>

        {play ? (
          <div className="mt-gamearea">
            <RoadGame lang={lang} />
            <button className="mt-back" onClick={() => setPlay(false)}>← {t.back}</button>
          </div>
        ) : (
          <>
            <div className="mt-scene">
              <video src="/road-repair.webm" autoPlay muted loop playsInline aria-hidden />
              <div className="mt-road" aria-hidden />
            </div>

            <div className="mt-body">
              <span className="mt-pill"><span className="mt-dot" />{t.pill}</span>
              <h1 className="mt-title">{t.title}</h1>
              <p className="mt-text">{t.body}</p>
              <div className="mt-progress" aria-hidden><span /></div>
              <button className="mt-play" onClick={() => setPlay(true)}>
                <span aria-hidden>▶</span> {t.play}
              </button>
            </div>
          </>
        )}

        <footer className="mt-foot">Team Pro Builders</footer>
      </section>
    </main>
  );
}
