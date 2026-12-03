"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "../Logo";
import { loadProfile, type Profile } from "../profile";
import { startEqualiser, type Equaliser } from "./equaliser";
import "./saathi.css";

type Msg = { role: "user" | "saathi"; text: string };
type Mode = "voice" | "text";

const SILHOUETTE = "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/b5703dce-12a2-4177-8b07-8c158121d986.png";

const T = {
  hi: {
    hello: (n: string) => `Namaste${n ? " " + n : ""}! Main aapka Sarkari Saathi hoon. Aapko kis kaam mein madad chahiye? Jaise passport banwana, ya apne liye schemes dhoondhna.`,
    h1a: "Boliye,",
    h1b: "main sun raha hoon",
    sub: "Hindi ya English mein poochiye. Main eligibility, official fee, documents aur nearest CSC bataunga.",
    voice: "Voice", text: "Text",
    placeholder: "Yahan likhiye…",
    listening: "Sun raha hoon…",
    tapMic: "Mic dabaiye aur boliye",
    chips: ["Mujhe passport banwana hai", "Meri schemes dikhao", "PM-Kisan ke liye eligible hoon?"],
    call: "Mujhe call karo",
    callSub: (p: string) => (p ? `+91 ${p} par Saathi call karega` : "Phone number login mein daaliye"),
    noBackend: "Abhi mera dimaag (server) connect nahi hua hai. Yeh demo screen hai, jawab Phase 1 ke baad aayenge.",
    noVoice: "Is browser mein voice input nahi chalta. Chrome mein kholiye, ya Text mode use kariye.",
    callSoon: "Call feature abhi ban raha hai (Phase 3). Tab tak yahin baat karte hain.",
    noPhone: "Call ke liye pehle login mein phone number daaliye.",
    profile: "Aapki jaankari", change: "Badlein",
  },
  en: {
    hello: (n: string) => `Namaste${n ? " " + n : ""}! I am your Sarkari Saathi. What do you need help with? For example, getting a passport, or finding schemes for you.`,
    h1a: "Speak,",
    h1b: "I'm listening",
    sub: "Ask in Hindi or English. I will tell you eligibility, the official fee, documents and the nearest CSC.",
    voice: "Voice", text: "Text",
    placeholder: "Type here…",
    listening: "Listening…",
    tapMic: "Tap the mic and speak",
    chips: ["I want to get a passport", "Show my schemes", "Am I eligible for PM-Kisan?"],
    call: "Call me",
    callSub: (p: string) => (p ? `Saathi will call +91 ${p}` : "Add a phone number at login"),
    noBackend: "My brain (server) is not connected yet. This is a demo screen; answers will come after Phase 1.",
    noVoice: "Voice input does not work in this browser. Open in Chrome, or use Text mode.",
    callSoon: "The call feature is being built (Phase 3). Let's talk here for now.",
    noPhone: "Add your phone number at login to get a call.",
    profile: "Your details", change: "Change",
  },
};

export default function Saathi() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const lang = profile?.lang ?? "hi";
  const t = T[lang];
  const [mode, setMode] = useState<Mode>("voice");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [toast, setToast] = useState("");
  const [callFocus, setCallFocus] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const silRef = useRef<HTMLImageElement>(null);
  const micRingRef = useRef<HTMLSpanElement>(null);
  const eqRef = useRef<Equaliser | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<any>(null);
  const audioRef = useRef<{ stream: MediaStream; ctx: AudioContext; raf: number } | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // profile + greeting
  useEffect(() => {
    const p = loadProfile();
    setProfile(p);
    const l = p?.lang ?? "hi";
    setMsgs([{ role: "saathi", text: T[l].hello(p?.name?.split(" ")[0] ?? "") }]);
    if (window.location.hash === "#call") setCallFocus(true);
  }, []);

  // equaliser + mic ring
  useEffect(() => {
    if (!canvasRef.current) return;
    const eq = startEqualiser(canvasRef.current, () => {
      const r = silRef.current?.getBoundingClientRect();
      return r && r.width ? r.left + r.width * 0.62 : window.innerWidth * 0.55;
    });
    eqRef.current = eq;
    let raf = 0;
    const ring = () => {
      micRingRef.current?.style.setProperty("--lv", eq.level().toFixed(3));
      raf = requestAnimationFrame(ring);
    };
    raf = requestAnimationFrame(ring);
    return () => { eq.destroy(); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const speak = useCallback((text: string) => {
    if (modeRef.current !== "voice" || !("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "hi" ? "hi-IN" : "en-IN";
    const v = window.speechSynthesis.getVoices().find((x) => x.lang === u.lang);
    if (v) u.voice = v;
    u.rate = 0.98;
    u.onstart = () => eqRef.current?.setMode("speaking");
    u.onend = () => eqRef.current?.setMode("idle");
    u.onerror = () => eqRef.current?.setMode("idle");
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }, [lang]);

  const send = useCallback(async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: "user", text: q }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    let reply = t.noBackend;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, profile }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.reply) reply = String(data.reply);
      }
    } catch {
      /* server not running / not built yet → honest fallback below */
    }
    setMsgs((m) => [...m, { role: "saathi", text: reply }]);
    setBusy(false);
    speak(reply);
  }, [busy, msgs, profile, speak, t.noBackend]);

  // ----- voice input (Web Speech API) + real mic level for the equaliser -----
  function stopMicLevel() {
    const a = audioRef.current;
    if (!a) return;
    cancelAnimationFrame(a.raf);
    a.stream.getTracks().forEach((tr) => tr.stop());
    a.ctx.close().catch(() => {});
    audioRef.current = null;
    eqRef.current?.setMicLevel(0);
  }

  async function startMicLevel() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      const loop = () => {
        an.getByteTimeDomainData(buf);
        let s = 0;
        for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
        eqRef.current?.setMicLevel(Math.min(1, Math.sqrt(s / buf.length) * 4));
        if (audioRef.current) audioRef.current.raf = requestAnimationFrame(loop);
      };
      audioRef.current = { stream, ctx, raf: requestAnimationFrame(loop) };
    } catch {
      /* level is decorative; recognition can still work */
    }
  }

  function toggleMic() {
    if (listening) { recRef.current?.stop(); return; }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setToast(t.noVoice); setMode("text"); return; }
    window.speechSynthesis?.cancel();
    const rec = new SR();
    rec.lang = lang === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = "";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
      }
      setInput(finalText + interim);
    };
    rec.onerror = () => { setListening(false); eqRef.current?.setMode("idle"); stopMicLevel(); };
    rec.onend = () => {
      setListening(false);
      eqRef.current?.setMode("idle");
      stopMicLevel();
      if (finalText.trim()) send(finalText);
    };
    recRef.current = rec;
    rec.start();
    setListening(true);
    eqRef.current?.setMode("listening");
    startMicLevel();
  }

  async function requestCall() {
    if (!profile?.phone) { setToast(t.noPhone); return; }
    try {
      const res = await fetch("/api/call/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: profile.phone, lang }),
      });
      if (res.status === 503 || res.status === 404) { setToast(t.callSoon); return; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setToast(data?.error || t.callSoon); return; }
      setToast(lang === "hi" ? "Call aa raha hai! Phone uthaiye." : "Calling you now! Pick up your phone.");
    } catch {
      setToast(t.callSoon);
    }
  }

  useEffect(() => () => { recRef.current?.abort?.(); stopMicLevel(); window.speechSynthesis?.cancel(); }, []);

  return (
    <div className={`sv mode-${mode}`}>
      <div className="sv-glow" aria-hidden="true" />
      <canvas ref={canvasRef} className="sv-eq" aria-hidden="true" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={silRef} className="sv-sil" src={SILHOUETTE} alt="" aria-hidden="true" onError={(e) => (e.currentTarget.style.display = "none")} />

      <nav className="sv-nav">
        <Link href="/" className="sv-logo"><Logo /><span>Sarkari Saathi</span></Link>
        <div className="sv-toggle" role="radiogroup" aria-label="Mode">
          <button role="radio" aria-checked={mode === "voice"} className={mode === "voice" ? "on" : ""} onClick={() => setMode("voice")}>{t.voice}</button>
          <button role="radio" aria-checked={mode === "text"} className={mode === "text" ? "on" : ""} onClick={() => { setMode("text"); window.speechSynthesis?.cancel(); }}>{t.text}</button>
        </div>
        <button className="sv-callbtn" onClick={requestCall}>{t.call}</button>
      </nav>

      <header className="sv-head">
        <h1><span>{t.h1a}</span> {t.h1b}</h1>
        <p>{t.sub}</p>
      </header>

      <aside className={`sv-card sv-profile ${callFocus ? "focus" : ""}`}>
        <div className="sv-ptop">
          <span className="sv-pico"><Logo /></span>
          <div>
            <b>{t.profile}</b>
            <small>{profile ? `${profile.name} · ${profile.state}` : "—"}</small>
          </div>
          <Link href="/login" className="sv-change">{t.change}</Link>
        </div>
        <button className="sv-deploy" onClick={requestCall}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" fill="currentColor" /></svg>
          {t.call}
        </button>
        <small className="sv-callsub">{t.callSub(profile?.phone ?? "")}</small>
      </aside>

      <section className="sv-card sv-chat" aria-label="Chat">
        <div className="sv-tools" aria-hidden="true">
          <span className="dot" /><span className="dot" /><span className="dot" />
          <em>{listening ? t.listening : busy ? "…" : "Saathi"}</em>
        </div>
        <div className="sv-list" ref={listRef} aria-live="polite">
          {msgs.map((m, i) => (
            <div key={i} className={`sv-msg ${m.role}`}>{m.text}</div>
          ))}
          {busy && <div className="sv-msg saathi typing"><i /><i /><i /></div>}
        </div>
        {msgs.length <= 1 && (
          <div className="sv-chips">
            {t.chips.map((c) => <button key={c} onClick={() => send(c)}>{c}</button>)}
          </div>
        )}
        <form className="sv-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={mode === "voice" ? t.tapMic : t.placeholder} aria-label={t.placeholder} />
          <button type="submit" className="sv-send" aria-label="Send" disabled={!input.trim() || busy}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
          </button>
          <button type="button" className={`sv-mic ${listening ? "live" : ""}`} onClick={toggleMic} aria-label={listening ? "Stop" : "Speak"} aria-pressed={listening}>
            <span className="sv-ring" ref={micRingRef} />
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3" fill="currentColor" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </form>
      </section>

      {toast && <div className="sv-toast" role="status">{toast}</div>}
    </div>
  );
}
