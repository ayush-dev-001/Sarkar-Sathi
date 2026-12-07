import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sarkari Saathi — Maintenance", robots: { index: false } };

export default function Maintenance() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24, background: "radial-gradient(1200px 600px at 20% 10%, #d9efe9 0%, transparent 60%), radial-gradient(900px 500px at 90% 90%, #fde3cf 0%, transparent 60%), #F3EEE6", color: "#1e1b4b", fontFamily: "var(--font-inter), var(--font-deva), var(--font-telu), system-ui, sans-serif" }}>
      <div style={{ maxWidth: 520, width: "100%", background: "#fff", borderRadius: 24, padding: "40px 32px", boxShadow: "0 20px 60px rgba(30,27,75,.12)", textAlign: "center" }}>
        <div style={{ fontSize: 44 }} aria-hidden>🛠️</div>
        <h1 style={{ fontFamily: "var(--font-serif), serif", fontSize: 32, margin: "12px 0 4px" }}>Sarkari Saathi</h1>
        <p style={{ color: "#ea580c", fontWeight: 600, margin: "0 0 24px" }}>Thodi der mein wapas aa rahe hain</p>
        <p style={{ fontSize: 18, lineHeight: 1.6, margin: "0 0 8px" }}>हम सुधार कर रहे हैं। कृपया कुछ देर बाद फिर आइए।</p>
        <p style={{ fontSize: 16, lineHeight: 1.6, margin: "0 0 8px", color: "#444" }}>We are making improvements. Please check back soon.</p>
        <p style={{ fontSize: 16, lineHeight: 1.6, margin: 0, color: "#444" }}>మేము మెరుగుదలలు చేస్తున్నాము. దయచేసి కొద్దిసేపటి తర్వాత రండి.</p>
        <p style={{ marginTop: 28, fontSize: 13, color: "#777" }}>Team Pro Builders</p>
      </div>
    </main>
  );
}
