import React, { useState, useEffect, useRef } from "react";
import { Sun, LayoutGrid, Target, Plus, Minus, Check, ChevronRight, X, Filter, LogOut } from "lucide-react";
import { supabase } from "./lib/supabase.js";
import * as api from "./lib/api.js";

// El azul de la marca. Si el de beditas.com es otro, cambia solo esta línea.
export const BEDITAS_BLUE = "#0057FF";

export const AREAS = [
  { id: "salud", name: "Salud", color: "#30B15A" },
  { id: "beditas", name: "Beditas", color: BEDITAS_BLUE },
  { id: "dosespacios", name: "Dos Espacios", color: "#5E5CE6" },
  { id: "crypto", name: "Crypto", color: "#FF9F0A" },
  { id: "contenido", name: "Contenido", color: "#FF375F" },
  { id: "personal", name: "Personal", color: "#14B8A6" },
];

const ESTADOS = [
  { id: "pendiente", name: "Pendiente", color: "#B0B0B8" },
  { id: "curso", name: "En curso", color: BEDITAS_BLUE },
  { id: "esperando", name: "Esperando", color: "#FF9F0A" },
  { id: "hecha", name: "Hecha", color: "#30B15A" },
];

const BUCKETS = [
  { id: "hoy", name: "Hoy" },
  { id: "semana", name: "Esta semana" },
  { id: "backlog", name: "Sin fecha" },
];

const DIAS = ["D", "L", "M", "X", "J", "V", "S"];

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const area = (id) => AREAS.find((a) => a.id === id) || AREAS[5];
const estado = (id) => ESTADOS.find((e) => e.id === id) || ESTADOS[0];

// Últimos 7 días, del más antiguo al de hoy.
function ultimos7() {
  return Array.from({ length: 7 }, (_, i) => {
    const f = daysAgo(6 - i);
    return { fecha: f, dia: DIAS[new Date(f + "T00:00").getDay()] };
  });
}

function progresoHitos(p) {
  const t = p.hitos.length;
  return t ? p.hitos.filter((h) => h.done).length / t : 0;
}

/* Mensajes de tendencia, siempre en tono de ánimo. */
function tendenciaTabaco(hoy, ayer) {
  if (ayer == null) return "Primer registro. A partir de aquí solo se puede mejorar.";
  if (hoy < ayer) return "Hoy vas por debajo de ayer. Buen ritmo, sigue así.";
  if (hoy === ayer) return "Igual que ayer. Mañana, a por uno menos.";
  return "Ayer lo hiciste mejor, y mañana también lo harás mejor.";
}
function tendenciaSemanal(estaSemana, semanaAnterior) {
  if (semanaAnterior === 0 && estaSemana === 0) return "Semana limpia hasta ahora.";
  if (semanaAnterior === 0) return "Ya tienes con qué comparar la semana que viene.";
  if (estaSemana < semanaAnterior) return `Esta semana ${semanaAnterior - estaSemana} menos que la anterior. Vas bien.`;
  if (estaSemana === semanaAnterior) return "Misma cifra que la semana pasada. El próximo empujón la baja.";
  return "Semana un poco más alta, nada que la siguiente no arregle.";
}

/* ---------- piezas ---------- */

function Ring({ value, color, size = 44 }) {
  const r = size / 2 - 4, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity=".15" strokeWidth="5" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

function Barras({ datos, color }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  const W = 280, H = 96, n = datos.length, gap = 10;
  const bw = (W - gap * (n - 1)) / n;
  return (
    <svg viewBox={`0 0 ${W} ${H + 22}`} className="barras" role="img" aria-label="Últimos 7 días">
      {datos.map((d, i) => {
        const h = d.valor === 0 ? 3 : Math.round((d.valor / max) * H);
        const x = i * (bw + gap);
        const hoy = i === n - 1;
        return (
          <g key={d.fecha}>
            {d.valor > 0 && (
              <text x={x + bw / 2} y={H - h - 5} textAnchor="middle" className="barval" fill={color}>{d.valor}</text>
            )}
            <rect x={x} y={H - h} width={bw} height={h} rx="4" fill={color} fillOpacity={hoy ? 1 : 0.28} />
            <text x={x + bw / 2} y={H + 15} textAnchor="middle" className="barlbl">{d.dia}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Pill({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const e = estado(value);
  return (
    <div className="pill-wrap">
      <button className="pill" style={{ background: e.color }} onClick={() => setOpen(!open)}>{e.name}</button>
      {open && (
        <>
          <div className="scrim" onClick={() => setOpen(false)} />
          <div className="menu">
            {ESTADOS.map((s) => (
              <button key={s.id} className="menu-item" onClick={() => { onChange(s.id); setOpen(false); }}>
                <span className="swatch" style={{ background: s.color }} />{s.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function BucketPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="pill-wrap">
      <button className="mini" onClick={() => setOpen(!open)}>{BUCKETS.find((b) => b.id === value).name}</button>
      {open && (
        <>
          <div className="scrim" onClick={() => setOpen(false)} />
          <div className="menu">
            {BUCKETS.map((b) => (
              <button key={b.id} className="menu-item" onClick={() => { onChange(b.id); setOpen(false); }}>{b.name}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Item({ it, ctx, mostrarArea = true }) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState("");
  const hechas = it.subtareas.filter((s) => s.done).length;

  const upd = (patch) => {
    ctx.set((s) => ({ ...s, items: s.items.map((x) => x.id === it.id ? { ...x, ...patch } : x) }));
    ctx.sync(() => api.actualizarItem(it.id, patch));
  };
  const setEstado = (e) => upd({ estado: e, hechaEl: e === "hecha" ? today() : null });

  const toggleSub = (s) => {
    ctx.set((st) => ({
      ...st,
      items: st.items.map((x) => x.id !== it.id ? x
        : { ...x, subtareas: x.subtareas.map((y) => y.id === s.id ? { ...y, done: !y.done } : y) }),
    }));
    ctx.sync(() => api.actualizarSubtarea(s.id, !s.done));
  };

  const addSub = async () => {
    if (!sub.trim()) return;
    const texto = sub.trim();
    setSub("");
    try {
      const nueva = await api.crearSubtarea(ctx.userId, it.id, texto, it.subtareas.length);
      ctx.set((st) => ({
        ...st,
        items: st.items.map((x) => x.id === it.id ? { ...x, subtareas: [...x.subtareas, nueva] } : x),
      }));
    } catch { ctx.fallo(); }
  };

  const borrar = () => {
    ctx.set((s) => ({ ...s, items: s.items.filter((x) => x.id !== it.id) }));
    ctx.sync(() => api.borrarItem(it.id));
  };

  return (
    <div className={"item" + (it.estado === "hecha" ? " done" : "")}>
      <div className="item-main">
        <button className="chev-btn" onClick={() => setOpen(!open)} aria-label="Ver subtareas">
          <ChevronRight size={14} color="#C7C7CC" className={"chev" + (open ? " open" : "")} />
        </button>
        <div className="item-body">
          <span className="item-title">{it.titulo}</span>
          <span className="item-meta">
            {mostrarArea && <><span className="dot" style={{ background: area(it.areaId).color }} />{area(it.areaId).name}</>}
            {it.subtareas.length > 0 && <span className="subcount">{hechas}/{it.subtareas.length}</span>}
          </span>
        </div>
        <Pill value={it.estado} onChange={setEstado} />
      </div>
      {open && (
        <div className="subs">
          {it.subtareas.map((s) => (
            <button key={s.id} className={"sub" + (s.done ? " done" : "")} onClick={() => toggleSub(s)}>
              <span className="check sm" style={{ borderColor: s.done ? area(it.areaId).color : undefined, background: s.done ? area(it.areaId).color : "transparent" }}>
                {s.done && <Check size={10} strokeWidth={3} color="#fff" />}
              </span>{s.titulo}
            </button>
          ))}
          <div className="sub-add">
            <Plus size={13} color="#B0B0B8" />
            <input value={sub} placeholder="Añadir subtarea" onChange={(e) => setSub(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSub()} />
          </div>
          <div className="sub-foot">
            <BucketPicker value={it.bucket} onChange={(b) => upd({ bucket: b })} />
            <div className="area-mini">
              {AREAS.map((a) => (
                <button key={a.id} className="adot" onClick={() => upd({ areaId: a.id })}
                  style={{ background: a.color, opacity: it.areaId === a.id ? 1 : .25 }} aria-label={a.name} />
              ))}
            </div>
            <button className="mini ghost" onClick={borrar}><X size={12} /> Borrar</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Composer({ ctx, bucketInicial, onClose }) {
  const [txt, setTxt] = useState("");
  const [areaId, setAreaId] = useState("beditas");
  const [bucket, setBucket] = useState(bucketInicial);
  const [enviando, setEnviando] = useState(false);
  const ref = useRef(null);
  useEffect(() => { ref.current && ref.current.focus(); }, []);

  const submit = async () => {
    if (!txt.trim() || enviando) return;
    setEnviando(true);
    try {
      const nuevo = await api.crearItem(ctx.userId, { titulo: txt.trim(), areaId, bucket });
      ctx.set((s) => ({ ...s, items: [...s.items, nuevo] }));
      setTxt("");
    } catch { ctx.fallo(); }
    setEnviando(false);
  };

  return (
    <div className="composer">
      <input ref={ref} className="composer-input" value={txt} placeholder="¿Qué hay que hacer?"
        onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
      <div className="chips">
        {AREAS.map((a) => (
          <button key={a.id} className="chip" onClick={() => setAreaId(a.id)}
            style={areaId === a.id ? { background: a.color, borderColor: a.color, color: "#fff" } : {}}>{a.name}</button>
        ))}
      </div>
      <div className="composer-foot">
        <div className="seg">
          {BUCKETS.map((b) => (
            <button key={b.id} className={"seg-btn" + (bucket === b.id ? " on" : "")} onClick={() => setBucket(b.id)}>{b.name}</button>
          ))}
        </div>
        <div>
          <button className="mini ghost" onClick={onClose}>Cerrar</button>
          <button className="primary" onClick={submit} disabled={enviando}>Añadir</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- seguimiento diario (Hoy) ---------- */

function ContadorHoy({ p, ctx }) {
  const c = area(p.areaId).color;
  const hoy = p.conteos[today()] || 0;

  const fijar = (v) => {
    const valor = Math.max(0, v);
    ctx.set((s) => ({
      ...s,
      procesos: s.procesos.map((x) => x.id !== p.id ? x
        : { ...x, conteos: { ...x.conteos, [today()]: valor } }),
    }));
    ctx.sync(() => api.fijarConteo(ctx.userId, p.id, today(), valor));
  };

  return (
    <div className="track">
      <div className="track-body">
        <span className="track-title">{p.titulo} hoy</span>
        <span className="track-sub">{hoy === 0 ? "Ninguno todavía" : hoy === 1 ? "1 hasta ahora" : `${hoy} hasta ahora`}</span>
      </div>
      <div className="stepper">
        <button className="step" onClick={() => fijar(hoy - 1)} disabled={hoy === 0} aria-label="Uno menos"><Minus size={16} /></button>
        <span className="step-val">{hoy}</span>
        <button className="step add" style={{ background: c }} onClick={() => fijar(hoy + 1)} aria-label="Uno más"><Plus size={16} color="#fff" /></button>
      </div>
    </div>
  );
}

function TestsHoy({ p, ctx }) {
  const hoyTests = p.tests.filter((t) => t.fecha === today());
  const ok = hoyTests.filter((t) => t.aprobado).length;

  const anadir = async (aprobado) => {
    try {
      const nuevo = await api.crearTest(ctx.userId, p.id, today(), aprobado);
      ctx.set((s) => ({ ...s, procesos: s.procesos.map((x) => x.id === p.id ? { ...x, tests: [...x.tests, nuevo] } : x) }));
    } catch { ctx.fallo(); }
  };

  return (
    <div className="track">
      <div className="track-body">
        <span className="track-title">Tests de hoy</span>
        <span className="track-sub">{hoyTests.length === 0 ? "Aún ninguno" : `${hoyTests.length} hechos · ${ok} aprobados`}</span>
      </div>
      <div className="test-btns">
        <button className="test-btn ok" onClick={() => anadir(true)}>Apto</button>
        <button className="test-btn no" onClick={() => anadir(false)}>No apto</button>
      </div>
    </div>
  );
}

/* ---------- vistas ---------- */

function Hoy({ st, ctx }) {
  const items = st.items.filter((i) => i.bucket === "hoy");
  const abiertas = items.filter((i) => i.estado !== "hecha");
  const contadores = st.procesos.filter((p) => p.tipo === "contador");
  const conTests = st.procesos.filter((p) => p.tipo === "tests");
  const fecha = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <header className="head">
        <div className="head-txt">
          <p className="eyebrow">{fecha}</p>
          <h1>Hoy</h1>
          <p className="sub">{abiertas.length === 0 ? "Nada abierto." : `${abiertas.length} abierta${abiertas.length > 1 ? "s" : ""} · ${items.length - abiertas.length} cerrada${items.length - abiertas.length === 1 ? "" : "s"}`}</p>
        </div>
        <button className="mini ghost" onClick={() => supabase.auth.signOut()} aria-label="Cerrar sesión"><LogOut size={15} /></button>
      </header>

      {(contadores.length > 0 || conTests.length > 0) && (
        <section className="card">
          <p className="section-label">Seguimiento de hoy</p>
          {contadores.map((p) => <ContadorHoy key={p.id} p={p} ctx={ctx} />)}
          {conTests.map((p) => <TestsHoy key={p.id} p={p} ctx={ctx} />)}
        </section>
      )}

      <section className="card">
        {items.length === 0
          ? <div className="empty">Hoy está vacío. Tráete tareas desde el tablero o un siguiente paso desde Procesos.</div>
          : items.map((i) => <Item key={i.id} it={i} ctx={ctx} />)}
      </section>
    </>
  );
}

function Tablero({ st, ctx }) {
  const [group, setGroup] = useState("area");
  const [filtro, setFiltro] = useState([]);
  const [verHechas, setVerHechas] = useState(false);

  const base = st.items
    .filter((i) => !filtro.length || filtro.includes(i.areaId))
    .filter((i) => verHechas || i.estado !== "hecha");

  let grupos;
  if (group === "area") grupos = AREAS.map((a) => ({ key: a.id, label: a.name, color: a.color, items: base.filter((i) => i.areaId === a.id) }));
  else if (group === "estado") grupos = ESTADOS.map((e) => ({ key: e.id, label: e.name, color: e.color, items: base.filter((i) => i.estado === e.id) }));
  else grupos = BUCKETS.map((b) => ({ key: b.id, label: b.name, color: "#8A8A8E", items: base.filter((i) => i.bucket === b.id) }));
  grupos = grupos.filter((g) => g.items.length);

  const toggleFiltro = (id) => setFiltro((f) => f.includes(id) ? f.filter((x) => x !== id) : [...f, id]);

  return (
    <>
      <header className="head">
        <div className="head-txt">
          <p className="eyebrow">Un solo tablero</p>
          <h1>Tablero</h1>
          <p className="sub">Todo junto. Agrupa o filtra en vez de cambiar de sitio.</p>
        </div>
      </header>

      <div className="controls">
        <div className="seg wide">
          {[["area", "Por área"], ["estado", "Por estado"], ["cuando", "Por cuándo"]].map(([k, l]) => (
            <button key={k} className={"seg-btn" + (group === k ? " on" : "")} onClick={() => setGroup(k)}>{l}</button>
          ))}
        </div>
        <div className="chips">
          <span className="filter-ico"><Filter size={12} color="#8A8A8E" /></span>
          {AREAS.map((a) => (
            <button key={a.id} className="chip" onClick={() => toggleFiltro(a.id)}
              style={filtro.includes(a.id) ? { background: a.color, borderColor: a.color, color: "#fff" } : {}}>{a.name}</button>
          ))}
          <button className="chip" onClick={() => setVerHechas(!verHechas)}
            style={verHechas ? { background: "#30B15A", borderColor: "#30B15A", color: "#fff" } : {}}>Hechas</button>
        </div>
      </div>

      {grupos.length === 0 ? (
        <section className="card"><div className="empty">Nada que mostrar con este filtro.</div></section>
      ) : grupos.map((g) => {
        const cerradas = g.items.filter((i) => i.estado === "hecha").length;
        return (
          <section className="card" key={g.key}>
            <div className="group-head">
              <span className="group-bar" style={{ background: g.color }} />
              <span className="group-label" style={{ color: g.color }}>{g.label}</span>
              <span className="group-count">{cerradas}/{g.items.length}</span>
            </div>
            {g.items.map((i) => <Item key={i.id} it={i} ctx={ctx} mostrarArea={group !== "area"} />)}
          </section>
        );
      })}
    </>
  );
}

function ProcesoContador({ p }) {
  const c = area(p.areaId).color;
  const dias = ultimos7();
  const datos = dias.map((d) => ({ ...d, valor: p.conteos[d.fecha] || 0 }));
  const hoy = p.conteos[today()] || 0;
  const ayer = p.conteos[daysAgo(1)] !== undefined ? p.conteos[daysAgo(1)] : null;
  const estaSemana = datos.reduce((a, d) => a + d.valor, 0);
  const semanaAnterior = Array.from({ length: 7 }, (_, i) => p.conteos[daysAgo(7 + i)] || 0).reduce((a, b) => a + b, 0);

  return (
    <section className="card">
      <div className="proceso-head static">
        <div className="big-num" style={{ color: c }}>{hoy}<span>hoy</span></div>
        <span className="item-body">
          <span className="proceso-title">{p.titulo}</span>
          <span className="item-meta"><span className="dot" style={{ background: c }} />{area(p.areaId).name} · {estaSemana} en 7 días</span>
        </span>
      </div>
      <div className="stats">
        <Barras datos={datos} color={c} />
        <p className="trend">{tendenciaTabaco(hoy, ayer)}</p>
        <p className="trend soft">{tendenciaSemanal(estaSemana, semanaAnterior)}</p>
      </div>
    </section>
  );
}

function ProcesoTests({ p, ctx }) {
  const c = area(p.areaId).color;
  const [open, setOpen] = useState(false);
  const dias = ultimos7();
  const datos = dias.map((d) => ({ ...d, valor: p.tests.filter((t) => t.fecha === d.fecha).length }));
  const semana = p.tests.filter((t) => dias.some((d) => d.fecha === t.fecha));
  const ok = semana.filter((t) => t.aprobado).length;
  const v = progresoHitos(p);

  const toggleHito = (h) => {
    ctx.set((s) => ({
      ...s,
      procesos: s.procesos.map((x) => x.id !== p.id ? x
        : { ...x, hitos: x.hitos.map((y) => y.id === h.id ? { ...y, done: !y.done } : y) }),
    }));
    ctx.sync(() => api.actualizarHito(h.id, !h.done));
  };

  return (
    <section className="card">
      <button className="proceso-head" onClick={() => setOpen(!open)}>
        <Ring value={v} color={c} />
        <span className="item-body">
          <span className="proceso-title">{p.titulo}</span>
          <span className="item-meta"><span className="dot" style={{ background: c }} />{Math.round(v * 100)}% · {semana.length} tests / 7 días</span>
        </span>
        <ChevronRight size={16} color="#C7C7CC" className={"chev" + (open ? " open" : "")} />
      </button>
      <div className="stats">
        <Barras datos={datos} color={c} />
        <p className="trend">{semana.length === 0 ? "Sin tests esta semana. El primero cuenta." : `${semana.length} tests esta semana, ${ok} aprobados. Cada repetición suma.`}</p>
      </div>
      {open && p.hitos.length > 0 && (
        <div className="subs">
          {p.hitos.map((h) => (
            <button key={h.id} className={"sub" + (h.done ? " done" : "")} onClick={() => toggleHito(h)}>
              <span className="check sm" style={{ borderColor: h.done ? c : undefined, background: h.done ? c : "transparent" }}>
                {h.done && <Check size={10} strokeWidth={3} color="#fff" />}
              </span>{h.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function ProcesoHitos({ p, ctx }) {
  const c = area(p.areaId).color;
  const [open, setOpen] = useState(false);
  const v = progresoHitos(p);

  const toggleHito = (h) => {
    ctx.set((s) => ({
      ...s,
      procesos: s.procesos.map((x) => x.id !== p.id ? x
        : { ...x, hitos: x.hitos.map((y) => y.id === h.id ? { ...y, done: !y.done } : y) }),
    }));
    ctx.sync(() => api.actualizarHito(h.id, !h.done));
  };
  const editarPaso = (v2) => {
    ctx.set((s) => ({ ...s, procesos: s.procesos.map((x) => x.id === p.id ? { ...x, siguientePaso: v2 } : x) }));
    ctx.syncDebounce(p.id, () => api.actualizarProceso(p.id, { siguientePaso: v2 }));
  };
  const aHoy = async () => {
    if (!p.siguientePaso.trim()) return;
    try {
      const nuevo = await api.crearItem(ctx.userId, { titulo: p.siguientePaso, areaId: p.areaId, bucket: "hoy" });
      ctx.set((s) => ({ ...s, items: [...s.items, nuevo] }));
    } catch { ctx.fallo(); }
  };

  return (
    <section className="card">
      <button className="proceso-head" onClick={() => setOpen(!open)}>
        <Ring value={v} color={c} />
        <span className="item-body">
          <span className="proceso-title">{p.titulo}</span>
          <span className="item-meta"><span className="dot" style={{ background: c }} />{area(p.areaId).name} · {Math.round(v * 100)}%</span>
        </span>
        <ChevronRight size={16} color="#C7C7CC" className={"chev" + (open ? " open" : "")} />
      </button>
      <div className="next">
        <span className="next-label">Siguiente paso</span>
        <input className="next-input" value={p.siguientePaso} placeholder="Escribe la próxima acción concreta"
          onChange={(e) => editarPaso(e.target.value)} />
        <button className="primary sm" style={{ background: c }} onClick={aHoy}>Añadir a Hoy</button>
      </div>
      {open && p.hitos.length > 0 && (
        <div className="subs">
          {p.hitos.map((h) => (
            <button key={h.id} className={"sub" + (h.done ? " done" : "")} onClick={() => toggleHito(h)}>
              <span className="check sm" style={{ borderColor: h.done ? c : undefined, background: h.done ? c : "transparent" }}>
                {h.done && <Check size={10} strokeWidth={3} color="#fff" />}
              </span>{h.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function Procesos({ st, ctx }) {
  return (
    <>
      <header className="head">
        <div className="head-txt">
          <p className="eyebrow">Medio plazo</p>
          <h1>Procesos</h1>
          <p className="sub">Objetivos que avanzan poco a poco. El "siguiente paso" es la próxima acción concreta; el botón la convierte en tarea de Hoy.</p>
        </div>
      </header>
      {st.procesos.map((p) =>
        p.tipo === "contador" ? <ProcesoContador key={p.id} p={p} />
        : p.tipo === "tests" ? <ProcesoTests key={p.id} p={p} ctx={ctx} />
        : <ProcesoHitos key={p.id} p={p} ctx={ctx} />
      )}
    </>
  );
}

/* ---------- acceso ---------- */

function Login() {
  const [email, setEmail] = useState("");
  const [estadoEnvio, setEstadoEnvio] = useState(null);

  const entrar = async () => {
    if (!email.includes("@")) return;
    setEstadoEnvio("enviando");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setEstadoEnvio(error ? "error" : "enviado");
  };

  return (
    <div className="login">
      <h1>CRM</h1>
      {estadoEnvio === "enviado" ? (
        <p>Te he enviado un enlace a {email}. Ábrelo desde este mismo dispositivo para entrar.</p>
      ) : (
        <>
          <p>Escribe tu email y recibirás un enlace de acceso. No hay contraseña que recordar.</p>
          <input type="email" inputMode="email" autoComplete="email" placeholder="tu@email.com"
            value={email} onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && entrar()} />
          <button className="primary" onClick={entrar} disabled={estadoEnvio === "enviando"}>
            {estadoEnvio === "enviando" ? "Enviando…" : "Enviar enlace"}
          </button>
          {estadoEnvio === "error" && <p style={{ marginTop: 12, color: "#C0392B" }}>No se pudo enviar el enlace. Revisa el email e inténtalo otra vez.</p>}
        </>
      )}
    </div>
  );
}

/* ---------- app ---------- */

export default function App() {
  const [sesion, setSesion] = useState(undefined);
  const [st, setSt] = useState(null);
  const [tab, setTab] = useState("hoy");
  const [comp, setComp] = useState(false);
  const [error, setError] = useState(null);
  const timers = useRef({});

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!sesion) { setSt(null); return; }
    api.cargarTodo().then(setSt).catch(() => setError("No se pudieron cargar los datos. Comprueba la conexión."));
  }, [sesion]);

  const ctx = {
    userId: sesion?.user?.id,
    set: (fn) => setSt((s) => (typeof fn === "function" ? fn(s) : fn)),
    fallo: () => setError("No se pudo guardar el último cambio. Recarga para ver el estado real."),
    sync: (fn) => { fn().then(() => setError(null)).catch(() => ctx.fallo()); },
    syncDebounce: (key, fn) => {
      clearTimeout(timers.current[key]);
      timers.current[key] = setTimeout(() => fn().catch(() => ctx.fallo()), 500);
    },
  };

  if (sesion === undefined) return <div className="app"><div className="loading">Cargando…</div></div>;
  if (!sesion) return <Login />;

  const tabs = [
    { id: "hoy", label: "Hoy", icon: Sun },
    { id: "tablero", label: "Tablero", icon: LayoutGrid },
    { id: "procesos", label: "Procesos", icon: Target },
  ];
  const abiertasHoy = st ? st.items.filter((i) => i.bucket === "hoy" && i.estado !== "hecha").length : 0;

  return (
    <div className="app">
      <div className="scroll">
        {error && <div className="banner">{error}</div>}
        {!st ? <div className="loading">Cargando…</div> : (
          <>
            {tab === "hoy" && <Hoy st={st} ctx={ctx} />}
            {tab === "tablero" && <Tablero st={st} ctx={ctx} />}
            {tab === "procesos" && <Procesos st={st} ctx={ctx} />}
            {comp && <Composer ctx={ctx} bucketInicial={tab === "hoy" ? "hoy" : "backlog"} onClose={() => setComp(false)} />}
            <div className="spacer" />
          </>
        )}
      </div>
      {st && !comp && tab !== "procesos" && (
        <button className="fab" onClick={() => setComp(true)} aria-label="Añadir tarea"><Plus size={22} color="#fff" /></button>
      )}
      <nav className="tabbar">
        {tabs.map((t) => {
          const I = t.icon;
          return (
            <button key={t.id} className={"tab" + (tab === t.id ? " on" : "")} onClick={() => setTab(t.id)}>
              <span className="tab-ico">
                <I size={20} strokeWidth={tab === t.id ? 2.3 : 1.8} />
                {t.id === "hoy" && abiertasHoy > 0 && <span className="badge">{abiertasHoy}</span>}
              </span>{t.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
