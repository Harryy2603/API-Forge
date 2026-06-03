import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap, ChevronRight, Globe, Activity, Key, Settings,
  Eye, EyeOff, Copy, Check, RefreshCw, Plus, Trash2,
  AlertTriangle, Shield, Clock, Layers, Edit3, Save,
  X, ArrowUpRight, Lock, Unlock, Code2, MoreHorizontal,
  Calendar, Hash, ChevronDown
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
type Tab = "overview" | "endpoints" | "apikeys" | "settings";
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface Endpoint {
  id: string; method: HttpMethod; path: string;
  description: string; protected: boolean;
  latency: number; status: number; calls: string;
}

interface ApiKey {
  id: string; name: string; key: string;
  created: string; lastUsed: string;
  scopes: string[]; active: boolean;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────
const ENDPOINTS: Endpoint[] = [
  { id:"e1", method:"GET",    path:"/users",          description:"List all users",        protected:false, latency:42,  status:200, calls:"1.2M" },
  { id:"e2", method:"GET",    path:"/users/:id",      description:"Get user by ID",        protected:true,  latency:28,  status:200, calls:"840K" },
  { id:"e3", method:"POST",   path:"/users",          description:"Create new user",       protected:true,  latency:89,  status:201, calls:"310K" },
  { id:"e4", method:"PUT",    path:"/users/:id",      description:"Update user",           protected:true,  latency:71,  status:200, calls:"128K" },
  { id:"e5", method:"DELETE", path:"/users/:id",      description:"Delete user",           protected:true,  latency:55,  status:204, calls:"22K"  },
  { id:"e6", method:"GET",    path:"/posts",          description:"List all posts",        protected:false, latency:38,  status:200, calls:"2.1M" },
  { id:"e7", method:"POST",   path:"/posts",          description:"Create post",           protected:true,  latency:110, status:201, calls:"95K"  },
  { id:"e8", method:"PATCH",  path:"/posts/:id",      description:"Patch post fields",     protected:true,  latency:65,  status:200, calls:"44K"  },
  { id:"e9", method:"POST",   path:"/auth/login",     description:"User login (JWT)",      protected:false, latency:120, status:200, calls:"620K" },
];

const API_KEYS: ApiKey[] = [
  { id:"k1", name:"Production",   key:"sk-forge-prod-a8Kx2mNp9qRs4tUv7wYz1ABC3DEF5GHI", created:"Apr 1, 2025",   lastUsed:"2 min ago",  scopes:["read","write","admin"], active:true  },
  { id:"k2", name:"Staging",      key:"sk-forge-stag-bL6nO3pQ8rS1tV4wX7yZ0BCD2EFG4HIJ", created:"Apr 15, 2025",  lastUsed:"1 hour ago", scopes:["read","write"],         active:true  },
  { id:"k3", name:"CI / Testing", key:"sk-forge-test-cM7oP4qR9sT2uW5xY8zA1BCE3FGH5IJK", created:"May 2, 2025",   lastUsed:"3 days ago", scopes:["read"],                 active:false },
];

// ─── Constants ────────────────────────────────────────────────────────────────
const METHOD_CFG: Record<HttpMethod, { bg: string; text: string; border: string }> = {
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
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800;900&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
      *, *::before, *::after { box-sizing: border-box; }
      body { margin: 0; background: #09090b; }
      ::-webkit-scrollbar { width: 5px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #27272a; border-radius: 3px; }
      @keyframes spin { to { transform: rotate(360deg); } }
      @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
      @keyframes pulse-ring { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.85)} }
    `}</style>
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

// ─── Copyable Field ───────────────────────────────────────────────────────────
function CopyButton({ text, size = 14 }: { text: string; size?: number }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <motion.button onClick={copy} whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all duration-200"
      style={{
        background: copied ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.05)",
        border: `1px solid ${copied ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.08)"}`,
        color: copied ? "#10b981" : "#52525b",
        fontFamily:"'DM Sans',sans-serif",
      }}>
      {copied ? <Check size={size-2}/> : <Copy size={size-2}/>}
      {copied ? "Copied!" : "Copy"}
    </motion.button>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab() {
  const stats = [
    { label:"Total Requests", value:"10.2M", delta:"+14.2%", up:true,  color:"#a78bfa" },
    { label:"Endpoints",      value:"9",     delta:"0",       up:null,  color:"#60a5fa" },
    { label:"Avg Latency",    value:"68ms",  delta:"-4ms",    up:true,  color:"#10b981" },
    { label:"Error Rate",     value:"0.12%", delta:"+0.01%",  up:false, color:"#f59e0b" },
  ];

  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div key={i} initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
            transition={{ duration:0.4, delay:i*0.07 }}
            className="p-5 rounded-2xl border"
            style={{ background:"#18181b", borderColor:"#27272a" }}>
            <p className="text-xs font-semibold uppercase tracking-widest mb-3"
              style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>{s.label}</p>
            <p className="text-3xl font-black mb-2 tracking-tight"
              style={{ color:"#f4f4f5", fontFamily:"'Syne',sans-serif" }}>{s.value}</p>
            {s.up !== null && (
              <span className="text-xs font-medium"
                style={{ color: s.up ? "#10b981" : "#ef4444", fontFamily:"'DM Sans',sans-serif" }}>
                {s.delta} this week
              </span>
            )}
          </motion.div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="rounded-2xl border overflow-hidden" style={{ background:"#18181b", borderColor:"#27272a" }}>
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor:"#27272a" }}>
          <h3 className="text-sm font-bold text-zinc-100" style={{ fontFamily:"'Syne',sans-serif" }}>Recent Requests</h3>
          <span className="text-xs" style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>Last 24 hours</span>
        </div>
        <div>
          {[
            { method:"GET",    path:"/users",      status:200, ms:42,  time:"2 min ago"  },
            { method:"POST",   path:"/auth/login", status:200, ms:120, time:"5 min ago"  },
            { method:"DELETE", path:"/users/:id",  status:404, ms:18,  time:"12 min ago" },
            { method:"GET",    path:"/posts",      status:200, ms:38,  time:"18 min ago" },
            { method:"POST",   path:"/users",      status:201, ms:89,  time:"31 min ago" },
          ].map((row, i) => (
            <div key={i} className="flex items-center gap-4 px-6 py-3.5 border-b hover:bg-white/[0.02] transition-colors"
              style={{ borderColor:"#27272a" }}>
              <MethodBadge method={row.method as HttpMethod}/>
              <span className="flex-1 text-sm text-zinc-400" style={{ fontFamily:"'JetBrains Mono',monospace" }}>{row.path}</span>
              <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                style={{
                  background: row.status < 300 ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                  color: row.status < 300 ? "#10b981" : "#ef4444",
                  border: `1px solid ${row.status < 300 ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)"}`,
                  fontFamily:"'JetBrains Mono',monospace",
                }}>
                {row.status}
              </span>
              <span className="text-xs w-12 text-right" style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>
                {row.ms}ms
              </span>
              <span className="text-xs w-20 text-right" style={{ color:"#3f3f46", fontFamily:"'DM Sans',sans-serif" }}>{row.time}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Framework badge */}
      <div className="flex items-center gap-6">
        {[
          { label:"Framework",   value:"Express.js",   icon:Code2   },
          { label:"Language",    value:"TypeScript",   icon:Hash    },
          { label:"Created",     value:"Apr 1, 2025",  icon:Calendar },
          { label:"Mock Server", value:"Running",      icon:Activity },
        ].map(({ label, value, icon:Icon }, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)" }}>
              <Icon size={13} className="text-zinc-600"/>
            </div>
            <div>
              <p className="text-xs" style={{ color:"#3f3f46", fontFamily:"'DM Sans',sans-serif" }}>{label}</p>
              <p className="text-sm font-semibold text-zinc-300" style={{ fontFamily:"'DM Sans',sans-serif" }}>{value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Endpoints Tab ────────────────────────────────────────────────────────────
function EndpointsTab() {
  const [search, setSearch] = useState("");
  const [filterMethod, setFilterMethod] = useState<HttpMethod | "ALL">("ALL");

  const filtered = ENDPOINTS.filter(e =>
    (filterMethod === "ALL" || e.method === filterMethod) &&
    e.path.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl flex-1 max-w-xs"
          style={{ background:"#18181b", border:"1px solid #27272a" }}>
          <Activity size={13} className="text-zinc-600"/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Filter endpoints..."
            className="bg-transparent flex-1 outline-none text-sm text-zinc-300"
            style={{ fontFamily:"'JetBrains Mono',monospace" }}/>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background:"#18181b", border:"1px solid #27272a" }}>
          {(["ALL","GET","POST","PUT","PATCH","DELETE"] as const).map(m => (
            <button key={m} onClick={() => setFilterMethod(m)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
              style={{
                background: filterMethod === m ? (m === "ALL" ? "rgba(124,58,237,0.25)" : METHOD_CFG[m as HttpMethod]?.bg) : "transparent",
                color: filterMethod === m ? (m === "ALL" ? "#a78bfa" : METHOD_CFG[m as HttpMethod]?.text) : "#3f3f46",
                fontFamily:"'JetBrains Mono',monospace",
              }}>
              {m}
            </button>
          ))}
        </div>
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white ml-auto"
          style={{ background:"linear-gradient(135deg,#7c3aed,#2563eb)", fontFamily:"'DM Sans',sans-serif" }}>
          <Plus size={14}/> Add Endpoint
        </button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border overflow-hidden" style={{ background:"#18181b", borderColor:"#27272a" }}>
        <div className="grid grid-cols-[48px_1fr_1.5fr_80px_80px_80px_60px] gap-0 px-5 py-3 border-b"
          style={{ borderColor:"#27272a" }}>
          {["", "Method + Path", "Description", "Status", "Latency", "Calls", ""].map((h, i) => (
            <span key={i} className="text-xs font-semibold uppercase tracking-widest"
              style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>{h}</span>
          ))}
        </div>
        <AnimatePresence>
          {filtered.map((ep, i) => (
            <motion.div key={ep.id} initial={{ opacity:0, x:-8 }} animate={{ opacity:1, x:0 }}
              transition={{ duration:0.25, delay:i*0.04 }}
              className="grid grid-cols-[48px_1fr_1.5fr_80px_80px_80px_60px] gap-0 items-center px-5 py-3.5 border-b hover:bg-white/[0.02] group transition-colors"
              style={{ borderColor:"#27272a" }}>
              <div className="flex items-center">
                {ep.protected
                  ? <Lock size={13} className="text-amber-500/60"/>
                  : <Unlock size={13} className="text-zinc-700"/>
                }
              </div>
              <div className="flex items-center gap-2.5">
                <MethodBadge method={ep.method}/>
                <span className="text-sm text-zinc-300" style={{ fontFamily:"'JetBrains Mono',monospace" }}>{ep.path}</span>
              </div>
              <span className="text-sm text-zinc-500 pr-4" style={{ fontFamily:"'DM Sans',sans-serif" }}>{ep.description}</span>
              <span className="text-xs font-semibold"
                style={{ color: ep.status < 300 ? "#10b981" : "#ef4444", fontFamily:"'JetBrains Mono',monospace" }}>
                {ep.status}
              </span>
              <span className="text-xs" style={{ color:"#71717a", fontFamily:"'JetBrains Mono',monospace" }}>{ep.latency}ms</span>
              <span className="text-xs font-semibold" style={{ color:"#a78bfa", fontFamily:"'JetBrains Mono',monospace" }}>{ep.calls}</span>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button className="w-7 h-7 flex items-center justify-center rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-white/[0.06] transition-colors">
                  <Edit3 size={12}/>
                </button>
                <button className="w-7 h-7 flex items-center justify-center rounded-lg text-zinc-700 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                  <Trash2 size={12}/>
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {filtered.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-zinc-600 text-sm" style={{ fontFamily:"'DM Sans',sans-serif" }}>No endpoints match your filter.</p>
          </div>
        )}
      </div>
      <p className="text-xs text-right" style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>
        {filtered.length} of {ENDPOINTS.length} endpoints
      </p>
    </div>
  );
}

// ─── API Keys Tab ─────────────────────────────────────────────────────────────
function ApiKeysTab() {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [keys, setKeys] = useState(API_KEYS);
  const [newKeyName, setNewKeyName] = useState("");
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const toggleReveal = (id: string) => setRevealed(r => ({ ...r, [id]: !r[id] }));

  const masked = (key: string) => key.slice(0, 14) + "•".repeat(28) + key.slice(-4);

  const revokeKey = (id: string) => setKeys(k => k.map(x => x.id === id ? { ...x, active:false } : x));

  const createKey = async () => {
    if (!newKeyName.trim()) return;
    setCreating(true);
    await new Promise(r => setTimeout(r, 1200));
    setKeys(k => [...k, {
      id: `k${Date.now()}`, name: newKeyName,
      key: `sk-forge-new-${Math.random().toString(36).slice(2,38)}`,
      created: "Just now", lastUsed: "Never",
      scopes: ["read"], active: true,
    }]);
    setCreating(false);
    setNewKeyName("");
    setShowCreate(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-zinc-100 mb-1" style={{ fontFamily:"'Syne',sans-serif" }}>API Keys</h3>
          <p className="text-sm text-zinc-500" style={{ fontFamily:"'DM Sans',sans-serif" }}>
            Keys grant programmatic access to your API. Treat them like passwords.
          </p>
        </div>
        <motion.button onClick={() => setShowCreate(!showCreate)}
          whileHover={{ scale:1.02 }} whileTap={{ scale:0.98 }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
          style={{ background:"linear-gradient(135deg,#7c3aed,#2563eb)", fontFamily:"'DM Sans',sans-serif" }}>
          <Plus size={14}/> New Key
        </motion.button>
      </div>

      {/* Create Key Form */}
      <AnimatePresence>
        {showCreate && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }}
            exit={{ opacity:0, height:0 }} transition={{ duration:0.25 }}
            className="overflow-hidden">
            <div className="p-5 rounded-2xl border" style={{ background:"#18181b", borderColor:"rgba(139,92,246,0.3)" }}>
              <div className="flex items-center gap-3 mb-4">
                <Key size={15} className="text-violet-400"/>
                <h4 className="text-sm font-bold text-zinc-200" style={{ fontFamily:"'Syne',sans-serif" }}>Create New API Key</h4>
              </div>
              <div className="flex items-center gap-3">
                <input value={newKeyName} onChange={e => setNewKeyName(e.target.value)}
                  placeholder="Key name (e.g. Production v2)..."
                  className="flex-1 px-4 py-2.5 rounded-xl outline-none text-sm text-zinc-200"
                  style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.1)", fontFamily:"'DM Sans',sans-serif" }}
                  onKeyDown={e => e.key === "Enter" && createKey()}/>
                <motion.button onClick={createKey} disabled={!newKeyName.trim() || creating}
                  whileHover={{ scale:1.02 }} whileTap={{ scale:0.98 }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
                  style={{ background: newKeyName.trim() ? "linear-gradient(135deg,#7c3aed,#2563eb)" : "rgba(255,255,255,0.05)",
                    color: newKeyName.trim() ? "#fff" : "#3f3f46", fontFamily:"'DM Sans',sans-serif" }}>
                  {creating ? <RefreshCw size={14} style={{ animation:"spin 1s linear infinite" }}/> : <Plus size={14}/>}
                  {creating ? "Creating…" : "Create"}
                </motion.button>
                <button onClick={() => setShowCreate(false)} className="text-zinc-600 hover:text-zinc-300 transition-colors">
                  <X size={16}/>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Keys list */}
      <div className="space-y-3">
        {keys.map((k, i) => (
          <motion.div key={k.id} initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }}
            transition={{ duration:0.35, delay:i*0.08 }}
            className="rounded-2xl border overflow-hidden"
            style={{ background:"#18181b", borderColor: k.active ? "#27272a" : "rgba(239,68,68,0.15)" }}>
            {/* Top row */}
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor:"#27272a" }}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center`}
                  style={{ background: k.active ? "rgba(139,92,246,0.15)" : "rgba(239,68,68,0.1)",
                    border:`1px solid ${k.active ? "rgba(139,92,246,0.25)" : "rgba(239,68,68,0.2)"}` }}>
                  <Key size={14} style={{ color: k.active ? "#a78bfa" : "#ef4444" }}/>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-zinc-100" style={{ fontFamily:"'Syne',sans-serif" }}>{k.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                      style={{
                        background: k.active ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                        color: k.active ? "#10b981" : "#ef4444",
                        border:`1px solid ${k.active ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)"}`,
                        fontFamily:"'JetBrains Mono',monospace",
                      }}>
                      {k.active ? "Active" : "Revoked"}
                    </span>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color:"#3f3f46", fontFamily:"'DM Sans',sans-serif" }}>
                    Created {k.created} · Last used {k.lastUsed}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {k.scopes.map(s => (
                  <span key={s} className="text-xs px-2 py-0.5 rounded"
                    style={{ background:"rgba(255,255,255,0.05)", color:"#71717a", border:"1px solid rgba(255,255,255,0.08)", fontFamily:"'JetBrains Mono',monospace" }}>
                    {s}
                  </span>
                ))}
                {k.active && (
                  <button onClick={() => revokeKey(k.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-red-500/10"
                    style={{ color:"#ef4444", border:"1px solid rgba(239,68,68,0.25)", fontFamily:"'DM Sans',sans-serif" }}>
                    <Trash2 size={11}/> Revoke
                  </button>
                )}
              </div>
            </div>

            {/* Key field */}
            {k.active && (
              <div className="flex items-center gap-3 px-5 py-3.5" style={{ background:"rgba(0,0,0,0.2)" }}>
                <div className="flex-1 px-4 py-2.5 rounded-xl overflow-hidden"
                  style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)" }}>
                  <code className="text-xs select-all break-all"
                    style={{ color: revealed[k.id] ? "#a3e635" : "#52525b", fontFamily:"'JetBrains Mono',monospace",
                      filter: revealed[k.id] ? "none" : "blur(3px)", transition:"filter 0.2s, color 0.2s" }}>
                    {revealed[k.id] ? k.key : masked(k.key)}
                  </code>
                </div>
                <motion.button onClick={() => toggleReveal(k.id)} whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }}
                  className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs transition-all"
                  style={{ background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.08)", color:"#71717a", fontFamily:"'DM Sans',sans-serif" }}>
                  {revealed[k.id] ? <EyeOff size={13}/> : <Eye size={13}/>}
                  {revealed[k.id] ? "Hide" : "Reveal"}
                </motion.button>
                <CopyButton text={k.key}/>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Security notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl"
        style={{ background:"rgba(245,158,11,0.05)", border:"1px solid rgba(245,158,11,0.15)" }}>
        <Shield size={15} className="text-amber-400 mt-0.5 flex-shrink-0"/>
        <p className="text-xs text-zinc-500 leading-relaxed" style={{ fontFamily:"'DM Sans',sans-serif" }}>
          <span className="text-amber-400 font-semibold">Security notice: </span>
          API keys are shown in full only once, immediately after creation. Store them in an environment variable like <code className="text-amber-300" style={{ fontFamily:"'JetBrains Mono',monospace" }}>FORGE_API_KEY</code>. Never commit keys to source control.
        </p>
      </div>
    </div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────────────────────
function SettingsTab() {
  const [name,    setName]    = useState("Commerce API");
  const [desc,    setDesc]    = useState("Full e-commerce backend with cart, orders, and Stripe webhooks.");
  const [framework, setFramework] = useState("express");
  const [saved,   setSaved]   = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteInput,  setDeleteInput]  = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleSave = async () => {
    setSaved(true);
    await new Promise(r => setTimeout(r, 1400));
    setSaved(false);
  };

  const handleDelete = async () => {
    if (deleteInput !== "Commerce API") return;
    setDeleting(true);
    await new Promise(r => setTimeout(r, 2000));
    setDeleteModal(false);
    setDeleting(false);
    setDeleteInput("");
  };

  return (
    <div className="space-y-8 max-w-2xl">
      {/* General */}
      <div className="rounded-2xl border overflow-hidden" style={{ background:"#18181b", borderColor:"#27272a" }}>
        <div className="px-6 py-4 border-b" style={{ borderColor:"#27272a" }}>
          <h3 className="text-sm font-bold text-zinc-100" style={{ fontFamily:"'Syne',sans-serif" }}>General</h3>
          <p className="text-xs mt-0.5 text-zinc-500" style={{ fontFamily:"'DM Sans',sans-serif" }}>Update your project information.</p>
        </div>
        <div className="p-6 space-y-5">
          {/* Name */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>Project Name</label>
            <input value={name} onChange={e => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl outline-none text-sm text-zinc-200 transition-all"
              style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.09)", fontFamily:"'DM Sans',sans-serif" }}
              onFocus={e => (e.target.style.borderColor = "rgba(139,92,246,0.5)")}
              onBlur={e => (e.target.style.borderColor = "rgba(255,255,255,0.09)")}/>
          </div>
          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>Description</label>
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3}
              className="w-full px-4 py-3 rounded-xl outline-none text-sm text-zinc-200 resize-none transition-all"
              style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.09)", fontFamily:"'DM Sans',sans-serif" }}
              onFocus={e => (e.target.style.borderColor = "rgba(139,92,246,0.5)")}
              onBlur={e => (e.target.style.borderColor = "rgba(255,255,255,0.09)")}/>
          </div>
          {/* Framework */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>Export Framework</label>
            <div className="relative">
              <select value={framework} onChange={e => setFramework(e.target.value)}
                className="w-full appearance-none px-4 py-3 rounded-xl outline-none text-sm text-zinc-200 pr-10 transition-all"
                style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.09)", fontFamily:"'DM Sans',sans-serif" }}>
                {["express","fastify","hono","nestjs"].map(f => (
                  <option key={f} value={f} style={{ background:"#18181b" }}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 pointer-events-none"/>
            </div>
          </div>
          <motion.button onClick={handleSave}
            whileHover={{ scale:1.02 }} whileTap={{ scale:0.98 }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
            style={{
              background: saved ? "linear-gradient(135deg,#059669,#065f46)" : "linear-gradient(135deg,#7c3aed,#2563eb)",
              fontFamily:"'DM Sans',sans-serif",
              boxShadow: saved ? "0 0 16px rgba(5,150,105,0.25)" : "0 0 16px rgba(124,58,237,0.25)",
            }}>
            {saved ? <><Check size={14}/> Saved!</> : <><Save size={14}/> Save Changes</>}
          </motion.button>
        </div>
      </div>

      {/* Danger Zone */}
      <motion.div
        initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.4, delay:0.2 }}
        className="rounded-2xl border overflow-hidden"
        style={{ background:"rgba(239,68,68,0.03)", borderColor:"rgba(239,68,68,0.25)" }}>
        <div className="flex items-center gap-3 px-6 py-4 border-b" style={{ borderColor:"rgba(239,68,68,0.15)" }}>
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background:"rgba(239,68,68,0.15)", border:"1px solid rgba(239,68,68,0.25)" }}>
            <AlertTriangle size={14} className="text-red-400"/>
          </div>
          <div>
            <h3 className="text-sm font-bold" style={{ color:"#ef4444", fontFamily:"'Syne',sans-serif" }}>Danger Zone</h3>
            <p className="text-xs" style={{ color:"#71717a", fontFamily:"'DM Sans',sans-serif" }}>Irreversible and destructive actions.</p>
          </div>
        </div>
        <div className="p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-zinc-200 mb-1" style={{ fontFamily:"'DM Sans',sans-serif" }}>Delete this project</p>
            <p className="text-xs text-zinc-500" style={{ fontFamily:"'DM Sans',sans-serif" }}>
              Permanently deletes all endpoints, keys, analytics data, and mock server config.
              <span className="text-red-400 font-semibold"> This cannot be undone.</span>
            </p>
          </div>
          <motion.button onClick={() => setDeleteModal(true)}
            whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold ml-6 flex-shrink-0"
            style={{ background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.35)", color:"#ef4444", fontFamily:"'DM Sans',sans-serif" }}>
            <Trash2 size={14}/> Delete Project
          </motion.button>
        </div>
      </motion.div>

      {/* Delete confirm modal */}
      <AnimatePresence>
        {deleteModal && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            style={{ background:"rgba(0,0,0,0.75)", backdropFilter:"blur(8px)" }}
            onClick={() => setDeleteModal(false)}>
            <motion.div initial={{ opacity:0, scale:0.95, y:16 }} animate={{ opacity:1, scale:1, y:0 }}
              exit={{ opacity:0, scale:0.95 }} transition={{ duration:0.22 }}
              className="w-full max-w-md rounded-2xl border overflow-hidden"
              style={{ background:"#111113", borderColor:"rgba(239,68,68,0.4)", boxShadow:"0 24px 80px rgba(0,0,0,0.7)" }}
              onClick={e => e.stopPropagation()}>
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background:"rgba(239,68,68,0.15)", border:"1px solid rgba(239,68,68,0.3)" }}>
                    <AlertTriangle size={18} className="text-red-400"/>
                  </div>
                  <div>
                    <h3 className="text-base font-black text-zinc-100" style={{ fontFamily:"'Syne',sans-serif" }}>Delete Project</h3>
                    <p className="text-xs text-zinc-500" style={{ fontFamily:"'DM Sans',sans-serif" }}>This action is permanent</p>
                  </div>
                </div>
                <p className="text-sm text-zinc-400 mb-5 leading-relaxed" style={{ fontFamily:"'DM Sans',sans-serif" }}>
                  To confirm, type <span className="text-red-300 font-semibold" style={{ fontFamily:"'JetBrains Mono',monospace" }}>Commerce API</span> below.
                </p>
                <input value={deleteInput} onChange={e => setDeleteInput(e.target.value)}
                  placeholder="Commerce API"
                  className="w-full px-4 py-3 rounded-xl outline-none text-sm text-zinc-200 mb-4"
                  style={{ background:"rgba(255,255,255,0.04)", border:`1px solid ${deleteInput === "Commerce API" ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.09)"}`, fontFamily:"'JetBrains Mono',monospace" }}/>
                <div className="flex items-center gap-3">
                  <button onClick={() => { setDeleteModal(false); setDeleteInput(""); }}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-zinc-400 hover:text-zinc-200 transition-colors border border-white/[0.08]"
                    style={{ fontFamily:"'DM Sans',sans-serif" }}>
                    Cancel
                  </button>
                  <motion.button onClick={handleDelete}
                    disabled={deleteInput !== "Commerce API" || deleting}
                    whileHover={deleteInput === "Commerce API" && !deleting ? { scale:1.02 } : {}}
                    whileTap={deleteInput === "Commerce API" && !deleting ? { scale:0.98 } : {}}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all"
                    style={{
                      background: deleteInput === "Commerce API" && !deleting ? "rgba(239,68,68,0.9)" : "rgba(239,68,68,0.15)",
                      color: deleteInput === "Commerce API" ? "#fff" : "#71717a",
                      fontFamily:"'DM Sans',sans-serif",
                    }}>
                    {deleting ? <><RefreshCw size={14} style={{ animation:"spin 1s linear infinite" }}/> Deleting…</> : <><Trash2 size={14}/> Delete Forever</>}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function ProjectDetailPage() {
  const [tab, setTab] = useState<Tab>("overview");

  const tabs: { id:Tab; label:string; icon:React.ElementType }[] = [
    { id:"overview",  label:"Overview",  icon:Globe  },
    { id:"endpoints", label:"Endpoints", icon:Layers },
    { id:"apikeys",   label:"API Keys",  icon:Key    },
    { id:"settings",  label:"Settings",  icon:Settings },
  ];

  return (
    <>
      <GlobalStyles/>
      <div className="min-h-screen" style={{ background:"#09090b" }}>
        <div className="max-w-6xl mx-auto px-6 py-10">

          {/* Breadcrumb */}
          <div className="flex items-center gap-2 mb-6 text-xs" style={{ color:"#3f3f46", fontFamily:"'DM Sans',sans-serif" }}>
            <span className="hover:text-zinc-300 cursor-pointer transition-colors">API Forge</span>
            <ChevronRight size={12}/>
            <span className="hover:text-zinc-300 cursor-pointer transition-colors">Projects</span>
            <ChevronRight size={12}/>
            <span className="text-zinc-300">Commerce API</span>
          </div>

          {/* Project Header */}
          <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.5 }}
            className="flex items-start justify-between mb-8 flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center relative"
                style={{ background:"linear-gradient(135deg,rgba(124,58,237,0.3),rgba(37,99,235,0.3))", border:"1px solid rgba(139,92,246,0.3)" }}>
                <Zap size={24} className="text-violet-300"/>
                <div className="absolute inset-0 rounded-2xl" style={{ background:"rgba(124,58,237,0.15)", filter:"blur(12px)", transform:"scale(1.2)" }}/>
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-2xl font-black text-white" style={{ fontFamily:"'Syne',sans-serif" }}>Commerce API</h1>
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                    style={{ background:"rgba(16,185,129,0.12)", border:"1px solid rgba(16,185,129,0.25)" }}>
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" style={{ animation:"pulse-ring 2s ease-in-out infinite" }}/>
                    <span className="text-xs font-semibold" style={{ color:"#10b981", fontFamily:"'JetBrains Mono',monospace" }}>Live</span>
                  </div>
                </div>
                <p className="text-sm text-zinc-500" style={{ fontFamily:"'DM Sans',sans-serif" }}>
                  Full e-commerce backend · Express.js · TypeScript
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-300 hover:text-white transition-colors border border-white/[0.08] hover:border-white/[0.15] bg-white/[0.03] hover:bg-white/[0.06]"
                style={{ fontFamily:"'DM Sans',sans-serif" }}>
                <ArrowUpRight size={14}/> Open Docs
              </button>
              <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{ background:"linear-gradient(135deg,#7c3aed,#2563eb)", fontFamily:"'DM Sans',sans-serif", boxShadow:"0 0 16px rgba(124,58,237,0.3)" }}>
                <Code2 size={14}/> Open in Workspace
              </button>
            </div>
          </motion.div>

          {/* Horizontal Tabs */}
          <div className="flex items-center gap-1 mb-8 border-b" style={{ borderColor:"#27272a" }}>
            {tabs.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className="relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors"
                style={{ color: tab===t.id ? "#d4d4d8" : "#52525b", fontFamily:"'DM Sans',sans-serif" }}>
                <t.icon size={14}/>
                {t.label}
                {tab===t.id && (
                  <motion.div layoutId="tabLine" className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full"
                    style={{ background:"linear-gradient(90deg,#7c3aed,#2563eb)" }}
                    transition={{ duration:0.25, ease:[0.16,1,0.3,1] }}/>
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}
              exit={{ opacity:0, y:-6 }} transition={{ duration:0.22 }}>
              {tab === "overview"  && <OverviewTab/>}
              {tab === "endpoints" && <EndpointsTab/>}
              {tab === "apikeys"   && <ApiKeysTab/>}
              {tab === "settings"  && <SettingsTab/>}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}