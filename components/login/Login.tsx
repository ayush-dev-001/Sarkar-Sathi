"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { pixelSvg } from "../pixel-icons";
import { Logo } from "../Logo";
import { loadProfile, saveProfile, type Profile } from "../profile";
import "./login.css";

const STATES = ["Punjab", "Haryana", "Himachal Pradesh", "Delhi", "Rajasthan", "Uttar Pradesh", "Bihar", "Madhya Pradesh", "Maharashtra", "Other"];
const TILES = ["passport", "wheat", "hospital", "house", "document", "rupee", "cap", "phone", "bank"];

export default function Login() {
  const router = useRouter();
  const [p, setP] = useState<Profile>({ name: "", phone: "", lang: "hi", state: "Punjab" });
  const [err, setErr] = useState("");

  useEffect(() => {
    const saved = loadProfile();
    if (saved) setP(saved);
  }, []);

  const hi = p.lang === "hi";
  const set = (k: keyof Profile) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setP({ ...p, [k]: k === "phone" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value } as Profile);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!p.name.trim()) return setErr(hi ? "Apna naam likhiye" : "Please enter your name");
    if (p.phone && p.phone.length !== 10) return setErr(hi ? "Phone number 10 digit ka hona chahiye" : "Phone number must be 10 digits");
    saveProfile({ ...p, name: p.name.trim() });
    router.push("/saathi");
  }

  return (
    <div className="lg">
      <aside className="lg-art">
        <Link href="/" className="lg-logo" aria-label="Sarkari Saathi home"><Logo /><span>Sarkari Saathi</span></Link>
        <div className="lg-tiles" aria-hidden="true">
          {TILES.map((t, i) => (
            <span key={t} className="lg-tile" style={{ animationDelay: `${i * 70}ms` }} dangerouslySetInnerHTML={{ __html: pixelSvg(t) }} />
          ))}
        </div>
        <h2>{hi ? <>Namaste! <span>Main aapka</span> Sarkari Saathi.</> : <>Namaste! <span>I am your</span> Sarkari Saathi.</>}</h2>
        <p>{hi ? "Aapki jaankari sirf is browser mein rehti hai. Koi document, Aadhaar ya bank detail nahi maangenge." : "Your details stay in this browser only. We never ask for documents, Aadhaar or bank details."}</p>
      </aside>

      <main className="lg-main">
        <form className="lg-form" onSubmit={submit} noValidate>
          <div className="lg-lang" role="radiogroup" aria-label="Language">
            <button type="button" role="radio" aria-checked={hi} className={hi ? "on" : ""} onClick={() => setP({ ...p, lang: "hi" })}>हिंदी / Hinglish</button>
            <button type="button" role="radio" aria-checked={!hi} className={!hi ? "on" : ""} onClick={() => setP({ ...p, lang: "en" })}>English</button>
          </div>
          <h1>{hi ? "Shuru karte hain" : "Let's get started"}</h1>
          <p className="lg-sub">{hi ? "Bas teen cheezein, phir Saathi aapse baat karega." : "Just three things, then Saathi will talk with you."}</p>

          <label>
            <span>{hi ? "Aapka naam" : "Your name"}</span>
            <input value={p.name} onChange={set("name")} placeholder={hi ? "jaise: Ramesh Kumar" : "e.g. Ramesh Kumar"} autoComplete="name" />
          </label>
          <label>
            <span>{hi ? "Phone number (call ke liye, optional)" : "Phone number (for the call, optional)"}</span>
            <div className="lg-phone">
              <b>+91</b>
              <input value={p.phone} onChange={set("phone")} inputMode="numeric" placeholder="98XXXXXXXX" autoComplete="tel-national" />
            </div>
          </label>
          <label>
            <span>{hi ? "Aapka state" : "Your state"}</span>
            <select value={p.state} onChange={set("state")}>
              {STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>

          {err && <p className="lg-err" role="alert">{err}</p>}

          <button type="submit" className="lg-go">
            {hi ? "Aage badhein" : "Continue"}
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <p className="lg-note">{hi ? "Demo login: koi OTP ya password nahi." : "Demo login: no OTP or password."}</p>
        </form>
      </main>
    </div>
  );
}
