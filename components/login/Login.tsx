"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { pixelSvg } from "../pixel-icons";
import { Logo } from "../Logo";
import LangSwitch from "../LangSwitch";
import { LOGIN, useLang } from "../i18n";
import { loadProfile, saveProfile, type Profile } from "../profile";
import "./login.css";

const STATES = ["Punjab", "Haryana", "Himachal Pradesh", "Delhi", "Rajasthan", "Uttar Pradesh", "Bihar", "Madhya Pradesh", "Maharashtra", "Other"];
const TILES = ["passport", "wheat", "hospital", "house", "document", "rupee", "cap", "phone", "bank"];

export default function Login() {
  const router = useRouter();
  const [lang, setLang] = useLang();
  const t = LOGIN[lang];
  const [p, setP] = useState<Profile>({ name: "", phone: "", lang: "hi", state: "Punjab" });
  const [err, setErr] = useState("");

  useEffect(() => {
    const saved = loadProfile();
    if (saved) setP(saved);
  }, []);

  const set = (k: keyof Profile) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setP({ ...p, [k]: k === "phone" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value } as Profile);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!p.name.trim()) return setErr(t.errName);
    if (p.phone && p.phone.length !== 10) return setErr(t.errPhone);
    saveProfile({ ...p, name: p.name.trim(), lang });
    router.push("/saathi");
  }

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
        <form className="lg-form" onSubmit={submit} noValidate>
          <LangSwitch lang={lang} onChange={(l) => { setLang(l); setErr(""); }} className="lg-lang" />
          <h1>{t.title}</h1>
          <p className="lg-sub">{t.sub}</p>

          <label>
            <span>{t.name}</span>
            <input value={p.name} onChange={set("name")} placeholder={t.namePh} autoComplete="name" />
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

          <button type="submit" className="lg-go">
            {t.go}
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <p className="lg-note">{t.note}</p>
        </form>
      </main>
    </div>
  );
}
