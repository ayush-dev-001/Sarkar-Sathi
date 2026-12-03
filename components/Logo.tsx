export function Logo() {
  // a speech bubble with a person inside: "a saathi who talks with you"
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M8 6h32a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H22l-9 8v-8H8a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z" fill="currentColor" />
      <circle cx="24" cy="16" r="5" fill="var(--logo-cut, #F3EEE6)" />
      <path d="M14 30c2.2-5 6-7.5 10-7.5s7.8 2.5 10 7.5" stroke="var(--logo-cut, #F3EEE6)" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}
