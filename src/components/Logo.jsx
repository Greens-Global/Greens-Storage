// Vector redraw of the Greens Storage mark so it stays crisp on dark and light.
// textLength pins the wordmark to the frame regardless of font metrics.
export default function Logo({ className = '', tone = 'light' }) {
  const gray = tone === 'light' ? '#ffffff' : '#565a64'
  const font = { fontFamily: 'Archivo, sans-serif', fontWeight: 600, fontStretch: '100%' }
  return (
    <svg className={className} viewBox="0 0 240 92" role="img" aria-label="Greens Storage">
      <path d="M92 4H4v54h44" fill="none" stroke={gray} strokeWidth="5" />
      <path d="M92 4h144v54H64l-10-10" fill="none" stroke="#8dc63f" strokeWidth="5" />
      <text x="18" y="46" textLength="204" lengthAdjust="spacingAndGlyphs" fontSize="40" style={font}>
        <tspan fill={gray}>G</tspan>
        <tspan fill="#8dc63f">REENS</tspan>
      </text>
      <text x="6" y="88" textLength="228" lengthAdjust="spacing" fontSize="22" style={font} fill={gray}>
        STORAGE
      </text>
    </svg>
  )
}
