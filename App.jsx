import { useState, useEffect, useCallback } from "react";

// ─── Helpers ────────────────────────────────────────────────────────────────

const TODAY_KEY = () => {
  const d = new Date();
  return `foco3:day:${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

const DAYS_PT = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MONTHS_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function formatDate() {
  const d = new Date();
  return `${DAYS_PT[d.getDay()]}, ${d.getDate()} ${MONTHS_PT[d.getMonth()]} ${d.getFullYear()}`;
}

const CONTEXTS = [
  { id: "work",       label: "Trabalho",          color: "#3B82F6" },
  { id: "accounting", label: "Contab./Concurso",  color: "#F59E0B" },
  { id: "finance",    label: "Financeiro",         color: "#10B981" },
  { id: "personal",   label: "Pessoal",            color: "#A78BFA" },
];

const BLOCKS = [
  { id: "morning",   label: "Manhã",  icon: "◑", sub: "Alta energia — tarefas difíceis" },
  { id: "afternoon", label: "Tarde",  icon: "○", sub: "Foco médio — execução / reuniões" },
  { id: "evening",   label: "Noite",  icon: "●", sub: "Baixa energia — revisão / planejamento" },
];

const DEFAULT_DAY = () => ({
  date: TODAY_KEY(),
  intention: "",
  big3: [
    { id: 1, text: "", context: "work", done: false },
    { id: 2, text: "", context: "work", done: false },
    { id: 3, text: "", context: "work", done: false },
  ],
  blocks: { morning: [], afternoon: [], evening: [] },
  captures: [],
  review: { wins: "", carry: "", energy: "" },
});

function newTask() {
  return { id: Date.now() + Math.random(), text: "", context: "work", done: false };
}

function newCapture(text) {
  return {
    id: Date.now() + Math.random(),
    text,
    ts: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
  };
}

// ─── Storage (localStorage) ──────────────────────────────────────────────────

function loadDay() {
  try {
    const raw = localStorage.getItem(TODAY_KEY());
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEFAULT_DAY();
}

function saveDay(data) {
  try {
    localStorage.setItem(TODAY_KEY(), JSON.stringify(data));
  } catch {}
}

// Limpa entradas com mais de 60 dias para não lotar o storage
function pruneOldDays() {
  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 60);
    Object.keys(localStorage)
      .filter((k) => k.startsWith("foco3:day:"))
      .forEach((k) => {
        const parts = k.split(":")[2]?.split("-");
        if (!parts) return;
        const [y, m, d] = parts.map(Number);
        if (new Date(y, m - 1, d) < cutoff) localStorage.removeItem(k);
      });
  } catch {}
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ContextBadge({ ctxId, onChange, small = false }) {
  const ctx = CONTEXTS.find((c) => c.id === ctxId) || CONTEXTS[0];
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        onClick={() => setOpen((p) => !p)}
        style={{
          background: ctx.color + "22",
          color: ctx.color,
          border: `1px solid ${ctx.color}44`,
          borderRadius: 4,
          padding: small ? "1px 6px" : "2px 8px",
          fontSize: small ? 10 : 11,
          fontFamily: "DM Mono, monospace",
          cursor: "pointer",
          whiteSpace: "nowrap",
        }}
      >
        {ctx.label}
      </button>
      {open && (
        <div
          style={{
            position: "absolute", top: "100%", left: 0, zIndex: 100,
            background: "#1A1D27", border: "1px solid #2E3347",
            borderRadius: 6, padding: 4, marginTop: 2, minWidth: 160,
            boxShadow: "0 8px 24px #00000088",
          }}
        >
          {CONTEXTS.map((c) => (
            <button
              key={c.id}
              onClick={() => { onChange(c.id); setOpen(false); }}
              style={{
                display: "block", width: "100%", textAlign: "left",
                background: ctxId === c.id ? c.color + "22" : "transparent",
                color: c.color, border: "none", borderRadius: 4,
                padding: "5px 10px", fontSize: 11,
                fontFamily: "DM Mono, monospace", cursor: "pointer",
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskRow({ task, onChange, onRemove, placeholder, big = false }) {
  const ctx = CONTEXTS.find((c) => c.id === task.context) || CONTEXTS[0];
  return (
    <div
      style={{
        display: "flex", alignItems: "center", gap: 8,
        background: task.done ? "#12151E" : "#1A1D27",
        border: `1px solid ${task.done ? "#1E2130" : "#2E3347"}`,
        borderLeft: `3px solid ${task.done ? "#2E3347" : ctx.color}`,
        borderRadius: 6, padding: big ? "10px 12px" : "7px 10px",
        transition: "all .2s",
      }}
    >
      <button
        onClick={() => onChange({ ...task, done: !task.done })}
        style={{
          width: big ? 22 : 18, height: big ? 22 : 18, borderRadius: "50%",
          border: `2px solid ${task.done ? "#3E4455" : ctx.color}`,
          background: task.done ? ctx.color + "44" : "transparent",
          cursor: "pointer", flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: ctx.color, fontSize: 11, transition: "all .2s",
        }}
      >
        {task.done && "✓"}
      </button>
      <input
        value={task.text}
        onChange={(e) => onChange({ ...task, text: e.target.value })}
        placeholder={placeholder || "Tarefa..."}
        style={{
          flex: 1, background: "transparent", border: "none", outline: "none",
          color: task.done ? "#4A5070" : "#CDD4F0",
          fontSize: big ? 14 : 13, fontFamily: "DM Sans, sans-serif",
          textDecoration: task.done ? "line-through" : "none",
        }}
      />
      <ContextBadge ctxId={task.context} onChange={(c) => onChange({ ...task, context: c })} small={!big} />
      {onRemove && (
        <button
          onClick={onRemove}
          style={{
            background: "none", border: "none", color: "#3E4455",
            cursor: "pointer", fontSize: 14, padding: "0 2px", transition: "color .15s",
          }}
          onMouseEnter={(e) => (e.target.style.color = "#EF4444")}
          onMouseLeave={(e) => (e.target.style.color = "#3E4455")}
        >
          ×
        </button>
      )}
    </div>
  );
}

function Section({ title, badge, accent, children }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <div style={{ width: 3, height: 16, background: accent, borderRadius: 2, flexShrink: 0 }} />
        <span style={{ fontSize: 11, fontWeight: 600, fontFamily: "DM Mono, monospace", color: "#8B92B0", letterSpacing: 1.5 }}>
          {title}
        </span>
        {badge && (
          <span style={{ fontSize: 10, color: "#3E4455", fontFamily: "DM Mono, monospace" }}>— {badge}</span>
        )}
      </div>
      {children}
    </div>
  );
}

function ReviewField({ label, sub, value, accent, onChange }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#8B92B0", marginBottom: 4 }}>
        {label} <span style={{ color: "#3E4455", fontSize: 11 }}>— {sub}</span>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        style={{
          width: "100%", background: "#12151E",
          border: "1px solid #2E3347", borderLeft: `3px solid ${accent}`,
          borderRadius: 6, padding: "10px 12px",
          color: "#CDD4F0", fontSize: 13, fontFamily: "DM Sans, sans-serif",
          outline: "none", lineHeight: 1.6, resize: "none",
        }}
      />
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [day, setDay]           = useState(null);
  const [tab, setTab]           = useState("plan");
  const [captureText, setCaptureText] = useState("");
  const [saving, setSaving]     = useState(false);

  useEffect(() => {
    pruneOldDays();
    setDay(loadDay());
  }, []);

  const update = useCallback((updater) => {
    setDay((prev) => {
      const next = updater(prev);
      saveDay(next);
      setSaving(true);
      setTimeout(() => setSaving(false), 800);
      return next;
    });
  }, []);

  if (!day) {
    return (
      <div style={{ background: "#0D0F18", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "#3B82F6", fontFamily: "DM Mono, monospace", fontSize: 13 }}>carregando…</div>
      </div>
    );
  }

  const big3Done   = day.big3.filter((t) => t.done).length;
  const allTasks   = [...day.big3, ...Object.values(day.blocks).flat()];
  const totalDone  = allTasks.filter((t) => t.done && t.text).length;
  const totalTasks = allTasks.filter((t) => t.text).length;
  const pct        = totalTasks ? Math.round((totalDone / totalTasks) * 100) : 0;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500;600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body { background: #0D0F18; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0D0F18; }
        ::-webkit-scrollbar-thumb { background: #2E3347; border-radius: 2px; }
        input, textarea, button { font-family: inherit; }
      `}</style>

      <div
        style={{
          background: "#0D0F18", minHeight: "100vh", color: "#CDD4F0",
          fontFamily: "DM Sans, sans-serif",
          backgroundImage:
            "radial-gradient(ellipse at 20% 0%, #1a2040 0%, transparent 60%), radial-gradient(ellipse at 80% 100%, #0f1a30 0%, transparent 50%)",
        }}
      >
        {/* Header */}
        <div
          style={{
            borderBottom: "1px solid #1E2130", padding: "16px 20px",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            position: "sticky", top: 0,
            background: "#0D0F18EE", backdropFilter: "blur(8px)", zIndex: 50,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <span style={{ fontFamily: "DM Mono, monospace", fontSize: 18, fontWeight: 500, color: "#3B82F6", letterSpacing: -1 }}>
              FOCO·3
            </span>
            <span style={{ fontSize: 11, color: "#4A5070", fontFamily: "DM Mono, monospace" }}>
              {formatDate()}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 72, height: 4, background: "#1E2130", borderRadius: 2, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${pct}%`, height: "100%",
                    background: pct === 100 ? "#10B981" : "#3B82F6",
                    borderRadius: 2, transition: "width .4s",
                  }}
                />
              </div>
              <span style={{ fontSize: 11, color: "#4A5070", fontFamily: "DM Mono, monospace" }}>{pct}%</span>
            </div>
            <span
              style={{
                fontSize: 11, fontFamily: "DM Mono, monospace",
                color: saving ? "#F59E0B" : "#2E3347", transition: "color .3s",
              }}
            >
              {saving ? "salvando…" : "✓ salvo"}
            </span>
          </div>
        </div>

        <div style={{ maxWidth: 760, margin: "0 auto", padding: "24px 16px 80px" }}>
          {/* Tabs */}
          <div
            style={{
              display: "flex", gap: 2, marginBottom: 28,
              background: "#12151E", borderRadius: 8, padding: 3, width: "fit-content",
            }}
          >
            {[["plan", "Planejar"], ["review", "Revisar"]].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                style={{
                  padding: "7px 20px", borderRadius: 6, border: "none",
                  background: tab === id ? "#1E2540" : "transparent",
                  color: tab === id ? "#CDD4F0" : "#4A5070",
                  fontSize: 13, cursor: "pointer", transition: "all .2s",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* ── PLAN ── */}
          {tab === "plan" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
              {/* Intenção */}
              <Section title="INTENÇÃO DO DIA" badge="1 frase" accent="#F59E0B">
                <input
                  value={day.intention}
                  onChange={(e) => update((d) => ({ ...d, intention: e.target.value }))}
                  placeholder="O que tornaria hoje um dia bem-sucedido?"
                  style={{
                    width: "100%", background: "#12151E",
                    border: "1px solid #2E3347", borderLeft: "3px solid #F59E0B",
                    borderRadius: 6, padding: "12px 14px",
                    color: "#CDD4F0", fontSize: 14, outline: "none",
                  }}
                />
              </Section>

              {/* Big 3 */}
              <Section title="BIG 3" badge="máx. 3 prioridades" accent="#3B82F6">
                <div style={{ fontSize: 11, color: "#4A5070", marginBottom: 10, fontFamily: "DM Mono, monospace" }}>
                  {big3Done}/3 concluídas · Estas são inegociáveis. Tudo mais é bônus.
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {day.big3.map((t, i) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      big
                      placeholder={`Prioridade ${i + 1}…`}
                      onChange={(updated) =>
                        update((d) => ({ ...d, big3: d.big3.map((x) => (x.id === t.id ? updated : x)) }))
                      }
                    />
                  ))}
                </div>
              </Section>

              {/* Blocos de Tempo */}
              <Section title="BLOCOS DE TEMPO" badge="máx. 4 tarefas por bloco" accent="#A78BFA">
                <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                  {BLOCKS.map((block) => {
                    const tasks = day.blocks[block.id] || [];
                    return (
                      <div key={block.id}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                          <span style={{ fontFamily: "DM Mono, monospace", fontSize: 15, color: "#A78BFA" }}>{block.icon}</span>
                          <span style={{ fontSize: 13, fontWeight: 600, color: "#8B92B0" }}>{block.label}</span>
                          <span style={{ fontSize: 11, color: "#3E4455", fontFamily: "DM Mono, monospace" }}>— {block.sub}</span>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingLeft: 24 }}>
                          {tasks.map((t) => (
                            <TaskRow
                              key={t.id}
                              task={t}
                              onChange={(updated) =>
                                update((d) => ({
                                  ...d,
                                  blocks: {
                                    ...d.blocks,
                                    [block.id]: d.blocks[block.id].map((x) => (x.id === t.id ? updated : x)),
                                  },
                                }))
                              }
                              onRemove={() =>
                                update((d) => ({
                                  ...d,
                                  blocks: {
                                    ...d.blocks,
                                    [block.id]: d.blocks[block.id].filter((x) => x.id !== t.id),
                                  },
                                }))
                              }
                            />
                          ))}
                          {tasks.length < 4 && (
                            <button
                              onClick={() =>
                                update((d) => ({
                                  ...d,
                                  blocks: {
                                    ...d.blocks,
                                    [block.id]: [...(d.blocks[block.id] || []), newTask()],
                                  },
                                }))
                              }
                              style={{
                                background: "transparent", border: "1px dashed #2E3347",
                                borderRadius: 6, padding: "7px 12px", color: "#3E4455",
                                fontSize: 12, fontFamily: "DM Mono, monospace",
                                cursor: "pointer", textAlign: "left", transition: "all .2s",
                              }}
                              onMouseEnter={(e) => { e.target.style.borderColor = "#A78BFA44"; e.target.style.color = "#A78BFA"; }}
                              onMouseLeave={(e) => { e.target.style.borderColor = "#2E3347"; e.target.style.color = "#3E4455"; }}
                            >
                              + adicionar tarefa
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Section>

              {/* Captura Rápida */}
              <Section title="CAPTURA RÁPIDA" badge="pensamentos que surgem" accent="#10B981">
                <div style={{ fontSize: 11, color: "#4A5070", marginBottom: 10, fontFamily: "DM Mono, monospace" }}>
                  Aqui vai tudo que aparece na cabeça. Sem julgamento. Processa depois.
                </div>
                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  <input
                    value={captureText}
                    onChange={(e) => setCaptureText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && captureText.trim()) {
                        update((d) => ({ ...d, captures: [newCapture(captureText.trim()), ...d.captures] }));
                        setCaptureText("");
                      }
                    }}
                    placeholder="Digita e pressiona Enter…"
                    style={{
                      flex: 1, background: "#12151E", border: "1px solid #2E3347",
                      borderRadius: 6, padding: "9px 12px",
                      color: "#CDD4F0", fontSize: 13, outline: "none",
                    }}
                  />
                  <button
                    onClick={() => {
                      if (captureText.trim()) {
                        update((d) => ({ ...d, captures: [newCapture(captureText.trim()), ...d.captures] }));
                        setCaptureText("");
                      }
                    }}
                    style={{
                      background: "#10B98122", border: "1px solid #10B98144", color: "#10B981",
                      borderRadius: 6, padding: "9px 16px", fontSize: 12,
                      fontFamily: "DM Mono, monospace", cursor: "pointer",
                    }}
                  >
                    ↵
                  </button>
                </div>
                {day.captures.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    {day.captures.map((c) => (
                      <div
                        key={c.id}
                        style={{
                          display: "flex", alignItems: "center", gap: 8,
                          background: "#12151E", border: "1px solid #1E2130",
                          borderRadius: 6, padding: "7px 10px",
                        }}
                      >
                        <span style={{ fontSize: 10, color: "#3E4455", fontFamily: "DM Mono, monospace", flexShrink: 0 }}>
                          {c.ts}
                        </span>
                        <span style={{ flex: 1, fontSize: 13, color: "#8B92B0" }}>{c.text}</span>
                        <button
                          onClick={() => update((d) => ({ ...d, captures: d.captures.filter((x) => x.id !== c.id) }))}
                          style={{ background: "none", border: "none", color: "#3E4455", cursor: "pointer", fontSize: 14 }}
                          onMouseEnter={(e) => (e.target.style.color = "#EF4444")}
                          onMouseLeave={(e) => (e.target.style.color = "#3E4455")}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Section>
            </div>
          )}

          {/* ── REVIEW ── */}
          {tab === "review" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {/* Score */}
              <div
                style={{
                  background: "#12151E", border: "1px solid #2E3347",
                  borderRadius: 10, padding: "20px 24px",
                  display: "flex", gap: 28, alignItems: "center", flexWrap: "wrap",
                }}
              >
                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontSize: 40, fontWeight: 600, fontFamily: "DM Mono, monospace",
                      color: pct === 100 ? "#10B981" : pct >= 60 ? "#3B82F6" : "#F59E0B",
                    }}
                  >
                    {pct}%
                  </div>
                  <div style={{ fontSize: 11, color: "#4A5070", fontFamily: "DM Mono, monospace", marginTop: 2 }}>
                    concluído
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: "#8B92B0", marginBottom: 8 }}>
                    Big 3: {big3Done}/3 · Total: {totalDone}/{totalTasks} tarefas
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {CONTEXTS.map((ctx) => {
                      const ctxDone  = allTasks.filter((t) => t.context === ctx.id && t.done && t.text).length;
                      const ctxTotal = allTasks.filter((t) => t.context === ctx.id && t.text).length;
                      if (!ctxTotal) return null;
                      return (
                        <div
                          key={ctx.id}
                          style={{
                            background: ctx.color + "15", border: `1px solid ${ctx.color}33`,
                            borderRadius: 4, padding: "3px 8px", fontSize: 11,
                            color: ctx.color, fontFamily: "DM Mono, monospace",
                          }}
                        >
                          {ctx.label}: {ctxDone}/{ctxTotal}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Revisão escrita */}
              <Section title="REVISÃO DIÁRIA" badge="5 min." accent="#F59E0B">
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <ReviewField
                    label="✓ Vitórias do dia"
                    sub="O que funcionou? O que você entregou?"
                    value={day.review.wins}
                    accent="#10B981"
                    onChange={(v) => update((d) => ({ ...d, review: { ...d.review, wins: v } }))}
                  />
                  <ReviewField
                    label="→ Transferências"
                    sub="O que vai para amanhã? (só o essencial)"
                    value={day.review.carry}
                    accent="#3B82F6"
                    onChange={(v) => update((d) => ({ ...d, review: { ...d.review, carry: v } }))}
                  />
                  <ReviewField
                    label="⚡ Energia e foco"
                    sub="Como foi seu nível de foco? O que atrapalhou?"
                    value={day.review.energy}
                    accent="#A78BFA"
                    onChange={(v) => update((d) => ({ ...d, review: { ...d.review, energy: v } }))}
                  />
                </div>
              </Section>

              {/* Capturas pendentes */}
              {day.captures.length > 0 && (
                <Section title="CAPTURAS PENDENTES" badge={`${day.captures.length} itens`} accent="#10B981">
                  <div style={{ fontSize: 11, color: "#4A5070", marginBottom: 10, fontFamily: "DM Mono, monospace" }}>
                    Processa cada item: vira tarefa amanhã, descarta, ou delega.
                  </div>
                  {day.captures.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        display: "flex", alignItems: "center", gap: 8, marginBottom: 6,
                        background: "#12151E", border: "1px solid #1E2130",
                        borderRadius: 6, padding: "7px 10px",
                      }}
                    >
                      <span style={{ fontSize: 10, color: "#3E4455", fontFamily: "DM Mono, monospace" }}>{c.ts}</span>
                      <span style={{ flex: 1, fontSize: 13, color: "#8B92B0" }}>{c.text}</span>
                      <button
                        onClick={() => update((d) => ({ ...d, captures: d.captures.filter((x) => x.id !== c.id) }))}
                        style={{
                          background: "none", border: "none", color: "#3E4455",
                          cursor: "pointer", fontSize: 11, fontFamily: "DM Mono, monospace",
                        }}
                        onMouseEnter={(e) => (e.target.style.color = "#EF4444")}
                        onMouseLeave={(e) => (e.target.style.color = "#3E4455")}
                      >
                        descartar
                      </button>
                    </div>
                  ))}
                </Section>
              )}

              {/* Encerrar */}
              <div
                style={{
                  background: "#12151E", border: "1px solid #2E3347",
                  borderRadius: 10, padding: "20px 24px", textAlign: "center",
                }}
              >
                <div style={{ fontSize: 13, color: "#4A5070", marginBottom: 16 }}>
                  Revisão concluída? Amanhã começa do zero — limpo e intencional.
                </div>
                <button
                  onClick={() => {
                    if (window.confirm("Encerrar o dia de hoje?")) {
                      window.alert("Dia encerrado. Bom descanso!");
                    }
                  }}
                  style={{
                    background: "linear-gradient(135deg, #1E3A5F, #1A2D4A)",
                    border: "1px solid #3B82F633", color: "#3B82F6",
                    borderRadius: 8, padding: "10px 28px",
                    fontSize: 13, fontFamily: "DM Mono, monospace", cursor: "pointer",
                    letterSpacing: 0.5,
                  }}
                >
                  Encerrar o dia →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
