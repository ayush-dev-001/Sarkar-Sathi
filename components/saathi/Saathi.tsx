"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import { Logo } from "../Logo";
import { pixelSvg } from "../pixel-icons";
import LangSwitch from "../LangSwitch";
import { SAATHI, CARDS, LANG_NAME_FOR_AGENT, useLang, type Lang } from "../i18n";
import { ChecklistCard, CentresCard, DocCard } from "./Cards";
import { loadProfile, saveProfile, type Profile } from "../profile";
import "./saathi.css";

// Session ended (logged out elsewhere or expired)? Send the user back to login.
function needsLogin(res: Response) {
  if (res.status !== 401) return false;
  window.location.href = "/login?next=/saathi";
  return true;
}

type Card = { type: "checklist" | "centres" | "doc"; data: any };
type Msg = { role: "user" | "saathi"; text: string; via?: "voice" | "text"; error?: boolean; card?: Card; img?: string; retry?: string };

// floating pixel icons in the stage background: [icon, left %, top %, size px, duration s, delay s]
const FLOAT: [string, number, number, number, number, number][] = [
  ["passport", 8, 14, 38, 16, 0], ["wheat", 84, 10, 34, 19, -4], ["hospital", 12, 70, 36, 21, -9],
  ["rupee", 86, 62, 34, 17, -2], ["house", 70, 84, 30, 23, -12], ["document", 26, 88, 28, 20, -6], ["phone", 52, 6, 28, 18, -10],
];

/* eslint-disable @typescript-eslint/no-explicit-any */

function Icon({ name }: { name: "phone" | "end" | "mic" | "micOff" | "send" | "back" | "camera" }) {
  const p: Record<string, ReactNode> = {
    phone: <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" fill="currentColor" />,
    end: <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.996.996 0 0 1 0-1.41C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 0 0-2.67-1.85.996.996 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z" fill="currentColor" />,
    mic: <><rect x="9" y="3" width="6" height="12" rx="3" fill="currentColor" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
    micOff: <><rect x="9" y="3" width="6" height="12" rx="3" fill="currentColor" opacity=".35" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M4 4l16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
    send: <path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
    back: <path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
    camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true">{p[name]}</svg>;
}

function SaathiInner() {
  const [lang, setLang] = useLang();
  const t = SAATHI[lang];
  const [profile, setProfile] = useState<Profile | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [toast, setToast] = useState("");
  const [callFocus, setCallFocus] = useState(false);
  const [starting, setStarting] = useState(false);
  const orbRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastTyped = useRef("");
  const fileRef = useRef<HTMLInputElement>(null);
  const c = CARDS[lang];
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;

  const addOrMerge = useCallback((m: Msg) => {
    setMsgs((prev) => {
      const last = prev[prev.length - 1];
      // voice transcripts can arrive as growing partials: replace instead of duplicating
      if (last && last.role === m.role && last.via === "voice" && m.via === "voice" && (m.text.startsWith(last.text) || last.text.startsWith(m.text))) {
        return [...prev.slice(0, -1), { ...m, text: m.text.length >= last.text.length ? m.text : last.text }];
      }
      return [...prev, m];
    });
  }, []);

  const conversation = useConversation({
    micMuted,
    onMessage: (p: any) => {
      const text = String(p?.message ?? p?.text ?? "").trim();
      if (!text) return;
      const src = String(p?.source ?? p?.role ?? "").toLowerCase();
      const role: Msg["role"] = src === "user" ? "user" : "saathi";
      if (role === "user" && text === lastTyped.current) return; // typed text we already showed
      addOrMerge({ role, text, via: "voice" });
    },
    onError: (e: any) => {
      console.error("voice error", e);
      setToast(`${SAATHI[langRef.current].voiceFail}${e?.message ? ": " + e.message : typeof e === "string" ? ": " + e : ""}`);
    },
  } as any);

  const status: string = (conversation as any).status ?? "disconnected";
  const connected = status === "connected";
  const speaking = !!(conversation as any).isSpeaking;

  // profile + greeting (greeting re-written when language changes and nothing has been said yet)
  useEffect(() => {
    const p = loadProfile();
    setProfile(p);
    // The server is the source of truth for the profile (new device, or edited elsewhere).
    fetch("/api/auth/me")
      .then(async (r) => {
        if (needsLogin(r) || !r.ok) return;
        const d = await r.json();
        if (!d.profile?.name) { window.location.href = "/login?next=/saathi"; return; }
        const sp: Profile = { name: d.profile.name, phone: d.profile.phone || "", state: d.profile.state || "", lang: (d.profile.lang || "hi") as Profile["lang"] };
        saveProfile(sp);
        setProfile(sp);
      })
      .catch(() => null);
    if (window.location.hash === "#call") setCallFocus(true);
  }, []);
  useEffect(() => {
    const first = profile?.name?.split(" ")[0];
    setMsgs((prev) => (prev.length <= 1 ? [{ role: "saathi", text: SAATHI[lang].hello.replace("{n}", first ? " " + first : "") }] : prev));
    if (profile && profile.lang !== lang) saveProfile({ ...profile, lang });
  }, [lang, profile]);

  // orb reacts to the live voice level
  useEffect(() => {
    let raf = 0;
    let smooth = 0;
    const loop = () => {
      let v = 0;
      try {
        if (connected) v = speaking ? (conversation as any).getOutputVolume?.() ?? 0 : (conversation as any).getInputVolume?.() ?? 0;
      } catch {
        v = 0;
      }
      smooth += (Math.min(1, v * 1.8) - smooth) * 0.25;
      orbRef.current?.style.setProperty("--lv", smooth.toFixed(3));
      orbRef.current?.parentElement?.style.setProperty("--lv", smooth.toFixed(3));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [connected, speaking, conversation]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), toast.length > 80 ? 9000 : 5000);
    return () => window.clearTimeout(id);
  }, [toast]);

  async function startVoice() {
    if (starting) return;
    setStarting(true);
    try {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        s.getTracks().forEach((x) => x.stop());
      } catch {
        setToast(t.micDenied);
        return;
      }
      const res = await fetch("/api/agent/session");
      if (needsLogin(res)) return;
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `server ${res.status}`);
      const opts: any = data.conversationToken
        ? { conversationToken: data.conversationToken, connectionType: "webrtc" }
        : data.signedUrl
          ? { signedUrl: data.signedUrl, connectionType: "websocket" }
          : { agentId: data.agentId };
      await (conversation as any).startSession(opts);
      const p = profile;
      const ctx = `User details from the app: name=${p?.name || "-"}, state=${p?.state || "-"}. Preferred language: ${LANG_NAME_FOR_AGENT[langRef.current]}. Reply in that language.`;
      try {
        (conversation as any).sendContextualUpdate?.(ctx);
      } catch {
        /* optional */
      }
    } catch (e) {
      setToast(`${t.voiceFail}: ${(e as Error).message}`);
    } finally {
      setStarting(false);
    }
  }

  async function endVoice() {
    try {
      await (conversation as any).endSession();
    } catch {
      /* already closed */
    }
  }

  const send = useCallback(
    async (text: string, isRetry = false) => {
      const q = text.trim();
      if (!q || busy) return;
      setInput("");
      if (connected) {
        lastTyped.current = q;
        setMsgs((m) => [...m, { role: "user", text: q, via: "text" }]);
        try {
          (conversation as any).sendUserMessage(q);
        } catch (e) {
          setToast((e as Error).message);
        }
        return;
      }
      let base = msgs.filter((m) => !m.error);
      if (isRetry && base.length && base[base.length - 1].role === "user" && base[base.length - 1].text === q) base = base.slice(0, -1);
      const next: Msg[] = [...base, { role: "user", text: q, via: "text" }];
      setMsgs(next);
      setBusy(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: next.filter((m) => !m.card && !m.img).map((m) => ({ role: m.role, text: m.text })), profile: { ...profile, lang } }),
        });
        if (needsLogin(res)) return;
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.reply) {
          const cards: Msg[] = (Array.isArray(data.cards) ? data.cards : []).map((cd: Card) => ({ role: "saathi", text: "", via: "text", card: cd }));
          setMsgs((m) => [...m, { role: "saathi", text: String(data.reply), via: "text" }, ...cards]);
        }
        else {
          if (data?.debug) console.warn("chat error:", data.debug);
          setMsgs((m) => [...m, { role: "saathi", text: t.busyRetry, via: "text", error: true, retry: q }]);
        }
      } catch (e) {
        console.warn("chat error:", e);
        setMsgs((m) => [...m, { role: "saathi", text: t.busyRetry, via: "text", error: true, retry: q }]);
      } finally {
        setBusy(false);
      }
    },
    [busy, connected, conversation, lang, msgs, profile, t]
  );

  // Gemini Vision document check: resize in the browser, send once, never stored
  async function checkDocument(file: File) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((ok, bad) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = bad;
        im.src = url;
      });
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
      const dataUrl = cv.toDataURL("image/jpeg", 0.82);
      setMsgs((m) => [...m, { role: "user", text: c.docBtn, img: dataUrl, via: "text" }]);
      setBusy(true);
      const res = await fetch("/api/doc-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: dataUrl }) });
      if (needsLogin(res)) return;
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.verdict) setMsgs((m) => [...m, { role: "saathi", text: "", via: "text", card: { type: "doc", data: data.verdict } }]);
      else setMsgs((m) => [...m, { role: "saathi", text: `${c.docFail}. ${t.busyRetry}`, via: "text", error: true }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "saathi", text: `${c.docFail} (${(e as Error).message})`, via: "text", error: true }]);
    } finally {
      URL.revokeObjectURL(url);
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function requestCall() {
    if (!profile?.phone) return setToast(t.noPhone);
    try {
      const res = await fetch("/api/call/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: profile.phone, lang }),
      });
      if (needsLogin(res)) return;
      const data = await res.json().catch(() => ({}));
      if (res.status === 503) return setToast(t.callSoon);
      if (res.status === 403 && data?.code === "not_allowed") return setToast(t.callTrial);
      if (!res.ok) return setToast(data?.error || t.callSoon);
      setToast(t.callOk);
    } catch {
      setToast(t.callSoon);
    }
  }

  const stateText = starting || status === "connecting" ? t.connecting : connected ? (speaking ? t.speaking : t.listening) : t.tapToTalk;
  const chips = t.chips.split("|");

  return (
    <div className={`sv ${connected ? "is-live" : ""} ${speaking ? "is-speaking" : ""}`} lang={lang}>
      <header className="sv-top">
        <div className="sv-top-l">
          <Link href="/" className="sv-back" aria-label="Home"><Icon name="back" /></Link>
          <Link href="/" className="sv-logo"><Logo /><span>Sarkari Saathi</span></Link>
        </div>
        <div className="sv-top-c">
          <span className={`sv-dot ${connected ? "on" : ""}`} />
          <span>{connected ? (speaking ? t.speaking : t.listening) : "Saathi"}</span>
        </div>
        <div className="sv-top-r">
          <LangSwitch lang={lang} onChange={setLang} className="sv-lang" />
          <button className={`sv-callme ${callFocus ? "focus" : ""}`} onClick={requestCall}>
            <Icon name="phone" />
            <span>{t.call}</span>
          </button>
        </div>
      </header>

      <main className="sv-main">
        <section className="sv-stage" aria-label="Voice">
          <div className="sv-bg" aria-hidden="true">
            <span className="aur a1" />
            <span className="aur a2" />
            <span className="aur a3" />
            {FLOAT.map(([ic, x, y, sz, dur, del]) => (
              <span key={ic} className="fl" style={{ left: `${x}%`, top: `${y}%`, width: sz, height: sz, animationDuration: `${dur}s`, animationDelay: `${del}s` }} dangerouslySetInnerHTML={{ __html: pixelSvg(ic) }} />
            ))}
          </div>
          <div className="sv-orb-wrap">
            <span className="sv-ring r1" aria-hidden="true" />
            <span className="sv-ring r2" aria-hidden="true" />
            <span className="sv-ring r3" aria-hidden="true" />
            <span className="sv-halo" aria-hidden="true" />
            <div className="sv-orb" ref={orbRef}>
              <span className="o1" />
              <span className="o2" />
              <span className="o3" />
              <span className="o4" />
              <span className="shine" />
              <span className="grain" />
            </div>
            <button
              className={`sv-callbtn ${connected ? "live" : ""}`}
              onClick={connected ? endVoice : startVoice}
              disabled={starting || status === "connecting"}
              aria-label={connected ? t.end : t.tapToTalk}
            >
              <Icon name={connected ? "end" : "mic"} />
            </button>
          </div>
          <p className="sv-state" aria-live="polite">{stateText}</p>
          <div className="sv-controls">
            <button onClick={() => setMicMuted((m) => !m)} disabled={!connected} aria-pressed={micMuted}>
              <Icon name={micMuted ? "micOff" : "mic"} />
              <span>{micMuted ? t.unmute : t.mute}</span>
            </button>
            {profile && (
              <span className="sv-who">
                {profile.name} · {profile.state} · <Link href="/login">{t.change}</Link>
              </span>
            )}
          </div>
        </section>

        <section className="sv-chat" aria-label="Chat">
          <div className="sv-list" ref={listRef} aria-live="polite">
            {msgs.map((m, i) =>
              m.role === "saathi" ? (
                <div key={i} className={`sv-row ai ${m.error ? "err" : ""} ${m.card ? "has-card" : ""}`}>
                  <span className="sv-ava" aria-hidden="true" />
                  {m.card ? (
                    m.card.type === "checklist" ? <ChecklistCard data={m.card.data} lang={lang} /> : m.card.type === "centres" ? <CentresCard data={m.card.data} lang={lang} /> : <DocCard data={m.card.data} lang={lang} />
                  ) : (
                    <p>
                      {m.text}
                      {m.retry && (
                        <button className="sv-retry" onClick={() => send(m.retry!, true)} disabled={busy}>
                          ↻ {t.retry}
                        </button>
                      )}
                    </p>
                  )}
                </div>
              ) : (
                <div key={i} className="sv-row me">
                  {m.img ? (
                    <figure className="sv-docimg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.img} alt="" />
                      <figcaption>{m.text}</figcaption>
                    </figure>
                  ) : (
                    <p>{m.text}</p>
                  )}
                </div>
              )
            )}
            {busy && (
              <div className="sv-row ai">
                <span className="sv-ava" aria-hidden="true" />
                <p className="typing" aria-label={t.typing}><i /><i /><i /></p>
              </div>
            )}
          </div>
          {msgs.length <= 1 && (
            <div className="sv-chips">
              {chips.map((x) => <button key={x} onClick={() => send(x)}>{x}</button>)}
              <button className="chip-doc" onClick={() => fileRef.current?.click()}>📷 {c.docBtn}</button>
            </div>
          )}
          <form className="sv-compose" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder={t.placeholder}
              rows={2}
              aria-label={t.placeholder}
            />
            <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) checkDocument(f); }} />
            <button type="button" className="sv-cam" onClick={() => fileRef.current?.click()} disabled={busy} aria-label={c.docBtn} title={c.docBtn}>
              <Icon name="camera" />
            </button>
            <button type="submit" className="sv-send" disabled={!input.trim() || busy} aria-label={t.send}>
              <Icon name="send" />
            </button>
          </form>
        </section>
      </main>

      {toast && <div className="sv-toast" role="status">{toast}</div>}
    </div>
  );
}

export default function Saathi() {
  return (
    <ConversationProvider>
      <SaathiInner />
    </ConversationProvider>
  );
}
