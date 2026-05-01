import { useState, useRef, useEffect } from "react";

// Production: bo'sh string = bir xil origin (HF Spaces'da backend va frontend bir joyda)
// Dev: VITE_API_BASE muhit o'zgaruvchisi orqali localhost:8000 ga o'tkazish mumkin
const API_BASE = import.meta.env.VITE_API_BASE || "";

const SAMPLE_QUESTIONS = {
  soliq_kodeksi: ["QQS stavkasi qancha?", "Soliq imtiyozlari qanday beriladi?", "Jismoniy shaxslar daromad solig'i?"],
  oila_kodeksi: ["Nikoh yoshiga talablar qanday?", "Ajralish tartibi qanday?", "Alimentlar miqdori?"],
  mehnat_kodeksi: ["Ish haqi to'lanmasa nima qilish kerak?", "Mehnat ta'tili necha kun?", "Ishdan bo'shatish tartibi?"],
  fuqarolik_kodeksi: ["Mulk huquqi qanday rasmiylashtiriladi?", "Shartnoma tuzish tartibi?", "Meros olish tartibi?"],
};

const COLOR_MAP = {
  soliq_kodeksi:     { color: "#fbbf24", glow: "#fbbf2440", border: "#fbbf2430", bg: "#fbbf2412" },
  oila_kodeksi:      { color: "#34d399", glow: "#34d39940", border: "#34d39930", bg: "#34d39912" },
  mehnat_kodeksi:    { color: "#f87171", glow: "#f8717140", border: "#f8717130", bg: "#f8717112" },
  fuqarolik_kodeksi: { color: "#a78bfa", glow: "#a78bfa40", border: "#a78bfa30", bg: "#a78bfa12" },
};
const DEFAULT_COLORS = { color: "#94a3b8", glow: "#94a3b840", border: "#94a3b830", bg: "#94a3b812" };

function enrichKodeks(k) {
  return { ...(COLOR_MAP[k.key] || DEFAULT_COLORS), ...k };
}

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Syne:wght@600;700;800&family=Inter:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body, #root { height: 100%; width: 100%; overflow: hidden; }

  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #2a2a3a; border-radius: 99px; }

  @keyframes bounce { 0%,80%,100%{transform:scale(0.4);opacity:0.2} 40%{transform:scale(1);opacity:1} }
  @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
  @keyframes msgIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
  @keyframes scanline {
    0% { transform: translateY(-100%); }
    100% { transform: translateY(100vh); }
  }

  textarea { resize: none; }
  textarea:focus, button:focus { outline: none; }

  .sidebar-btn { transition: all 0.2s; }
  .sidebar-btn:hover { background: #1a1a2e !important; }

  .sample-btn { transition: all 0.2s; }
  .sample-btn:hover { transform: translateX(4px); }

  .send-btn { transition: all 0.18s; }
  .send-btn:hover:not(:disabled) { transform: scale(1.08); filter: brightness(1.15); }

  .card { transition: all 0.22s; cursor: pointer; }
  .card:hover { transform: translateY(-4px) scale(1.01); }

  .back-btn { transition: all 0.15s; }
  .back-btn:hover { background: #1e1e2e !important; color: #e2e8f0 !important; }
`;

function TypingDots() {
  return (
    <span style={{ display: "inline-flex", gap: 5, alignItems: "center", padding: "2px 0" }}>
      {[0,1,2].map(i => (
        <span key={i} style={{
          width: 6, height: 6, borderRadius: "50%", background: "#4a4a6a",
          animation: "bounce 1.2s infinite", animationDelay: `${i * 0.16}s`,
          display: "inline-block",
        }} />
      ))}
    </span>
  );
}

function SourceCard({ source, k }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderRadius: 8, overflow: "hidden", fontSize: 12, marginTop: 5, border: `1px solid ${k.border}`, background: "#0d0d1a" }}>
      <button onClick={() => setOpen(!open)} style={{
        width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "7px 12px", background: k.bg, border: "none", cursor: "pointer",
        textAlign: "left", color: k.color, fontFamily: "'JetBrains Mono', monospace", fontWeight: 500,
      }}>
        <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ opacity: 0.6, fontSize: 11 }}>§</span>
          <span style={{ fontSize: 11.5 }}>{source.modda || source.bob || "manba"}</span>
          {source.score && (
            <span style={{
              background: k.color, color: "#0a0a14", padding: "1px 6px",
              borderRadius: 4, fontSize: 10, fontWeight: 700,
            }}>{Math.round(source.score * 100)}%</span>
          )}
        </span>
        <span style={{ opacity: 0.4, fontSize: 10 }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div style={{ padding: "10px 12px", color: "#8892b0", lineHeight: 1.7, borderTop: `1px solid ${k.border}`, fontFamily: "'Inter', sans-serif", fontSize: 12.5 }}>
          {source.bob && <div style={{ fontSize: 10.5, color: "#4a5568", marginBottom: 5, fontFamily: "'JetBrains Mono', monospace" }}>{source.bob}</div>}
          {source.excerpt}
        </div>
      )}
    </div>
  );
}

function Message({ msg, k }) {
  const isUser = msg.role === "user";
  return (
    <div style={{
      display: "flex", justifyContent: isUser ? "flex-end" : "flex-start",
      marginBottom: 18, gap: 10, alignItems: "flex-start",
      animation: "msgIn 0.22s ease",
    }}>
      {!isUser && (
        <div style={{
          width: 32, height: 32, borderRadius: 8, flexShrink: 0, marginTop: 2,
          background: k.bg, border: `1px solid ${k.border}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 14, boxShadow: `0 0 12px ${k.glow}`,
        }}>⚖</div>
      )}
      <div style={{ maxWidth: "70%", minWidth: 60 }}>
        <div style={{
          padding: "12px 16px",
          borderRadius: isUser ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
          background: isUser ? k.bg : "#13131f",
          border: isUser ? `1px solid ${k.border}` : "1px solid #1e1e30",
          color: isUser ? k.color : "#c8d0e0",
          lineHeight: 1.75, fontSize: 14, whiteSpace: "pre-wrap", wordBreak: "break-word",
          fontFamily: "'Inter', sans-serif",
          boxShadow: isUser ? `0 0 20px ${k.glow}` : "0 2px 8px rgba(0,0,0,0.3)",
        }}>
          {msg.typing ? <TypingDots /> : msg.content}
        </div>
        {msg.sources?.length > 0 && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 10, color: "#2a2a4a", marginBottom: 4, paddingLeft: 2, fontFamily: "'JetBrains Mono', monospace", letterSpacing: 1.5 }}>
              // MANBALAR
            </div>
            {msg.sources.map((s, i) => <SourceCard key={i} source={s} k={k} />)}
          </div>
        )}
      </div>
      {isUser && (
        <div style={{
          width: 32, height: 32, borderRadius: 8, flexShrink: 0, marginTop: 2,
          background: "#1a1a2e", border: "1px solid #2a2a40",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14,
        }}>👤</div>
      )}
    </div>
  );
}

export default function App() {
  const [activeKodeks, setActiveKodeks] = useState(null);
  const [kodekslar, setKodekslar] = useState([]);
  const [chats, setChats] = useState({});
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [indexing, setIndexing] = useState({});
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const textareaRef = useRef(null);

  const k = kodekslar.find(k => k.key === activeKodeks);
  const messages = chats[activeKodeks] || [];

  useEffect(() => { fetchKodekslar(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => { if (activeKodeks) setTimeout(() => textareaRef.current?.focus(), 100); }, [activeKodeks]);

  async function fetchKodekslar() {
    try {
      const res = await fetch(`${API_BASE}/api/kodekslar`);
      setKodekslar((await res.json()).map(enrichKodeks));
    } catch { setKodekslar([]); }
  }

  async function handleIndex(kodeksKey) {
    setIndexing(p => ({ ...p, [kodeksKey]: true }));
    try {
      const res = await fetch(`${API_BASE}/api/index`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kodeks: kodeksKey }),
      });
      if ((await res.json()).success) await fetchKodekslar();
    } catch { alert("Backend ishlamayapti."); }
    finally { setIndexing(p => ({ ...p, [kodeksKey]: false })); }
  }

  async function sendMessage(question) {
    if (!question.trim() || loading || !activeKodeks || !k?.indexed) return;
    const history = (chats[activeKodeks] || []).map(m => ({ role: m.role, content: m.content }));
    setChats(p => ({ ...p, [activeKodeks]: [...(p[activeKodeks] || []), { role: "user", content: question }, { role: "assistant", content: "", typing: true }] }));
    setInput("");
    if (textareaRef.current) { textareaRef.current.style.height = "44px"; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kodeks: activeKodeks, question, history }),
      });
      const data = await res.json();
      setChats(p => {
        const cur = [...(p[activeKodeks] || [])];
        cur[cur.length - 1] = { role: "assistant", content: data.answer || data.detail || "Xato.", sources: data.sources || [] };
        return { ...p, [activeKodeks]: cur };
      });
    } catch {
      setChats(p => {
        const cur = [...(p[activeKodeks] || [])];
        cur[cur.length - 1] = { role: "assistant", content: "Backend bilan bog'lanib bo'lmadi.", sources: [] };
        return { ...p, [activeKodeks]: cur };
      });
    } finally { setLoading(false); }
  }

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: "#0a0a14", color: "#c8d0e0", fontFamily: "'Inter', sans-serif", overflow: "hidden", position: "relative" }}>
      <style>{CSS}</style>

      {/* Header */}
      <header style={{
        height: 56, flexShrink: 0, background: "#0d0d1a",
        borderBottom: "1px solid #1a1a2e",
        display: "flex", alignItems: "center", padding: "0 20px", gap: 12,
        position: "relative", zIndex: 10,
      }}>
        <div style={{
          width: 34, height: 34, borderRadius: 8,
          background: "linear-gradient(135deg, #fbbf24, #f59e0b)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 17, boxShadow: "0 0 16px #fbbf2455", flexShrink: 0,
        }}>⚖</div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800, fontFamily: "'Syne', sans-serif", color: "#e2e8f0", letterSpacing: 0.3 }}>
            HUQUQIY KONSULTANT
          </div>
          <div style={{ fontSize: 10, color: "#2a3a5a", fontFamily: "'JetBrains Mono', monospace", letterSpacing: 1 }}>
            O'ZBEKISTON RESPUBLIKASI • NHB
          </div>
        </div>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          {k && (
            <div style={{
              padding: "4px 12px", borderRadius: 6, fontSize: 12,
              background: k.bg, border: `1px solid ${k.border}`, color: k.color,
              fontFamily: "'JetBrains Mono', monospace",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <span>{k.emoji}</span> {k.name}
            </div>
          )}
          <div style={{
            width: 8, height: 8, borderRadius: "50%", background: "#34d399",
            boxShadow: "0 0 8px #34d39988", animation: "pulse 2s infinite",
          }} />
        </div>
      </header>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* Sidebar */}
        <aside style={{
          width: 255, flexShrink: 0, background: "#0d0d1a",
          borderRight: "1px solid #1a1a2e",
          display: "flex", flexDirection: "column",
          padding: "16px 12px", gap: 4, overflowY: "auto",
        }}>
          <div style={{ fontSize: 10, color: "#2a3a5a", fontFamily: "'JetBrains Mono', monospace", letterSpacing: 2, marginBottom: 10, paddingLeft: 4 }}>
            // KODEKSLAR
          </div>

          {kodekslar.length === 0 && (
            <div style={{ color: "#2a3a5a", fontSize: 12, padding: "8px 6px", fontFamily: "'JetBrains Mono', monospace" }}>
              loading...
            </div>
          )}

          {kodekslar.map((kodeks, idx) => {
            const isActive = activeKodeks === kodeks.key;
            const isIndexingNow = indexing[kodeks.key];
            return (
              <div key={kodeks.key} style={{ animation: `fadeUp 0.3s ease ${idx * 0.07}s both` }}>
                <button
                  className="sidebar-btn"
                  onClick={() => setActiveKodeks(kodeks.key)}
                  style={{
                    width: "100%", textAlign: "left", padding: "11px 13px", borderRadius: 8,
                    border: isActive ? `1px solid ${kodeks.border}` : "1px solid transparent",
                    background: isActive ? kodeks.bg : "transparent", cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                    <span style={{ fontSize: 17 }}>{kodeks.emoji}</span>
                    <span style={{
                      fontWeight: 600, fontSize: 13,
                      color: isActive ? kodeks.color : "#4a5a7a",
                      fontFamily: "'Syne', sans-serif",
                    }}>{kodeks.name}</span>
                    {kodeks.indexed && (
                      <span style={{
                        marginLeft: "auto", width: 6, height: 6, borderRadius: "50%",
                        background: "#34d399", flexShrink: 0,
                        boxShadow: "0 0 6px #34d39988",
                      }} />
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: "#2a3a5a", lineHeight: 1.4, fontFamily: "'Inter', sans-serif" }}>
                    {kodeks.description}
                  </div>
                </button>

                {!kodeks.indexed && (
                  <button onClick={() => handleIndex(kodeks.key)} disabled={isIndexingNow} style={{
                    width: "100%", padding: "5px 10px", marginTop: 2, borderRadius: 6,
                    border: `1px dashed ${kodeks.border}`, background: "transparent",
                    color: isIndexingNow ? "#2a3a5a" : kodeks.color,
                    fontSize: 11, cursor: isIndexingNow ? "not-allowed" : "pointer",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}>
                    {isIndexingNow ? "[ indexing... ]" : "[ indekslash ]"}
                  </button>
                )}
              </div>
            );
          })}

          <div style={{ marginTop: "auto", paddingTop: 16, borderTop: "1px solid #1a1a2e" }}>
            <div style={{ fontSize: 10, color: "#1e2e4a", fontFamily: "'JetBrains Mono', monospace", lineHeight: 2 }}>
              <span style={{ color: "#34d399" }}>●</span> indexed<br />
              <span style={{ color: "#2a3a5a" }}>●</span> not indexed
            </div>
          </div>
        </aside>

        {/* Main */}
        <main style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "#0a0a14" }}>

          {!activeKodeks ? (
            /* Welcome */
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, gap: 40 }}>
              <div style={{ textAlign: "center", animation: "fadeUp 0.5s ease" }}>
                <div style={{ fontSize: 56, marginBottom: 16, filter: "drop-shadow(0 0 24px #fbbf2466)" }}>⚖</div>
                <h1 style={{ fontSize: 30, fontWeight: 800, color: "#e2e8f0", fontFamily: "'Syne', sans-serif", marginBottom: 10, letterSpacing: 1 }}>
                  HUQUQIY KONSULTANT
                </h1>
                <p style={{ color: "#2a3a5a", fontSize: 14, fontFamily: "'Inter', sans-serif", maxWidth: 380, lineHeight: 1.7, margin: "0 auto" }}>
                  O'zbekiston Respublikasi kodekslari bo'yicha savollaringizga aniq va ishonchli javoblar
                </p>
              </div>

              <div style={{
                display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                gap: 14, width: "100%", maxWidth: 780,
                animation: "fadeUp 0.5s ease 0.15s both",
              }}>
                {kodekslar.map(kodeks => (
                  <div key={kodeks.key} className="card" onClick={() => setActiveKodeks(kodeks.key)} style={{
                    padding: "22px 18px", borderRadius: 12,
                    background: "#0d0d1a", border: `1px solid ${isActive => isActive ? kodeks.border : "#1a1a2e"}`,
                    borderColor: "#1a1a2e",
                    textAlign: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
                    position: "relative", overflow: "hidden",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = kodeks.border; e.currentTarget.style.boxShadow = `0 8px 32px ${kodeks.glow}`; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#1a1a2e"; e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.4)"; }}
                  >
                    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, transparent, ${kodeks.color}, transparent)` }} />
                    <div style={{ fontSize: 30, marginBottom: 10 }}>{kodeks.emoji}</div>
                    <div style={{ fontWeight: 700, color: kodeks.color, fontSize: 13.5, fontFamily: "'Syne', sans-serif", marginBottom: 6, letterSpacing: 0.5 }}>
                      {kodeks.name}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#2a3a5a", lineHeight: 1.5, fontFamily: "'Inter', sans-serif" }}>
                      {kodeks.description}
                    </div>
                    <div style={{ marginTop: 12, fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }}>
                      {kodeks.indexed
                        ? <span style={{ color: "#34d399" }}>● ready</span>
                        : <span style={{ color: "#f59e0b", animation: "pulse 2s infinite" }}>○ not indexed</span>
                      }
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div style={{
                height: 52, flexShrink: 0, padding: "0 18px",
                background: "#0d0d1a", borderBottom: "1px solid #1a1a2e",
                display: "flex", alignItems: "center", gap: 10,
              }}>
                <button className="back-btn" onClick={() => setActiveKodeks(null)} style={{
                  width: 30, height: 30, borderRadius: 6, border: "1px solid #1e1e30",
                  background: "transparent", cursor: "pointer", color: "#4a5a7a",
                  fontSize: 17, display: "flex", alignItems: "center", justifyContent: "center",
                }}>‹</button>
                <div style={{
                  width: 34, height: 34, borderRadius: 8, background: k.bg,
                  border: `1px solid ${k.border}`, display: "flex", alignItems: "center",
                  justifyContent: "center", fontSize: 17, boxShadow: `0 0 12px ${k.glow}`,
                }}>{k.emoji}</div>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: k.color, fontFamily: "'Syne', sans-serif", letterSpacing: 0.5 }}>
                    {k.name}
                  </div>
                  <div style={{ fontSize: 10.5, color: "#2a3a5a", fontFamily: "'JetBrains Mono', monospace" }}>
                    {k.description}
                  </div>
                </div>
                {messages.length > 0 && (
                  <button onClick={() => setChats(p => ({ ...p, [activeKodeks]: [] }))} style={{
                    marginLeft: "auto", padding: "4px 12px", borderRadius: 6,
                    border: "1px solid #1e1e30", background: "transparent",
                    color: "#2a3a5a", fontSize: 11, cursor: "pointer",
                    fontFamily: "'JetBrains Mono', monospace",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#f8717155"; e.currentTarget.style.color = "#f87171"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#1e1e30"; e.currentTarget.style.color = "#2a3a5a"; }}
                  >clear</button>
                )}
              </div>

              {/* Messages */}
              <div style={{ flex: 1, overflowY: "auto", padding: "22px 26px", display: "flex", flexDirection: "column" }}>
                {messages.length === 0 ? (
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", animation: "fadeUp 0.4s ease" }}>
                    {!k?.indexed ? (
                      <div style={{ textAlign: "center" }}>
                        <div style={{ fontSize: 40, marginBottom: 14 }}>⚡</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: "#e2e8f0", fontFamily: "'Syne', sans-serif", marginBottom: 8 }}>Avval indekslang</div>
                        <div style={{ fontSize: 12, color: "#2a3a5a", fontFamily: "'JetBrains Mono', monospace" }}>// chapdan [ indekslash ] tugmasini bosing</div>
                      </div>
                    ) : (
                      <div style={{ textAlign: "center", width: "100%", maxWidth: 440 }}>
                        <div style={{
                          width: 56, height: 56, borderRadius: 14, margin: "0 auto 18px",
                          background: k.bg, border: `1px solid ${k.border}`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 24, boxShadow: `0 0 24px ${k.glow}`,
                        }}>{k.emoji}</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: "#e2e8f0", fontFamily: "'Syne', sans-serif", marginBottom: 6 }}>
                          Savol bering
                        </div>
                        <div style={{ fontSize: 12, color: "#2a3a5a", fontFamily: "'JetBrains Mono', monospace", marginBottom: 22 }}>
                          // {k.name.toLowerCase()} bo'yicha istalgan savol
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {(SAMPLE_QUESTIONS[activeKodeks] || []).map((q, i) => (
                            <button key={i} className="sample-btn" onClick={() => sendMessage(q)} style={{
                              padding: "10px 16px", borderRadius: 8,
                              border: `1px solid ${k.border}`, background: k.bg,
                              color: k.color, cursor: "pointer", fontSize: 13,
                              fontFamily: "'Inter', sans-serif", textAlign: "left",
                              display: "flex", alignItems: "center", gap: 8,
                            }}>
                              <span style={{ opacity: 0.4, fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>→</span>
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  messages.map((msg, i) => <Message key={i} msg={msg} k={k} />)
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div style={{
                flexShrink: 0, padding: "14px 18px",
                background: "#0d0d1a", borderTop: "1px solid #1a1a2e",
                display: "flex", gap: 10, alignItems: "flex-end",
              }}>
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={e => {
                    setInput(e.target.value);
                    e.target.style.height = "44px";
                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
                  }}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); }}}
                  placeholder={!k?.indexed ? "// avval indekslang..." : `// ${k?.name.toLowerCase()} bo'yicha savol...`}
                  disabled={!k?.indexed || loading}
                  rows={1}
                  style={{
                    flex: 1, padding: "11px 14px", borderRadius: 10, height: 44,
                    border: `1px solid ${input && k?.indexed ? k.border : "#1a1a2e"}`,
                    fontSize: 13.5, fontFamily: "'Inter', sans-serif",
                    lineHeight: 1.6, overflowY: "hidden",
                    background: "#13131f", color: "#c8d0e0",
                    transition: "border 0.15s, box-shadow 0.15s",
                    boxShadow: input && k?.indexed ? `0 0 0 2px ${k.glow}` : "none",
                  }}
                  onFocus={e => { if (k?.indexed) { e.target.style.borderColor = k.border; e.target.style.boxShadow = `0 0 0 2px ${k.glow}`; }}}
                  onBlur={e => { e.target.style.borderColor = "#1a1a2e"; e.target.style.boxShadow = "none"; }}
                />
                <button
                  className="send-btn"
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || loading || !k?.indexed}
                  style={{
                    width: 44, height: 44, borderRadius: 10, border: "none", flexShrink: 0,
                    background: !input.trim() || loading || !k?.indexed ? "#13131f" : k.bg,
                    border: `1px solid ${!input.trim() || loading || !k?.indexed ? "#1a1a2e" : k.border}`,
                    color: !input.trim() || loading || !k?.indexed ? "#2a3a5a" : k.color,
                    fontSize: 18, cursor: !input.trim() || loading || !k?.indexed ? "not-allowed" : "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    boxShadow: !input.trim() || loading || !k?.indexed ? "none" : `0 0 16px ${k.glow}`,
                  }}
                >{loading ? "·" : "↑"}</button>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}