import { useState, useRef, useEffect } from "react";

// ---------------------------------------------------------------------------
// Catalog — static product data. In a real app this would come from a DB/API.
// ---------------------------------------------------------------------------
const PRODUCTS = [
  { id: 1, name: "Pulse X12", category: "Phone", price: 449, specs: ["6.1in OLED", "128GB", "48MP camera", "5000mAh"] },
  { id: 2, name: "Orion Fold", category: "Phone", price: 999, specs: ["7.6in foldable", "256GB", "Triple camera", "4800mAh"] },
  { id: 3, name: "Nimbus Air", category: "Laptop", price: 799, specs: ["13in, 1.1kg", "16GB RAM", "512GB SSD", "18hr battery"] },
  { id: 4, name: "Forge 15 Pro", category: "Laptop", price: 1399, specs: ["15.6in 165Hz", "32GB RAM", "RTX-class GPU", "1TB SSD"] },
  { id: 5, name: "EchoBud Mini", category: "Headphones", price: 79, specs: ["ANC", "24hr case battery", "IPX4", "Bluetooth 5.3"] },
  { id: 6, name: "SoundArc Studio", category: "Headphones", price: 249, specs: ["Over-ear", "Hi-Res audio", "40hr battery", "Studio tuning"] },
  { id: 7, name: "Chrono Fit S", category: "Watch", price: 199, specs: ["AMOLED", "14-day battery", "SpO2 + HR", "5ATM water resist"] },
  { id: 8, name: "SlateBook 11", category: "Tablet", price: 349, specs: ["11in LCD", "Stylus support", "128GB", "10hr battery"] },
  { id: 9, name: "Aperture Z6", category: "Camera", price: 1199, specs: ["24MP mirrorless", "4K60 video", "5-axis stabilization"] },
  { id: 10, name: "DriftPod Go", category: "Speaker", price: 59, specs: ["Waterproof IP67", "12hr battery", "Pair-and-play stereo"] },
];

export default function App() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [matches, setMatches] = useState({});
  const [order, setOrder] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function runQuery(e) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const response = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: PRODUCTS, query: trimmed }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Server returned ${response.status}`);

      const nextMatches = {};
      const nextOrder = [];
      for (const r of data.recommendations || []) {
        nextMatches[r.id] = r.reason || "Good fit";
        nextOrder.push(r.id);
      }
      setMatches(nextMatches);
      setOrder(nextOrder);
    } catch (err) {
      setError(err.message || "Couldn't reach the recommendation engine.");
      setMatches({});
      setOrder([]);
    } finally {
      setLoading(false);
    }
  }

  const matchedCount = order.length;

  return (
    <div style={styles.page}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; }
        .pr-card { transition: border-color 0.25s ease, opacity 0.25s ease, transform 0.2s ease; }
        .pr-card:hover { transform: translateY(-2px); }
        .pr-input::placeholder { color: #5B7189; }
        .pr-input:focus { outline: none; }
        .pr-btn:active { transform: translateY(1px); }
        .pr-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
        .pr-cursor { animation: blink 1s step-start infinite; }
        .pr-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
      `}</style>

      <div style={styles.gridOverlay} />

      <div style={styles.shell}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>SPEC-MATCHED RECOMMENDATIONS · 001</div>
          <h1 style={styles.title}>Catalog / Concierge</h1>
          <p style={styles.sub}>Describe what you need in plain words — the concierge cross-references the full spec sheet below.</p>
        </header>

        <form onSubmit={runQuery} style={styles.console}>
          <div style={styles.consoleTopRow}>
            <span style={styles.prompt}>&gt;</span>
            <input
              ref={inputRef}
              className="pr-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='e.g. "a phone under $500" or "headphones for the gym"'
              style={styles.input}
            />
            <button className="pr-btn" type="submit" style={styles.button} disabled={loading || !query.trim()}>
              {loading ? "ANALYZING" : "ANALYZE ▸"}
            </button>
          </div>

          <div style={styles.consoleOutput}>
            {!hasSearched && <span style={styles.consoleDim}>Awaiting query{"  "}<span className="pr-cursor">▍</span></span>}
            {hasSearched && loading && (
              <span style={styles.consoleDim}>Scanning {PRODUCTS.length} products against request…<span className="pr-cursor">▍</span></span>
            )}
            {hasSearched && !loading && error && <span style={styles.consoleError}>ERR: {error}</span>}
            {hasSearched && !loading && !error && matchedCount > 0 && (
              <span style={styles.consoleGood}>{matchedCount} match{matchedCount > 1 ? "es" : ""} found — highlighted below.</span>
            )}
            {hasSearched && !loading && !error && matchedCount === 0 && (
              <span style={styles.consoleDim}>No catalog items satisfy that request. Try broadening it.</span>
            )}
          </div>
        </form>

        <section className="pr-grid">
          {PRODUCTS.map((p) => {
            const isMatch = Object.prototype.hasOwnProperty.call(matches, p.id);
            const dim = hasSearched && !loading && !error && matchedCount > 0 && !isMatch;
            return (
              <article
                key={p.id}
                className="pr-card"
                style={{ ...styles.card, ...(isMatch ? styles.cardMatch : {}), ...(dim ? styles.cardDim : {}) }}
              >
                {isMatch && <div style={styles.badge}>AI MATCH</div>}
                <div style={styles.cardCategory}>{p.category.toUpperCase()}</div>
                <div style={styles.cardName}>{p.name}</div>
                <div style={styles.cardPrice}>${p.price}</div>
                <ul style={styles.specList}>
                  {p.specs.map((s) => (
                    <li key={s} style={styles.specItem}>· {s}</li>
                  ))}
                </ul>
                {isMatch && <div style={styles.reason}>{matches[p.id]}</div>}
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
}

const styles = {
  page: { position: "relative", minHeight: "100vh", background: "#0B1220", color: "#E8EDF4", fontFamily: "'IBM Plex Mono', monospace", padding: "40px 24px 64px", overflow: "hidden" },
  gridOverlay: {
    position: "absolute", inset: 0,
    backgroundImage: "repeating-linear-gradient(0deg, rgba(94,234,212,0.05) 0px, rgba(94,234,212,0.05) 1px, transparent 1px, transparent 32px), repeating-linear-gradient(90deg, rgba(94,234,212,0.05) 0px, rgba(94,234,212,0.05) 1px, transparent 1px, transparent 32px)",
    pointerEvents: "none",
  },
  shell: { position: "relative", maxWidth: 980, margin: "0 auto" },
  header: { marginBottom: 28 },
  eyebrow: { fontSize: 11, letterSpacing: 2, color: "#5EEAD4", marginBottom: 10 },
  title: { fontFamily: "'Space Grotesk', sans-serif", fontSize: 34, fontWeight: 700, margin: 0, color: "#F4F7FA" },
  sub: { color: "#8FA3B8", fontSize: 14, marginTop: 8, maxWidth: 560, lineHeight: 1.5 },
  console: { background: "#0F1B2D", border: "1px solid #1E3A5F", borderRadius: 6, padding: "16px 18px", marginBottom: 32 },
  consoleTopRow: { display: "flex", alignItems: "center", gap: 10 },
  prompt: { color: "#5EEAD4", fontSize: 16, fontWeight: 600 },
  input: { flex: 1, background: "transparent", border: "none", color: "#E8EDF4", fontFamily: "'IBM Plex Mono', monospace", fontSize: 14, padding: "8px 0" },
  button: { background: "#5EEAD4", color: "#04211C", border: "none", borderRadius: 4, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, fontSize: 12, letterSpacing: 1, padding: "10px 16px", cursor: "pointer", whiteSpace: "nowrap" },
  consoleOutput: { marginTop: 12, paddingTop: 12, borderTop: "1px dashed #1E3A5F", fontSize: 13, minHeight: 18 },
  consoleDim: { color: "#5B7189" },
  consoleGood: { color: "#5EEAD4" },
  consoleError: { color: "#F2789F" },
  card: { background: "#121C2E", border: "1px solid #1E3A5F", borderRadius: 6, padding: "16px 16px 14px", position: "relative", opacity: 1 },
  cardMatch: { borderColor: "#5EEAD4", boxShadow: "0 0 0 1px rgba(94,234,212,0.35), 0 0 20px rgba(94,234,212,0.12)" },
  cardDim: { opacity: 0.35 },
  badge: { position: "absolute", top: -9, right: 12, background: "#5EEAD4", color: "#04211C", fontSize: 10, fontWeight: 700, letterSpacing: 0.5, padding: "2px 8px", borderRadius: 3 },
  cardCategory: { fontSize: 10, letterSpacing: 1, color: "#5B7189", marginBottom: 6 },
  cardName: { fontFamily: "'Space Grotesk', sans-serif", fontSize: 18, fontWeight: 600, color: "#F4F7FA", marginBottom: 4 },
  cardPrice: { fontSize: 20, fontWeight: 600, color: "#5EEAD4", marginBottom: 10, fontFamily: "'Space Grotesk', sans-serif" },
  specList: { listStyle: "none", margin: 0, padding: 0, fontSize: 12, color: "#8FA3B8", lineHeight: 1.7 },
  specItem: {},
  reason: { marginTop: 10, paddingTop: 10, borderTop: "1px dashed #1E3A5F", fontSize: 12, color: "#5EEAD4", lineHeight: 1.5 },
};
