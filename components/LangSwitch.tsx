"use client";
import { LANGS, type Lang } from "./i18n";

// Small pill switcher: हिंदी | English | తెలుగు
export default function LangSwitch({ lang, onChange, className = "", compact = false }: { lang: Lang; onChange: (l: Lang) => void; className?: string; compact?: boolean }) {
  return (
    <div className={`lang-switch ${className}`} role="radiogroup" aria-label="Language / भाषा / భాష">
      {LANGS.map((l) => (
        <button key={l.id} type="button" role="radio" aria-checked={lang === l.id} className={lang === l.id ? "on" : ""} onClick={() => onChange(l.id)} lang={l.id}>
          {compact ? l.short : l.label}
        </button>
      ))}
    </div>
  );
}
