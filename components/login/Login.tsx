"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { pixelSvg } from "../pixel-icons";
import { Logo } from "../Logo";
import LangSwitch from "../LangSwitch";
import { AUTH, LOGIN, useLang } from "../i18n";
import { loadProfile, saveProfile, type Profile } from "../profile";
import "./login.css";

const STATES = ["Punjab", "Haryana", "Himachal Pradesh", "Delhi", "Rajasthan", "Uttar Pradesh", "Bihar", "Madhya Pradesh", "Maharashtra", "Other"];
const TILES = ["passport", "wheat", "hospital", "house", "document", "rupee", "cap", "phone", "bank"];

export default function Login() {
  const router = useRouter();
  const [lang, setLang] = useLang();
  const t = LOGIN[lang];
  const a = AUTH[lang];
  const [step, setStep] = useState<"loading" | "email" | "code" | "profile">("loading");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [p, setP] = useState<Profile>({ name: "", phone: "", lang: "hi", state: "Punjab" });
  const [err, setErr] = useState("");

  const next = () => {
    const n = new URLSearchParams(window.location.search).get("next") || "/saathi";
    return n.startsWith("/") && !n.startsWith("//") ? n : "/saathi";
  };
  const errFor = (status: number, error?: string) =>
    status === 429 ? a.errTooMany : status === 503 ? a.errConfig : error === "wrong_code" ? a.errWrong : error === "bad_email" ? a.errEmail : error === "bad_code" ? a.errCode : a.errSend;

  // Already signed in? Go straight to the profile step (pre-filled).
  useEffect(() => {
    const saved = loadProfile();
    if (saved) setP(saved);
    fetch("/api/auth/me")
      .then(async (r) => {
        if (!r.ok) return setStep("email");
        const d = await r.json();
        if (d.profile) {
          const prof = { name: d.profile.name || "", phone: d.profile.phone || "", state: d.profile.state || "Punjab", lang: (d.profile.lang || lang) as Profile["lang"] };
          setP(prof);
          saveProfile(prof);
        }
        setStep("profile");
      })
      .catch(() => setStep("email"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  async function post(url: string, body: unknown, method = "POST") {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { r, d: await r.json().catch(() => ({})) };
  }

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return setErr(a.errEmail);
    setBusy(true); setErr("");
    try {
      const { r, d } = await post("/api/auth/otp", { email: em });
      if (!r.ok) return setErr(errFor(r.status, d.error));
      setEmail(em); setCode(""); setCooldown(60); setStep("code");
    } catch { setErr(a.errNet); } finally { setBusy(false); }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6,10}$/.test(code)) return setErr(a.errCode);
    setBusy(true); setErr("");
    try {
      const { r, d } = await post("/api/auth/verify", { email, code });
      if (!r.ok) return setErr(errFor(r.status, d.error));
      if (d.profile?.name) {
        const prof = { name: d.profile.name, phone: d.profile.phone || "", state: d.profile.state || "Punjab", lang: (d.profile.lang || lang) as Profile["lang"] };
        saveProfile(prof);
        return router.push(next());
      }
      setStep("profile");
    } catch { setErr(a.errNet); } finally { setBusy(false); }
  }

  const set = (k: keyof Profile) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setP({ ...p, [k]: k === "phone" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value } as Profile);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!p.name.trim()) return setErr(t.errName);
    if (p.phone && p.phone.length !== 10) return setErr(t.errPhone);
    setBusy(true); setErr("");
    try {
      const prof = { ...p, name: p.name.trim(), lang };
      const { r, d } = await post("/api/profile", prof, "PUT");
      if (r.status === 401) return setStep("email");
      if (!r.ok) return setErr(r.status === 429 ? a.errTooMany : a.errSave);
      saveProfile({ ...prof, phone: d.profile?.phone || "" });
      router.push(next());
    } catch { setErr(a.errNet); } finally { setBusy(false); }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    try { window.localStorage.removeItem("ss_profile"); } catch { /* ignore */ }
    setP({ name: "", phone: "", lang, state: "Punjab" }); setEmail(""); setCode(""); setErr(""); setStep("email");
  }

  const goIcon = <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

  return (
    <div className="lg" lang={lang}>
      <aside className="lg-art">
        <Link href="/" className="lg-logo" aria-label="Sarkari Saathi home"><Logo /><span>Sarkari Saathi</span></Link>
        <div className="lg-tiles" aria-hidden="true">
          {TILES.map((x, i) => (
            <span key={x} className="lg-tile" style={{ animationDelay: `${i * 70}ms` }} dangerouslySetInnerHTML={{ __html: pixelSvg(x) }} />
          ))}
        </div>
        <h2>{t.hello} <span>{t.helloSub}</span> {t.brand}</h2>
        <p>{t.privacy}</p>
      </aside>

      <main className="lg-main">
        {step === "loading" && <div className="lg-form"><p className="lg-sub">{a.wait}</p></div>}

        {step === "email" && (
          <form className="lg-form" onSubmit={sendCode} noValidate>
            <LangSwitch lang={lang} onChange={(l) => { setLang(l); setErr(""); }} className="lg-lang" />
            <h1>{a.emailTitle}</h1>
            <p className="lg-sub">{a.emailSub}</p>
            <label>
              <span>{a.email}</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value.slice(0, 254))} placeholder={a.emailPh} autoComplete="email" inputMode="email" autoFocus />
            </label>
            {err && <p className="lg-err" role="alert">{err}</p>}
            <button type="submit" className="lg-go" disabled={busy}>{busy ? a.wait : a.send}{goIcon}</button>
          </form>
        )}

        {step === "code" && (
          <form className="lg-form" onSubmit={verify} noValidate>
            <LangSwitch lang={lang} onChange={(l) => { setLang(l); setErr(""); }} className="lg-lang" />
            <h1>{a.codeTitle}</h1>
            <p className="lg-sub">{a.codeSub.replace("{e}", email)}</p>
            <label>
              <span>{a.code}</span>
              <input className="lg-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" autoFocus />
            </label>
            {err && <p className="lg-err" role="alert">{err}</p>}
            <button type="submit" className="lg-go" disabled={busy}>{busy ? a.wait : a.verify}{goIcon}</button>
            <div className="lg-row">
              <button type="button" className="lg-link" onClick={() => { setStep("email"); setErr(""); }}>{a.changeEmail}</button>
              {cooldown > 0 ? <span className="lg-note">{a.resendIn.replace("{s}", String(cooldown))}</span> : <button type="button" className="lg-link" onClick={() => sendCode()} disabled={busy}>{a.resend}</button>}
            </div>
          </form>
        )}

        {step === "profile" && (
          <form className="lg-form" onSubmit={submit} noValidate>
            <LangSwitch lang={lang} onChange={(l) => { setLang(l); setErr(""); }} className="lg-lang" />
            <h1>{a.profileTitle}</h1>
            <p className="lg-sub">{t.sub}</p>
            <label>
              <span>{t.name}</span>
              <input value={p.name} onChange={set("name")} placeholder={t.namePh} autoComplete="name" maxLength={60} />
            </label>
            <label>
              <span>{t.phone}</span>
              <div className="lg-phone">
                <b>+91</b>
                <input value={p.phone} onChange={set("phone")} inputMode="numeric" placeholder="98XXXXXXXX" autoComplete="tel-national" />
              </div>
              <small className="lg-hint">ⓘ {t.phoneHint}</small>
            </label>
            <label>
              <span>{t.state}</span>
              <select value={p.state} onChange={set("state")}>
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            {err && <p className="lg-err" role="alert">{err}</p>}
            <button type="submit" className="lg-go" disabled={busy}>{busy ? a.wait : t.go}{goIcon}</button>
            <div className="lg-row">
              <span className="lg-note">{t.note}</span>
              <button type="button" className="lg-link" onClick={logout}>{a.logout}</button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
