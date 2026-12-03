"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useRef, useState, type RefObject } from "react";
import { CARDS, type Lang } from "../i18n";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function printCard(el: HTMLElement | null) {
  if (!el) return;
  el.classList.add("print-me");
  document.body.classList.add("printing-card");
  const done = () => {
    el.classList.remove("print-me");
    document.body.classList.remove("printing-card");
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
  setTimeout(done, 1500);
}

async function shareText(title: string, text: string, onCopied: () => void) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text });
      return;
    }
  } catch {
    /* user cancelled */
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    onCopied();
  } catch {
    /* ignore */
  }
}

function Actions({ boxRef, title, text, c }: { boxRef: RefObject<HTMLDivElement | null>; title: string; text: string; c: (typeof CARDS)["hi"] }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="cd-actions no-print">
      <button onClick={() => printCard(boxRef.current)}>🖨️ {c.print}</button>
      <button onClick={() => shareText(title, text, () => { setCopied(true); setTimeout(() => setCopied(false), 1800); })}>↗ {copied ? c.copied : c.share}</button>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">WhatsApp</a>
    </div>
  );
}

/* ---------------- Checklist ---------------- */
export function ChecklistCard({ data, lang }: { data: any; lang: Lang }) {
  const c = CARDS[lang];
  const ref = useRef<HTMLDivElement>(null);
  const [ticked, setTicked] = useState<Record<number, boolean>>({});
  const svc = c.svc[data.service_id] || data.service_id;
  const f = data.fee || {};
  let feeMain = "";
  let feeSub = "";
  if (typeof f.amount_inr === "number") {
    feeMain = f.amount_inr === 0 ? c.free : inr(f.amount_inr);
    feeSub = [f.mode === "Tatkaal (total, not add-on)" ? c.tatkaal : "", f.category || "", f.note || ""].filter(Boolean).join(" · ");
  } else if (typeof f.self === "number") {
    feeMain = `${c.free} · CSC ${inr(f.csc_biometric_ekyc ?? f.csc_registration ?? 15)}`;
    feeSub = f.note || "";
  }
  const needsConfirm = f.status && f.status !== "official";
  const carry: string[] = data.carry || [];
  const steps: string[] = (data.steps || []).map((s: any) => (typeof s === "string" ? s : `${s.n ?? ""} ${s.name ?? ""}`.trim()));
  const shareBody = [
    `${c.checklist}: ${svc}`,
    `${c.fee}: ${feeMain}${feeSub ? ` (${feeSub})` : ""}. ${c.feeWarn}`,
    `${c.carry}: ${carry.join(", ")}`,
    data.where ? `${c.where}: ${data.where}` : "",
    data.helpline ? `${c.helpline}: ${data.helpline}` : "",
    "— Sarkari Saathi",
  ].filter(Boolean).join("\n");

  return (
    <div className="cd cd-check" ref={ref}>
      <div className="cd-head">
        <span className="cd-kicker">{c.checklist}</span>
        <b>{svc}</b>
      </div>
      <div className="cd-fee">
        <span className="cd-label">{c.fee}</span>
        <strong>{feeMain}</strong>
        {feeSub && <small>{feeSub}</small>}
        <p className="cd-warn">⚠️ {c.feeWarn}</p>
        {needsConfirm && <p className="cd-confirm">{c.confirm}</p>}
      </div>
      {carry.length > 0 && (
        <div className="cd-sec">
          <span className="cd-label">{c.carry}</span>
          <ul className="cd-ticks">
            {carry.map((x, i) => (
              <li key={i} className={ticked[i] ? "on" : ""} onClick={() => setTicked((t) => ({ ...t, [i]: !t[i] }))}>
                <span className="box" aria-hidden="true">{ticked[i] ? "✓" : ""}</span>
                {x}
              </li>
            ))}
          </ul>
        </div>
      )}
      {data.where && (
        <div className="cd-sec">
          <span className="cd-label">{c.where}</span>
          <p>📍 {data.where}</p>
        </div>
      )}
      {data.never_pay_for?.length > 0 && (
        <div className="cd-sec cd-never">
          <span className="cd-label">{c.neverPay}</span>
          <p>🚫 {data.never_pay_for.join(" · ")}</p>
        </div>
      )}
      {steps.length > 0 && (
        <details className="cd-sec">
          <summary className="cd-label">{c.steps} ({steps.length})</summary>
          <ol>{steps.map((s, i) => <li key={i}>{s.replace(/^\d+\.\s*/, "")}</li>)}</ol>
        </details>
      )}
      {data.helpline && <p className="cd-help">☎ {c.helpline}: <b>{data.helpline}</b></p>}
      <Actions boxRef={ref} title={`${c.checklist}: ${svc}`} text={shareBody} c={c} />
    </div>
  );
}

/* ---------------- Nearest centres ---------------- */
export function CentresCard({ data, lang }: { data: any; lang: Lang }) {
  const c = CARDS[lang];
  const ref = useRef<HTMLDivElement>(null);
  const list: any[] = [...(data.centres || []), ...(data.csc_for_form_help || [])].slice(0, 4);
  const shareBody = list.map((x) => `• ${x.name} (${x.type}) – ${x.address || x.city || ""}${x.phone ? `, ${x.phone}` : ""}`).join("\n") + "\n— Sarkari Saathi";
  return (
    <div className="cd cd-centres" ref={ref}>
      <div className="cd-head">
        <span className="cd-kicker">{c.centres}</span>
      </div>
      <ul className="cd-places">
        {list.map((x, i) => (
          <li key={i}>
            <span className="cd-type">{x.type}</span>
            <b>{x.name}</b>
            <span>{x.address || [x.city, x.district].filter(Boolean).join(", ")}</span>
            <span className="cd-meta">
              {x.phone && <a href={`tel:${String(x.phone).split(",")[0].replace(/[^\d+]/g, "")}`}>☎ {x.phone}</a>}
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${x.name} ${x.address || x.city || ""}`)}`} target="_blank" rel="noreferrer">🗺 Map</a>
              {x.status && x.status !== "official" && <em>{c.unverified}</em>}
            </span>
          </li>
        ))}
      </ul>
      {data.csc_fee_rule && <p className="cd-warn">⚠️ {data.csc_fee_rule}</p>}
      <Actions boxRef={ref} title={c.centres} text={shareBody} c={c} />
    </div>
  );
}

/* ---------------- Document check (Gemini Vision) ---------------- */
export function DocCard({ data, lang }: { data: any; lang: Lang }) {
  const c = CARDS[lang];
  const v = data;
  const badge = (x: string) => <span className={`cd-badge ${x}`}>{x === "yes" ? "✓ " + c.yes : x === "no" ? "✕ " + c.no : "~ " + c.conditional}</span>;
  const extra = [v.ayushman ? c.svc.ayushman : "", v.pmkisan ? c.svc.pm_kisan : ""].filter(Boolean);
  return (
    <div className="cd cd-doc">
      <div className="cd-head">
        <span className="cd-kicker">{c.docTitle} · Gemini</span>
        <b>{c.docs[v.doc] || v.doc}</b>
      </div>
      {v.doc !== "unclear" && v.doc !== "other" && (
        <div className="cd-sec">
          <span className="cd-label">{c.forPassport}</span>
          <div className="cd-grid">
            <span>{c.address}</span>{badge(v.passport.address)}
            <span>{c.dob}</span>{badge(v.passport.dob)}
          </div>
          {extra.length > 0 && <p className="cd-also">{c.alsoUseful}: {extra.join(", ")}</p>}
        </div>
      )}
      {v.notes?.length > 0 && <ul className="cd-notes">{v.notes.map((n: string) => <li key={n}>{c.notes[n] || n}</li>)}</ul>}
      <p className="cd-privacy">🔒 {c.docPrivacy}</p>
      <a className="cd-src" href={v.source} target="_blank" rel="noreferrer">passportindia.gov.in ↗</a>
    </div>
  );
}
