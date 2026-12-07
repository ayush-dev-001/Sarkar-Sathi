// Crisp vector road-repair scene (scales to any screen without pixelation).
export default function RoadScene() {
  const cone = (x: number) => (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 150 L9 118 L18 150 Z" fill="#ea580c" />
      <rect x="4.5" y="131" width="9" height="5" fill="#fff" />
      <rect x="-3" y="148" width="24" height="4" rx="1.5" fill="#1e1b4b" />
    </g>
  );
  return (
    <svg className="rs" viewBox="0 0 600 190" role="img" aria-label="Road repair in progress">
      <defs>
        <linearGradient id="rs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9f6f3" /><stop offset="1" stopColor="#fbf6ee" />
        </linearGradient>
        <pattern id="rs-stripe" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="14" fill="#f59e0b" /><rect x="7" width="7" height="14" fill="#1e1b4b" />
        </pattern>
      </defs>
      <rect width="600" height="190" fill="url(#rs-sky)" />

      {/* hills + sun */}
      <circle className="rs-sun" cx="470" cy="46" r="18" fill="#fbbf24" />
      <path d="M0 150 C80 96 150 92 230 128 C290 100 360 84 430 118 C500 92 560 104 600 120 L600 150 Z" fill="#dfeee9" />
      <path d="M0 150 C60 124 130 120 200 138 C280 120 360 118 440 136 C510 122 560 128 600 136 L600 150 Z" fill="#cfe5de" />

      {/* road */}
      <rect y="150" width="600" height="40" fill="#57534e" />
      <rect y="150" width="600" height="3" fill="#a8a29e" />
      <line className="rs-lane" x1="0" y1="171" x2="600" y2="171" stroke="#fbbf24" strokeWidth="4" strokeDasharray="22 18" />

      {/* fresh asphalt behind the roller + a pothole ahead */}
      <rect className="rs-fresh" x="40" y="151" width="300" height="12" rx="3" fill="#3f3a37" />
      <ellipse cx="455" cy="156" rx="26" ry="5" fill="#2f2a28" />

      {/* barrier */}
      <g>
        <rect x="18" y="118" width="4" height="34" fill="#78716c" /><rect x="70" y="118" width="4" height="34" fill="#78716c" />
        <rect x="10" y="114" width="72" height="14" rx="3" fill="url(#rs-stripe)" />
        <circle className="rs-blink" cx="16" cy="110" r="4" fill="#ef4444" /><circle className="rs-blink b" cx="76" cy="110" r="4" fill="#ef4444" />
      </g>

      {/* sign */}
      <g>
        <rect x="533" y="118" width="4" height="34" fill="#78716c" />
        <rect x="515" y="88" width="40" height="40" rx="5" transform="rotate(45 535 108)" fill="#f59e0b" stroke="#1e1b4b" strokeWidth="2.5" />
        <text x="535" y="106" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#1e1b4b" fontFamily="system-ui, sans-serif">ROAD</text>
        <text x="535" y="116" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#1e1b4b" fontFamily="system-ui, sans-serif">WORK</text>
      </g>

      {cone(395)}{cone(495)}

      {/* road roller */}
      <g className="rs-roller">
        <g className="rs-bob">
          <rect x="196" y="104" width="78" height="30" rx="6" fill="#f59e0b" />
          <rect x="196" y="126" width="78" height="5" fill="#d97706" />
          <rect x="236" y="76" width="34" height="30" rx="4" fill="#0ea5b7" />
          <rect x="242" y="82" width="22" height="14" rx="2" fill="#e0f7fa" />
          <rect x="230" y="72" width="46" height="6" rx="3" fill="#1e1b4b" />
          <rect className="rs-blink" x="262" y="64" width="6" height="8" rx="2" fill="#ef4444" />
          <rect x="208" y="96" width="5" height="10" fill="#57534e" />
          <circle className="rs-smoke" cx="210" cy="90" r="4" fill="#d6d3d1" />
        </g>
        <g className="rs-drum">
          <circle cx="196" cy="133" r="19" fill="#1e1b4b" />
          <circle cx="196" cy="133" r="12" fill="#94a3b8" />
          <rect x="194" y="121" width="4" height="24" fill="#1e1b4b" /><rect x="184" y="131" width="24" height="4" fill="#1e1b4b" />
        </g>
        <g className="rs-wheel">
          <circle cx="262" cy="138" r="14" fill="#1e1b4b" />
          <circle cx="262" cy="138" r="6" fill="#94a3b8" />
          <rect x="260.5" y="127" width="3" height="22" fill="#1e1b4b" />
        </g>
      </g>
    </svg>
  );
}
