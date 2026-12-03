"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { startLanding } from "./engine";
import { Logo } from "../Logo";
import LangSwitch from "../LangSwitch";
import { LANDING, useLang, type Lang, type MItem } from "../i18n";
import "./landing.css";

function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const SPARK = "M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z";

function Words({ list, cls }: { list: [string, string][]; cls: string }) {
  return (
    <>
      {list.map(([t, g], i) =>
        t === "__chip" ? (
          <span key={i}>
            <span className={`${cls} chip`} aria-hidden="true"><span className="chip-in" /></span>{" "}
          </span>
        ) : (
          <span key={i}>
            <span className={`${cls}${g ? " g" : ""}`}>{t}</span>{" "}
          </span>
        )
      )}
    </>
  );
}

function ManifestoItem({ it }: { it: MItem }) {
  switch (it.k) {
    case "w":
    case "g":
      return <span className={`mw${it.k === "g" ? " g" : ""}`}>{it.t}</span>;
    case "lbl":
      return <span className={`ms lbl${it.small ? " sm" : ""}${it.dot ? " dot" : ""}`} data-rot={it.rot} style={{ background: it.bg }}>{it.t}</span>;
    case "stack":
      return (
        <div className="mstack">
          <span className="ms lbl dot" data-rot={it.a.rot} style={{ background: it.a.bg }}>{it.a.t}</span>
          <span className="ms lbl sm" data-rot={it.b.rot} style={{ background: it.b.bg }}>{it.b.t}</span>
        </div>
      );
    case "tile":
      return <span className={`ms tile${it.big ? " big" : ""}`} data-rot={it.rot} data-icon={it.icon} style={{ background: it.bg }} />;
    case "spark":
      return <span className={`ms spark${it.small ? " sm" : ""}`} data-rot="0"><svg viewBox="0 0 20 20"><path d={SPARK} fill="#F4E3D3" /></svg></span>;
  }
}

function LandingInner({ lang, setLang, skipIntro }: { lang: Lang; setLang: (l: Lang) => void; skipIntro: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const T = LANDING[lang];
  useEffect(() => (ref.current ? startLanding(ref.current, { skipIntro }) : undefined), [skipIntro]);

  return (
    <div className="ld" ref={ref} lang={lang}>
      <nav className="nav">
        <a href="#" className="logo" data-intro="logo" data-jump="top" aria-label="Sarkari Saathi home">
          <Logo />
        </a>
        <div className="links">
          <a href="#" className="cur" data-intro="link" data-i="0" data-jump="top">{T.nav[0]}</a>
          <a href="#" data-intro="link" data-i="1" data-jump="0.2">{T.nav[1]}</a>
          <a href="#" data-intro="link" data-i="2" data-jump="0.45">{T.nav[2]}</a>
          <a href="#" data-intro="link" data-i="3" data-jump="0.8">{T.nav[3]}</a>
          <a href="#" data-intro="link" data-i="4" data-jump="manifesto">{T.nav[4]}</a>
        </div>
        <div className="nav-right">
          <LangSwitch lang={lang} onChange={setLang} className="ld-lang" compact />
          <Link href="/login" className="btn-dark" data-intro="btn">
            {T.cta} <Arrow />
          </Link>
        </div>
      </nav>

      <section id="story">
        <header className="hero">
          <h1 className="hl" aria-label="Sarkari Saathi" />
          <p className="hero-sub">{T.heroSub}</p>
          <svg className="plane" viewBox="0 0 64 64" aria-hidden="true">
            <path d="M6 30 58 8 44 56 32 38z" fill="#fff" stroke="#1F2430" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M58 8 32 38l-4 14 4-14" fill="#DCE5EE" stroke="#1F2430" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
        </header>

        <div className="stage">
          <div className="process">
            <h2 className="ph">
              <Words list={T.process.l1} cls="w" />
              <br />
              <Words list={T.process.l2} cls="w" />
            </h2>
            <p className="psub">{T.process.sub}</p>
            <Link href="/login" className="btn-dark pbtn">
              {T.process.btn} <Arrow />
            </Link>
          </div>

          <div className="cards" />

          <div className="sky">
            <div className="sky-bg">
              <span className="cloud c1" />
              <span className="cloud c2" />
              <span className="cloud c3" />
              <span className="cloud c4" />
              <span className="sun" />
            </div>
            <div className="phone-wrap">
              <div className="phone">
                <div className="screen">
                  <span className="notch" />
                  <span className="incoming">Incoming call</span>
                  <div className="avatar">
                    <span className="ring r1" />
                    <span className="ring r2" />
                    <span className="av-in"><Logo /></span>
                  </div>
                  <b className="caller">Sarkari Saathi</b>
                  <span className="caller-sub">हिंदी · English · తెలుగు</span>
                  <div className="call-btns">
                    <span className="cbtn no" />
                    <span className="cbtn yes" />
                  </div>
                </div>
              </div>
            </div>
            <div className="skyw tl">
              {T.skyTop.map(([t, g], i) => <span key={i}><span className={`sw${g ? " g" : ""}`}>{t}</span> </span>)}
            </div>
            <div className="skyw br">
              {T.skyBottom.map(([t, g], i) => <span key={i}><span className={`sw${g ? " g" : ""}`}>{t}</span> </span>)}
            </div>
          </div>

          <div className="blackout" />
        </div>
      </section>

      <section id="manifesto">
        <div className="mstage">
          <div className="track">
            <div className="mintro">
              <div className="mrow">{T.intro.r1.map(([t, g], i) => <span key={i} className={`mw${g ? " g" : ""}`}>{t}</span>)}</div>
              <div className="mrow">{T.intro.r2.map(([t, g], i) => <span key={i} className={`mw${g ? " g" : ""}`}>{t}</span>)}</div>
              <span className="ms lbl sm" data-rot="-6" style={{ background: "#EFCEBE", top: "-.95em", left: 0 }}>{T.intro.labels[0]}</span>
              <span className="ms lbl sm" data-rot="-4" style={{ background: "#EBC9AE", top: "-1.1em", left: "3.4em" }}>{T.intro.labels[1]}</span>
              <span className="ms lbl sm" data-rot="4" style={{ background: "#BAD9E6", bottom: "-1em", left: ".6em" }}>{T.intro.labels[2]}</span>
            </div>
            {T.items.map((it, i) => <ManifestoItem key={i} it={it} />)}
            <span className="mspacer" />
          </div>
        </div>
      </section>

      <section className="final">
        <h2>{T.final.h}</h2>
        <p>{T.final.p}</p>
        <div className="final-btns">
          <Link href="/login" className="btn-light">{T.final.a} <Arrow /></Link>
          <Link href="/saathi#call" className="btn-ghost">{T.final.b}</Link>
        </div>
        <small>{T.final.small}</small>
      </section>
    </div>
  );
}

export default function Landing() {
  const [lang, setLang, ready] = useLang();
  const first = useRef<Lang | null>(null);
  if (ready && first.current === null) first.current = lang;
  if (!ready) return <div className="ld" style={{ minHeight: "100vh" }} />;
  // Remount on language change (engine mutates the DOM); skip the intro after the first view
  return <LandingInner key={lang} lang={lang} setLang={setLang} skipIntro={lang !== first.current} />;
}
