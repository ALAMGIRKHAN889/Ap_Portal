// Aptech-style wordmark: italic white "Aptech", yellow swoosh, tagline.
export default function Logo({ width = 190, tagline = true, dark = false }) {
  const ink = dark ? "#0a1a5c" : "#ffffff";
  return (
    <svg width={width} viewBox="0 0 200 66" role="img" aria-label="Aptech – Learn Grow Excel" style={{ display: "block", maxWidth: "100%", height: "auto" }}>
      <path d="M4 40 C16 28 30 14 46 8 C36 18 26 30 20 40 Z" fill="#fdb913" />
      <text x="20" y="42" fill={ink} fontFamily="Georgia, 'Times New Roman', serif" fontStyle="italic" fontWeight="700" fontSize="44" letterSpacing="-1">Aptech</text>
      {tagline && (
        <text x="100" y="60" textAnchor="middle" fill={ink} fontFamily="Arial, Helvetica, sans-serif" fontWeight="600" fontSize="10.5" letterSpacing=".4">Learn • Grow • Excel</text>
      )}
    </svg>
  );
}
