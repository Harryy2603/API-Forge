import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, TrendingDown, Activity, Clock,
  AlertCircle, Globe, Zap, RefreshCw, Download,
  ChevronDown, CheckCircle2, XCircle, Calendar,
  Filter, ArrowUpRight, Minus, BarChart2
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type TimeRange = "1h" | "24h" | "7d" | "30d";

interface LogRow {
  id: string; status: number; method: HttpMethod;
  path: string; latency: number; time: string;
  ip: string; size: string;
}

interface SummaryCard {
  label: string; value: string; delta: string;
  up: boolean | null; icon: React.ElementType;
  color: string; sparkData: number[];
}

// ─── Mock Data Generators ─────────────────────────────────────────────────────
const PATHS = ["/users", "/users/:id", "/posts", "/auth/login", "/auth/refresh", "/posts/:id", "/analytics/events"];
const METHODS: HttpMethod[] = ["GET","GET","GET","POST","POST","PUT","PATCH","DELETE"];

function randomLog(id: number): LogRow {
  const method = METHODS[Math.floor(Math.random() * METHODS.length)];
  const path   = PATHS[Math.floor(Math.random() * PATHS.length)];
  const ok     = Math.random() > 0.08;
  const status = ok ? (method === "POST" ? 201 : 200) : (Math.random() > 0.4 ? 404 : 500);
  const latency = Math.round(20 + Math.random() * 200);
  const mins   = Math.floor(Math.random() * 60);
  const secs   = Math.floor(Math.random() * 60);
  return {
    id: `log-${id}`,
    status, method, path, latency,
    time: `${mins}m ${secs}s ago`,
    ip: `${Math.floor(Math.random()*200)+50}.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}`,
    size: `${Math.floor(Math.random()*80+2)}KB`,
  };
}

const LOGS: LogRow[] = Array.from({ length: 40 }, (_, i) => randomLog(i));

// Generate time-series data
function genTimeSeries(points: number, base: number, variance: number): number[] {
  let v = base;
  return Array.from({ length: points }, () => {
    v = Math.max(0, v + (Math.random() - 0.48) * variance);
    return Math.round(v);
  });
}

const TIME_LABELS_24H = Array.from({ length: 24 }, (_, i) => {
  const h = (new Date().getHours() - 23 + i + 24) % 24;
  return `${h.toString().padStart(2,"0")}:00`;
});
const TIME_LABELS_7D = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

const SERIES_24H = genTimeSeries(24, 42000, 12000);
const SERIES_7D  = [280000, 340000, 295000, 410000, 385000, 210000, 320000];

// ─── Constants ────────────────────────────────────────────────────────────────
const METHOD_CFG: Record<HttpMethod, { bg:string; text:string; border:string }> = {
  GET:    { bg:"rgba(16,185,129,0.1)",  text:"#10b981", border:"rgba(16,185,129,0.25)"  },
  POST:   { bg:"rgba(245,158,11,0.1)",  text:"#f59e0b", border:"rgba(245,158,11,0.25)"  },
  PUT:    { bg:"rgba(96,165,250,0.1)",  text:"#60a5fa", border:"rgba(96,165,250,0.25)"  },
  PATCH:  { bg:"rgba(167,139,250,0.1)", text:"#a78bfa", border:"rgba(167,139,250,0.25)" },
  DELETE: { bg:"rgba(239,68,68,0.1)",   text:"#ef4444", border:"rgba(239,68,68,0.25)"   },
};

// ─── Global Styles ────────────────────────────────────────────────────────────
function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800;900&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
      *, *::before, *::after { box-sizing: border-box; }
      body { margin: 0; background: #09090b; }
      ::-webkit-scrollbar { width: 5px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #27272a; border-radius: 3px; }
      @keyframes spin { to { transform: rotate(360deg); } }
      @keyframes live-blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
      @keyframes count-up { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
    `}</style>
  );
}

// ─── Sparkline ────────────────────────────────────────────────────────────────
function Sparkline({ data, color, width=80, height=28 }: { data:number[]; color:string; width?:number; height?:number }) {
  if (!data.length) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * (width - 4) + 2;
    const y = height - 2 - ((v - min) / range) * (height - 4);
    return `${x},${y}`;
  });
  const pathD = `M ${pts.join(" L ")}`;
  const areaD = `M 2,${height} L ${pts.join(" L ")} L ${(data.length-1)/(data.length-1)*(width-4)+2},${height} Z`;

  return (
    <svg width={width} height={height} style={{ overflow:"visible", flexShrink:0 }}>
      <defs>
        <linearGradient id={`sg-${color.replace("#","")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#sg-${color.replace("#","")})`}/>
      <path d={pathD} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      {/* Last dot */}
      <circle cx={(data.length-1)/(data.length-1)*(width-4)+2}
        cy={height - 2 - ((data[data.length-1]-min)/range)*(height-4)}
        r="2" fill={color}/>
    </svg>
  );
}

// ─── Main Line Chart ──────────────────────────────────────────────────────────
function LineChart({ data, labels, color="#7c3aed", height=220 }: {
  data: number[]; labels: string[]; color?: string; height?: number;
}) {
  const [hovered, setHovered] = useState<number|null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dims, setDims] = useState({ w: 900, h: height });

  useEffect(() => {
    const obs = new ResizeObserver(entries => {
      for (const e of entries) {
        setDims({ w: e.contentRect.width, h: height });
      }
    });
    if (svgRef.current?.parentElement) obs.observe(svgRef.current.parentElement);
    return () => obs.disconnect();
  }, [height]);

  const W = dims.w; const H = dims.h;
  const PAD = { top:20, right:20, bottom:36, left:56 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top  - PAD.bottom;

  const min = 0;
  const max = Math.max(...data) * 1.15;

  const toX = (i: number) => PAD.left + (i / (data.length - 1)) * cW;
  const toY = (v: number) => PAD.top  + cH - ((v - min) / (max - min)) * cH;

  const pts = data.map((v,i) => ({ x: toX(i), y: toY(v), v }));
  const linePath = `M ${pts.map(p => `${p.x},${p.y}`).join(" L ")}`;
  const areaPath = `M ${PAD.left},${PAD.top+cH} L ${pts.map(p=>`${p.x},${p.y}`).join(" L ")} L ${PAD.left+cW},${PAD.top+cH} Z`;

  const yTicks = 5;
  const gridLines = Array.from({length:yTicks+1},(_,i) => ({
    y: PAD.top + (i/yTicks)*cH,
    v: Math.round(max - (i/yTicks)*(max-min)),
  }));

  const fmtVal = (v: number) => v >= 1000 ? `${(v/1000).toFixed(1)}K` : `${v}`;

  return (
    <div className="relative w-full" style={{ height }}>
      <svg ref={svgRef} width="100%" height={height} onMouseLeave={() => setHovered(null)}
        onMouseMove={e => {
          if (!svgRef.current) return;
          const rect = svgRef.current.getBoundingClientRect();
          const mx = e.clientX - rect.left;
          let best = 0, bestD = Infinity;
          pts.forEach((p, i) => { const d = Math.abs(p.x - mx); if (d < bestD) { bestD = d; best = i; } });
          setHovered(best);
        }}>
        <defs>
          <linearGradient id="chart-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18"/>
            <stop offset="100%" stopColor={color} stopOpacity="0"/>
          </linearGradient>
          <linearGradient id="chart-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563eb"/>
            <stop offset="100%" stopColor="#7c3aed"/>
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {gridLines.map((g, i) => (
          <g key={i}>
            <line x1={PAD.left} y1={g.y} x2={PAD.left+cW} y2={g.y}
              stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
            <text x={PAD.left - 8} y={g.y+4} textAnchor="end"
              style={{ fill:"#3f3f46", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>
              {fmtVal(g.v)}
            </text>
          </g>
        ))}

        {/* X labels */}
        {labels.map((l, i) => {
          const every = Math.ceil(labels.length / 8);
          if (i % every !== 0) return null;
          return (
            <text key={i} x={toX(i)} y={H - PAD.bottom + 18} textAnchor="middle"
              style={{ fill:"#3f3f46", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>
              {l}
            </text>
          );
        })}

        {/* Area */}
        <path d={areaPath} fill="url(#chart-area)"/>

        {/* Line */}
        <motion.path d={linePath} fill="none" stroke="url(#chart-line)"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          initial={{ pathLength:0, opacity:0 }} animate={{ pathLength:1, opacity:1 }}
          transition={{ duration:1.4, ease:"easeOut", delay:0.2 }}/>

        {/* Hover vertical line */}
        {hovered !== null && (
          <g>
            <line x1={pts[hovered].x} y1={PAD.top} x2={pts[hovered].x} y2={PAD.top+cH}
              stroke="rgba(139,92,246,0.4)" strokeWidth="1" strokeDasharray="4 3"/>
            <circle cx={pts[hovered].x} cy={pts[hovered].y} r="4"
              fill="#7c3aed" stroke="rgba(255,255,255,0.2)" strokeWidth="2"/>
            {/* Tooltip */}
            <g transform={`translate(${Math.min(pts[hovered].x+10, W-120)}, ${Math.max(pts[hovered].y-36, PAD.top)})`}>
              <rect x={0} y={0} width={108} height={38} rx={8}
                fill="#111113" stroke="rgba(139,92,246,0.3)" strokeWidth="1"/>
              <text x={10} y={14}
                style={{ fill:"#a78bfa", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>
                {labels[hovered]}
              </text>
              <text x={10} y={29}
                style={{ fill:"#f4f4f5", fontFamily:"'Syne',sans-serif", fontSize:13, fontWeight:700 }}>
                {fmtVal(pts[hovered].v)} reqs
              </text>
            </g>
          </g>
        )}

        {/* Data dots (sparse) */}
        {pts.filter((_,i) => data.length <= 10 || i%3===0).map((p,i) => (
          <circle key={i} cx={p.x} cy={p.y} r="2.5"
            fill="#09090b" stroke="#7c3aed" strokeWidth="1.5"/>
        ))}
      </svg>
    </div>
  );
}

// ─── Summary Card ─────────────────────────────────────────────────────────────
function SummaryCard({ card, index }: { card: SummaryCard; index: number }) {
  return (
    <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}
      transition={{ duration:0.5, delay:index*0.08, ease:[0.16,1,0.3,1] }}
      whileHover={{ y:-3, scale:1.01 }} className="p-5 rounded-2xl border relative overflow-hidden group cursor-default"
      style={{ background:"#18181b", borderColor:"#27272a" }}
      onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = `${card.color}30`)}
      onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = "#27272a")}>

      {/* Subtle bg glow */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{ background:`radial-gradient(ellipse 80% 60% at 50% 0%, ${card.color}08 0%, transparent 70%)` }}/>

      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background:`${card.color}15`, border:`1px solid ${card.color}25` }}>
            <card.icon size={13} style={{ color:card.color }}/>
          </div>
          <span className="text-xs font-semibold uppercase tracking-widest"
            style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>{card.label}</span>
        </div>
        <Sparkline data={card.sparkData} color={card.color} width={72} height={26}/>
      </div>

      <div className="flex items-end justify-between">
        <p className="text-3xl font-black tracking-tight"
          style={{ color:"#f4f4f5", fontFamily:"'Syne',sans-serif", animation:"count-up 0.5s ease forwards" }}>
          {card.value}
        </p>
        {card.up !== null && (
          <div className="flex items-center gap-1 mb-0.5">
            {card.up ? <TrendingUp size={12} style={{ color:"#10b981" }}/> : <TrendingDown size={12} style={{ color:"#ef4444" }}/>}
            <span className="text-xs font-semibold"
              style={{ color: card.up ? "#10b981" : "#ef4444", fontFamily:"'DM Sans',sans-serif" }}>
              {card.delta}
            </span>
          </div>
        )}
      </div>
      <p className="text-xs mt-1" style={{ color:"#3f3f46", fontFamily:"'DM Sans',sans-serif" }}>vs. previous period</p>
    </motion.div>
  );
}

// ─── Method Badge ─────────────────────────────────────────────────────────────
function MethodBadge({ method }: { method: HttpMethod }) {
  const c = METHOD_CFG[method];
  return (
    <span className="font-bold rounded tracking-wider text-center inline-block"
      style={{ background:c.bg, color:c.text, border:`1px solid ${c.border}`,
        fontFamily:"'JetBrains Mono',monospace", fontSize:10, padding:"2px 7px", minWidth:48 }}>
      {method}
    </span>
  );
}

// ─── Endpoint Breakdown ───────────────────────────────────────────────────────
function EndpointBar({ path, pct, calls, color }: { path:string; pct:number; calls:string; color:string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-400" style={{ fontFamily:"'JetBrains Mono',monospace" }}>{path}</span>
        <span className="text-xs font-semibold" style={{ color, fontFamily:"'JetBrains Mono',monospace" }}>{calls}</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
        <motion.div initial={{ width:0 }} animate={{ width:`${pct}%` }}
          transition={{ duration:1, delay:0.4, ease:[0.16,1,0.3,1] }}
          className="h-full rounded-full" style={{ background:color }}/>
      </div>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [range, setRange] = useState<TimeRange>("24h");
  const [live,  setLive]  = useState(true);
  const [logs,  setLogs]  = useState(LOGS);
  const [logFilter, setLogFilter] = useState<"all"|"errors">("all");
  const [refreshing, setRefreshing] = useState(false);

  // Live log ticker
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => {
      const newLog = randomLog(Date.now());
      setLogs(l => [newLog, ...l.slice(0, 49)]);
    }, 3200);
    return () => clearInterval(t);
  }, [live]);

  const refresh = async () => {
    setRefreshing(true);
    await new Promise(r => setTimeout(r, 900));
    setRefreshing(false);
  };

  const chartData   = range === "7d" ? SERIES_7D : SERIES_24H;
  const chartLabels = range === "7d" ? TIME_LABELS_7D : TIME_LABELS_24H;

  const CARDS: SummaryCard[] = [
    { label:"Total Requests", value:"10.2M",  delta:"+14.2%", up:true,  icon:Activity,     color:"#a78bfa", sparkData:genTimeSeries(20,8000,2500) },
    { label:"Avg Latency",    value:"68ms",   delta:"-4ms",   up:true,  icon:Clock,        color:"#10b981", sparkData:genTimeSeries(20,70,15)     },
    { label:"Error Rate",     value:"0.12%",  delta:"+0.01%", up:false, icon:AlertCircle,  color:"#f59e0b", sparkData:genTimeSeries(20,0.12,0.04) },
    { label:"Live Endpoints", value:"9",      delta:null as any, up:null, icon:Globe,       color:"#60a5fa", sparkData:genTimeSeries(20,9,0)       },
  ];

  const displayedLogs = logFilter === "errors" ? logs.filter(l => l.status >= 400) : logs;

  return (
    <>
      <GlobalStyles/>
      <div className="min-h-screen py-8 px-6" style={{ background:"#09090b" }}>
        <div className="max-w-7xl mx-auto space-y-6">

          {/* Page header */}
          <motion.div initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.5 }}
            className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-black text-white" style={{ fontFamily:"'Syne',sans-serif" }}>Analytics</h1>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                  style={{ background:"rgba(16,185,129,0.1)", border:"1px solid rgba(16,185,129,0.2)" }}>
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                    style={{ animation: live ? "live-blink 1.5s ease-in-out infinite" : "none" }}/>
                  <span className="text-xs font-semibold" style={{ color:"#10b981", fontFamily:"'JetBrains Mono',monospace" }}>
                    {live ? "Live" : "Paused"}
                  </span>
                </div>
              </div>
              <p className="text-sm text-zinc-500" style={{ fontFamily:"'DM Sans',sans-serif" }}>
                Commerce API · Real-time monitoring
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Time range */}
              <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background:"#18181b", border:"1px solid #27272a" }}>
                {(["1h","24h","7d","30d"] as TimeRange[]).map(r => (
                  <button key={r} onClick={() => setRange(r)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                    style={{
                      background: range===r ? "rgba(124,58,237,0.25)" : "transparent",
                      color: range===r ? "#a78bfa" : "#52525b",
                      fontFamily:"'JetBrains Mono',monospace",
                    }}>
                    {r}
                  </button>
                ))}
              </div>

              <button onClick={() => setLive(l => !l)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
                style={{
                  background: live ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.04)",
                  border:`1px solid ${live ? "rgba(16,185,129,0.25)" : "rgba(255,255,255,0.08)"}`,
                  color: live ? "#10b981" : "#52525b",
                  fontFamily:"'DM Sans',sans-serif",
                }}>
                <div className="w-2 h-2 rounded-full" style={{ background: live?"#10b981":"#3f3f46" }}/>
                {live ? "Live On" : "Paused"}
              </button>

              <button onClick={refresh}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-zinc-600 hover:text-zinc-300 transition-colors"
                style={{ background:"#18181b", border:"1px solid #27272a" }}>
                <RefreshCw size={13} style={{ animation: refreshing ? "spin 0.7s linear infinite" : "none" }}/>
              </button>

              <button className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
                style={{ background:"#18181b", border:"1px solid #27272a", fontFamily:"'DM Sans',sans-serif" }}>
                <Download size={13}/> Export
              </button>
            </div>
          </motion.div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {CARDS.map((c, i) => <SummaryCard key={i} card={c} index={i}/>)}
          </div>

          {/* Main Chart + Sidebar */}
          <div className="grid lg:grid-cols-[1fr_300px] gap-4">
            {/* Chart */}
            <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
              transition={{ duration:0.5, delay:0.35 }}
              className="rounded-2xl border overflow-hidden" style={{ background:"#18181b", borderColor:"#27272a" }}>
              <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor:"#27272a" }}>
                <div>
                  <h3 className="text-sm font-bold text-zinc-100 mb-0.5" style={{ fontFamily:"'Syne',sans-serif" }}>Requests over Time</h3>
                  <p className="text-xs text-zinc-600" style={{ fontFamily:"'DM Sans',sans-serif" }}>
                    {range === "7d" ? "Daily totals" : "Hourly breakdown"} · {range} window
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-0.5 rounded-full" style={{ background:"linear-gradient(90deg,#2563eb,#7c3aed)" }}/>
                    <span className="text-xs text-zinc-600" style={{ fontFamily:"'DM Sans',sans-serif" }}>Requests</span>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-white" style={{ fontFamily:"'Syne',sans-serif" }}>
                      {range === "7d" ? "2.24M" : "1.01M"}
                    </p>
                    <p className="text-xs text-emerald-400 font-medium" style={{ fontFamily:"'DM Sans',sans-serif" }}>+14.2%</p>
                  </div>
                </div>
              </div>
              <div className="p-6 pt-4">
                <AnimatePresence mode="wait">
                  <motion.div key={range} initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} transition={{ duration:0.25 }}>
                    <LineChart data={chartData} labels={chartLabels} height={200}/>
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>

            {/* Top Endpoints sidebar */}
            <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
              transition={{ duration:0.5, delay:0.45 }}
              className="rounded-2xl border overflow-hidden" style={{ background:"#18181b", borderColor:"#27272a" }}>
              <div className="px-5 py-4 border-b" style={{ borderColor:"#27272a" }}>
                <h3 className="text-sm font-bold text-zinc-100" style={{ fontFamily:"'Syne',sans-serif" }}>Top Endpoints</h3>
                <p className="text-xs text-zinc-600 mt-0.5" style={{ fontFamily:"'DM Sans',sans-serif" }}>By request volume</p>
              </div>
              <div className="p-5 space-y-4">
                {[
                  { path:"/posts",          pct:82, calls:"2.1M",  color:"#a78bfa" },
                  { path:"/users",          pct:58, calls:"1.2M",  color:"#60a5fa" },
                  { path:"/auth/login",     pct:30, calls:"620K",  color:"#f59e0b" },
                  { path:"/users/:id",      pct:24, calls:"840K",  color:"#10b981" },
                  { path:"/auth/refresh",   pct:14, calls:"310K",  color:"#fb923c" },
                  { path:"/posts/:id",      pct:10, calls:"215K",  color:"#f472b6" },
                ].map((e, i) => (
                  <EndpointBar key={i} {...e}/>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Status Breakdown Row */}
          <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { code:"2xx", label:"Success",       count:"99.88%", color:"#10b981", bg:"rgba(16,185,129,0.08)"  },
              { code:"3xx", label:"Redirects",     count:"0.02%",  color:"#60a5fa", bg:"rgba(96,165,250,0.08)"  },
              { code:"4xx", label:"Client Errors", count:"0.08%",  color:"#f59e0b", bg:"rgba(245,158,11,0.08)"  },
              { code:"5xx", label:"Server Errors", count:"0.02%",  color:"#ef4444", bg:"rgba(239,68,68,0.08)"   },
              { code:"P99", label:"Latency",       count:"312ms",  color:"#a78bfa", bg:"rgba(167,139,250,0.08)" },
              { code:"P50", label:"Median",        count:"52ms",   color:"#34d399", bg:"rgba(52,211,153,0.08)"  },
            ].map((s, i) => (
              <motion.div key={i} initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }}
                transition={{ duration:0.4, delay:0.5+i*0.05 }}
                className="p-4 rounded-xl border text-center"
                style={{ background:s.bg, borderColor:`${s.color}20` }}>
                <p className="text-xs font-black mb-1" style={{ color:s.color, fontFamily:"'JetBrains Mono',monospace" }}>{s.code}</p>
                <p className="text-lg font-black text-white mb-0.5" style={{ fontFamily:"'Syne',sans-serif" }}>{s.count}</p>
                <p className="text-xs" style={{ color:"#52525b", fontFamily:"'DM Sans',sans-serif" }}>{s.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Request Logs Table */}
          <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
            transition={{ duration:0.5, delay:0.55 }}
            className="rounded-2xl border overflow-hidden" style={{ background:"#18181b", borderColor:"#27272a" }}>
            {/* Table header */}
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor:"#27272a" }}>
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-bold text-zinc-100" style={{ fontFamily:"'Syne',sans-serif" }}>Request Logs</h3>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                  style={{ background: live?"rgba(16,185,129,0.1)":"rgba(255,255,255,0.04)",
                    border:`1px solid ${live?"rgba(16,185,129,0.2)":"rgba(255,255,255,0.07)"}` }}>
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background:live?"#10b981":"#3f3f46",
                    animation: live?"live-blink 1.5s ease-in-out infinite":"none" }}/>
                  <span className="text-xs font-semibold"
                    style={{ color:live?"#10b981":"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>
                    {live ? "Streaming" : "Static"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-0.5 rounded-lg" style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)" }}>
                  {(["all","errors"] as const).map(f => (
                    <button key={f} onClick={() => setLogFilter(f)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all"
                      style={{
                        background: logFilter===f ? (f==="errors"?"rgba(239,68,68,0.2)":"rgba(124,58,237,0.2)") : "transparent",
                        color: logFilter===f ? (f==="errors"?"#ef4444":"#a78bfa") : "#52525b",
                        fontFamily:"'JetBrains Mono',monospace",
                      }}>
                      {f}
                    </button>
                  ))}
                </div>
                <span className="text-xs px-2.5 py-1.5 rounded-lg"
                  style={{ background:"rgba(255,255,255,0.04)", color:"#3f3f46", border:"1px solid rgba(255,255,255,0.07)", fontFamily:"'JetBrains Mono',monospace" }}>
                  {displayedLogs.length} logs
                </span>
              </div>
            </div>

            {/* Column headers */}
            <div className="grid px-6 py-2.5 border-b text-xs font-semibold uppercase tracking-widest"
              style={{ gridTemplateColumns:"100px 80px 1fr 90px 80px 100px 80px", borderColor:"#27272a", color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>
              <span>Status</span><span>Method</span><span>Path</span>
              <span>Latency</span><span>Size</span><span className="hidden lg:block">IP</span><span>Time</span>
            </div>

            {/* Rows */}
            <div className="max-h-80 overflow-y-auto">
              <AnimatePresence initial={false}>
                {displayedLogs.slice(0, 30).map((row, i) => (
                  <motion.div key={row.id}
                    initial={{ opacity:0, backgroundColor:"rgba(139,92,246,0.08)" }}
                    animate={{ opacity:1, backgroundColor:"transparent" }}
                    exit={{ opacity:0, height:0 }}
                    transition={{ duration:0.4 }}
                    className="grid items-center px-6 py-3 border-b hover:bg-white/[0.02] transition-colors group"
                    style={{ gridTemplateColumns:"100px 80px 1fr 90px 80px 100px 80px", borderColor:"#1f1f22" }}>

                    {/* Status */}
                    <div className="flex items-center gap-2">
                      {row.status < 400
                        ? <CheckCircle2 size={12} className="text-emerald-400 flex-shrink-0"/>
                        : <XCircle size={12} className="text-red-400 flex-shrink-0"/>
                      }
                      <span className="text-xs font-bold"
                        style={{ color: row.status<300?"#10b981":row.status<500?"#f59e0b":"#ef4444", fontFamily:"'JetBrains Mono',monospace" }}>
                        {row.status}
                      </span>
                    </div>

                    {/* Method */}
                    <MethodBadge method={row.method}/>

                    {/* Path */}
                    <span className="text-xs text-zinc-400 pr-4 truncate" style={{ fontFamily:"'JetBrains Mono',monospace" }}>
                      {row.path}
                    </span>

                    {/* Latency */}
                    <span className="text-xs"
                      style={{ color: row.latency<80?"#10b981":row.latency<150?"#f59e0b":"#ef4444", fontFamily:"'JetBrains Mono',monospace" }}>
                      {row.latency}ms
                    </span>

                    {/* Size */}
                    <span className="text-xs" style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>{row.size}</span>

                    {/* IP */}
                    <span className="text-xs hidden lg:block" style={{ color:"#27272a", fontFamily:"'JetBrains Mono',monospace" }}>{row.ip}</span>

                    {/* Time */}
                    <span className="text-xs" style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>{row.time}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Table footer */}
            <div className="flex items-center justify-between px-6 py-3" style={{ background:"rgba(0,0,0,0.2)" }}>
              <span className="text-xs" style={{ color:"#27272a", fontFamily:"'JetBrains Mono',monospace" }}>
                Showing 30 of {displayedLogs.length} entries
              </span>
              <button className="flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-300 transition-colors"
                style={{ fontFamily:"'DM Sans',sans-serif" }}>
                View all logs <ArrowUpRight size={11}/>
              </button>
            </div>
          </motion.div>

        </div>
      </div>
    </>
  );
}