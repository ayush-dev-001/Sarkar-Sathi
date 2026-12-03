"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { startLanding } from "./engine";
import { Logo } from "../Logo";
import "./landing.css";

function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Landing() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? startLanding(ref.current) : undefined), []);

  return (
    <div className="ld" ref={ref}>
      <nav className="nav">
        <a href="#" className="logo" data-intro="logo" data-jump="top" aria-label="Sarkari Saathi home">
          <Logo />
        </a>
        <div className="links">
          <a href="#" className="cur" data-intro="link" data-i="0" data-jump="top">Home</a>
          <a href="#" data-intro="link" data-i="1" data-jump="0.2">Kaise kaam karta hai</a>
          <a href="#" data-intro="link" data-i="2" data-jump="0.45">Schemes</a>
          <a href="#" data-intro="link" data-i="3" data-jump="0.8">Phone call</a>
          <a href="#" data-intro="link" data-i="4" data-jump="manifesto">Kyun Saathi</a>
        </div>
        <Link href="/login" className="btn-dark" data-intro="btn">
          Saathi se baat karein <Arrow />
        </Link>
      </nav>

      <section id="story">
        <header className="hero">
          <h1 className="hl" aria-label="Sarkari Saathi" />
          <p className="hero-sub">Har sarkari yojana, aapki bhasha mein, step by step.</p>
          <svg className="plane" viewBox="0 0 64 64" aria-hidden="true">
            <path d="M6 30 58 8 44 56 32 38z" fill="#fff" stroke="#1F2430" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M58 8 32 38l-4 14 4-14" fill="#DCE5EE" stroke="#1F2430" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
        </header>

        <div className="stage">
          <div className="process">
            <h2 className="ph">
              <span className="w g">Yojana</span> <span className="w">se</span>{" "}
              <span className="w chip" aria-hidden="true"><span className="chip-in" /></span>{" "}
              <span className="w g">seedha</span> <span className="w">aap</span> <span className="w">tak,</span>
              <br />
              <span className="w">bina</span> <span className="w g">kisi</span> <span className="w">dalal</span> <span className="w">ke</span>
            </h2>
            <p className="psub">Eligibility, official fee, documents aur nearest CSC, sab ek baat-cheet mein.</p>
            <Link href="/login" className="btn-dark pbtn">
              Apni schemes dekhein <Arrow />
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
                  <span className="caller-sub">Hindi · English</span>
                  <div className="call-btns">
                    <span className="cbtn no" />
                    <span className="cbtn yes" />
                  </div>
                </div>
              </div>
            </div>
            <div className="skyw tl">
              <span className="sw g">Website</span> <span className="sw g">nahi</span> <span className="sw">chalani aati?</span>
            </div>
            <div className="skyw br">
              <span className="sw g">Koi</span> <span className="sw">baat</span> <span className="sw g">nahi.</span> <span className="sw">Bas phone uthaiye.</span>
            </div>
          </div>

          <div className="blackout" />
        </div>
      </section>

      <section id="manifesto">
        <div className="mstage">
          <div className="track">
            <div className="mintro">
              <div className="mrow"><span className="mw g">Har</span><span className="mw">yojana,</span></div>
              <div className="mrow"><span className="mw">aapki</span><span className="mw g">bhasha mein.</span></div>
              <span className="ms lbl sm" data-rot="-6" style={{ background: "#EFCEBE", top: "-.95em", left: 0 }}>Hindi + English</span>
              <span className="ms lbl sm" data-rot="-4" style={{ background: "#EBC9AE", top: "-1.1em", left: "3.4em" }}>phone ya website</span>
              <span className="ms lbl sm" data-rot="4" style={{ background: "#BAD9E6", bottom: "-1em", left: ".6em" }}>bina dalal</span>
            </div>
            <span className="ms tile big" data-rot="-12" data-icon="rupee" style={{ background: "#F2C79A" }} />
            <span className="mw g">Official</span>
            <span className="mw">fee,</span>
            <div className="mstack">
              <span className="ms lbl dot" data-rot="-8" style={{ background: "#DDAD95" }}>₹ isse zyada nahi</span>
              <span className="ms lbl sm" data-rot="6" style={{ background: "#B0AEC6" }}>sirf official source</span>
            </div>
            <span className="mw">poori</span>
            <span className="mw g">checklist,</span>
            <span className="ms spark" data-rot="0"><svg viewBox="0 0 20 20"><path d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z" fill="#F4E3D3" /></svg></span>
            <span className="ms tile" data-rot="8" data-icon="document" style={{ background: "#BAD9E6" }} />
            <span className="mw">nearest</span>
            <span className="mw">CSC</span>
            <span className="mw g">aur</span>
            <span className="mw g">dalal</span>
            <span className="mw g">ki</span>
            <span className="mw">koi</span>
            <span className="mw">zarurat</span>
            <span className="mw">nahi.</span>
            <span className="ms lbl" data-rot="-8" style={{ background: "#EFCEBE" }}>step by step</span>
            <span className="ms tile" data-rot="10" data-icon="wheat" style={{ background: "#D5E3C9" }} />
            <span className="ms spark sm" data-rot="0"><svg viewBox="0 0 20 20"><path d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z" fill="#F4E3D3" /></svg></span>
            <span className="ms lbl" data-rot="3" style={{ background: "#B0AEC6" }}>Hindi mein</span>
            <span className="mw g">Missed</span>
            <span className="mw g">call</span>
            <span className="mw">do,</span>
            <span className="ms lbl" data-rot="-10" style={{ background: "#BAD9E6" }}>free call</span>
            <span className="ms tile big" data-rot="-8" data-icon="phone" style={{ background: "#EFCEBE" }} />
            <span className="mw">Saathi</span>
            <span className="mw">wapas</span>
            <span className="mw">call</span>
            <span className="mw">karega</span>
            <span className="mw g">aur</span>
            <span className="mw g">har</span>
            <span className="mw g">kadam</span>
            <span className="mw g">par</span>
            <span className="mw">saath</span>
            <span className="mw">chalega.</span>
            <span className="mspacer" />
          </div>
        </div>
      </section>

      <section className="final">
        <h2>Toh, shuru karein?</h2>
        <p>Do minute mein jaaniye kaunsi yojana aapke liye hai, aur apply kaise karna hai.</p>
        <div className="final-btns">
          <Link href="/login" className="btn-light">Saathi se baat karein <Arrow /></Link>
          <Link href="/saathi#call" className="btn-ghost">Mujhe call karo</Link>
        </div>
        <small>Hackathon prototype · Facts sirf official sources se · Koi document upload nahi</small>
      </section>
    </div>
  );
}
