import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { apiClient } from "../api/axios";
import {
  Zap, Plus, Search, ChevronRight, ChevronDown,
  Sparkles, Loader2, Copy, Check, Send, Trash2,
  Code2, FileJson, ScrollText, Play, Lock,
  Globe, CheckCircle2, Braces, Maximize2,
  Settings2, Download, Share2, Folder,
  FolderOpen, Wifi
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type RightTab = "response" | "schema" | "logs";
type CenterTab = "params" | "headers" | "body" | "auth";

interface Endpoint {
  id: string;
  method: HttpMethod;
  path: string;
  description: string;
  group: string;
  protected?: boolean;
  latency?: number;
  status?: number;
}

interface LogEntry {
  time: string;
  level: "info" | "warn" | "error" | "success";
  message: string;
}

interface KVRow { key: string; value: string; enabled: boolean; }

// ─── Constants ────────────────────────────────────────────────────────────────
const METHOD_CONFIG: Record<HttpMethod, { bg: string; text: string; border: string }> = {
  GET:    { bg: "rgba(16,185,129,0.12)",  text: "#10b981", border: "rgba(16,185,129,0.3)"  },
  POST:   { bg: "rgba(245,158,11,0.12)",  text: "#f59e0b", border: "rgba(245,158,11,0.3)"  },
  PUT:    { bg: "rgba(96,165,250,0.12)",  text: "#60a5fa", border: "rgba(96,165,250,0.3)"  },
  PATCH:  { bg: "rgba(167,139,250,0.12)", text: "#a78bfa", border: "rgba(167,139,250,0.3)" },
  DELETE: { bg: "rgba(239,68,68,0.12)",   text: "#ef4444", border: "rgba(239,68,68,0.3)"   },
};

const ENDPOINTS: Endpoint[] = [
  { id:"e1",  method:"GET",    path:"/users",             description:"List all users",          group:"Users",    latency:42,  status:200 },
  { id:"e2",  method:"GET",    path:"/users/:id",         description:"Get user by ID",           group:"Users",    latency:28,  status:200, protected:true },
  { id:"e3",  method:"POST",   path:"/users",             description:"Create new user",          group:"Users",    latency:89,  status:201 },
  { id:"e4",  method:"PUT",    path:"/users/:id",         description:"Update user",              group:"Users",    latency:71,  status:200, protected:true },
  { id:"e5",  method:"DELETE", path:"/users/:id",         description:"Delete user",              group:"Users",    latency:55,  status:204, protected:true },
  { id:"e6",  method:"GET",    path:"/posts",             description:"List all posts",           group:"Posts",    latency:38,  status:200 },
  { id:"e7",  method:"GET",    path:"/posts/:id",         description:"Get post by ID",           group:"Posts",    latency:22,  status:200 },
  { id:"e8",  method:"POST",   path:"/posts",             description:"Create post",              group:"Posts",    latency:110, status:201, protected:true },
  { id:"e9",  method:"PATCH",  path:"/posts/:id",         description:"Patch post fields",        group:"Posts",    latency:65,  status:200, protected:true },
  { id:"e10", method:"DELETE", path:"/posts/:id",         description:"Delete post",              group:"Posts",    latency:48,  status:204, protected:true },
  { id:"e11", method:"POST",   path:"/auth/login",        description:"User login (JWT)",         group:"Auth",     latency:120, status:200 },
  { id:"e12", method:"POST",   path:"/auth/register",     description:"Register new user",        group:"Auth",     latency:95,  status:201 },
  { id:"e13", method:"POST",   path:"/auth/refresh",      description:"Refresh access token",    group:"Auth",     latency:30,  status:200, protected:true },
  { id:"e14", method:"GET",    path:"/analytics/events",  description:"Stream analytics events", group:"Analytics",latency:200, status:200, protected:true },
];

const RESPONSE_SAMPLES: Record<string, object> = {
  "GET /users": {
    success: true,
    data: [
      { id: "usr_01HZXK", name: "Jamie Chen",  email: "jamie@example.com", role: "admin",  createdAt: "2025-04-01T09:22:00Z" },
      { id: "usr_02ABCD", name: "Alex Rivera", email: "alex@example.com",  role: "member", createdAt: "2025-04-15T14:30:00Z" },
      { id: "usr_03EFGH", name: "Sam Patel",   email: "sam@example.com",   role: "member", createdAt: "2025-05-02T11:05:00Z" },
    ],
    meta: { total: 3, page: 1, limit: 20 },
  },
  "POST /users": {
    success: true,
    data: { id: "usr_04IJKL", name: "New User", email: "new@example.com", role: "member", createdAt: "2025-05-08T10:00:00Z" },
    message: "User created successfully",
  },
  "POST /auth/login": {
    success: true,
    data: {
      accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfMDFIWlhLIn0.sig",
      refreshToken: "rt_8fKjL2mN9pQr",
      expiresIn: 3600,
      tokenType: "Bearer",
    },
  },
  "GET /posts": {
    success: true,
    data: [
      { id: "pst_001", title: "Getting Started with API Forge", slug: "getting-started", authorId: "usr_01HZXK", tags: ["api","tutorial"], views: 1420 },
      { id: "pst_002", title: "Advanced Schema Generation", slug: "advanced-schemas",    authorId: "usr_01HZXK", tags: ["schema","advanced"],  views: 892  },
    ],
    meta: { total: 2, page: 1, limit: 20 },
  },
};

const SCHEMA_SAMPLES: Record<string, object> = {
  "GET /users": {
    type: "object",
    properties: {
      success: { type: "boolean" },
      data: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id:        { type: "string",  pattern: "^usr_[A-Z0-9]{6}$" },
            name:      { type: "string",  minLength: 2 },
            email:     { type: "string",  format: "email" },
            role:      { type: "string",  enum: ["admin","member","viewer"] },
            createdAt: { type: "string",  format: "date-time" },
          },
          required: ["id","name","email","role"],
        },
      },
      meta: {
        type: "object",
        properties: { total: { type: "integer" }, page: { type: "integer" }, limit: { type: "integer" } },
      },
    },
  },
  "POST /auth/login": {
    type: "object",
    properties: {
      success: { type: "boolean" },
      data: {
        type: "object",
        properties: {
          accessToken:  { type: "string",  description: "JWT access token" },
          refreshToken: { type: "string" },
          expiresIn:    { type: "integer", description: "Seconds until expiry" },
          tokenType:    { type: "string",  enum: ["Bearer"] },
        },
        required: ["accessToken","refreshToken","expiresIn"],
      },
    },
  },
};

// ─── Syntax Highlighter ───────────────────────────────────────────────────────
function highlight(json: string): React.ReactNode[] {
  return json.split("\n").map((line, li) => {
    const parts: React.ReactNode[] = [];
    let i = 0, key = 0;
    while (i < line.length) {
      if (line[i] === " ") {
        let j = i;
        while (j < line.length && line[j] === " ") j++;
        parts.push(<span key={key++} style={{ opacity: 0 }}>{line.slice(i, j)}</span>);
        i = j; continue;
      }
      if (line[i] === '"') {
        const end = line.indexOf('"', i + 1);
        if (end !== -1) {
          const after = line.slice(end + 1).trimStart();
          const isKey = after.startsWith(":");
          parts.push(<span key={key++} style={{ color: isKey ? "#60a5fa" : "#a3e635" }}>{line.slice(i, end + 1)}</span>);
          i = end + 1; continue;
        }
      }
      const nm = line.slice(i).match(/^-?\d+(\.\d+)?/);
      if (nm) { parts.push(<span key={key++} style={{ color: "#fb923c" }}>{nm[0]}</span>); i += nm[0].length; continue; }
      const kw = ["true","false","null"].find(k => line.startsWith(k, i));
      if (kw) { parts.push(<span key={key++} style={{ color: "#c084fc" }}>{kw}</span>); i += kw.length; continue; }
      if ("{}[],:".includes(line[i])) { parts.push(<span key={key++} style={{ color: "#3f3f46" }}>{line[i]}</span>); i++; continue; }
      parts.push(<span key={key++} style={{ color: "#a1a1aa" }}>{line[i]}</span>);
      i++;
    }
    return (
      <div key={li} className="flex hover:bg-white/[0.015] transition-colors">
        <span className="select-none text-right pr-5 flex-shrink-0 text-right"
          style={{ color: "#27272a", width: 46, fontFamily:"'JetBrains Mono',monospace", fontSize:12, lineHeight:"1.75" }}>
          {li + 1}
        </span>
        <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12, lineHeight:"1.75" }}>{parts}</span>
      </div>
    );
  });
}

// ─── Method Badge ─────────────────────────────────────────────────────────────
function MethodBadge({ method, size="sm" }: { method: HttpMethod; size?: "xs"|"sm" }) {
  const c = METHOD_CONFIG[method];
  return (
    <span className="font-bold rounded tracking-wider flex-shrink-0 text-center inline-block"
      style={{
        background: c.bg, color: c.text, border: `1px solid ${c.border}`,
        fontFamily: "'JetBrains Mono',monospace",
        fontSize: size === "xs" ? 9 : 10,
        padding: size === "xs" ? "1px 5px" : "2px 7px",
        minWidth: size === "xs" ? 36 : 42,
      }}>
      {method}
    </span>
  );
}

// ─── KV Table ─────────────────────────────────────────────────────────────────
function KVTable({ rows, setRows }: { rows: KVRow[]; setRows: (r: KVRow[]) => void }) {
  const update = (i: number, field: keyof KVRow, val: string | boolean) =>
    setRows(rows.map((r, idx) => idx === i ? { ...r, [field]: val } : r));
  const remove = (i: number) => setRows(rows.filter((_, idx) => idx !== i));

  return (
    <div style={{ fontFamily:"'JetBrains Mono',monospace" }}>
      <div className="grid grid-cols-[18px_1fr_1fr_22px] px-3 py-1.5 border-b"
        style={{ borderColor:"rgba(255,255,255,0.05)", color:"#27272a", fontSize:10 }}>
        <span/><span className="uppercase tracking-widest">Key</span><span className="uppercase tracking-widest">Value</span><span/>
      </div>
      {rows.map((row, i) => (
        <div key={i} className="grid grid-cols-[18px_1fr_1fr_22px] border-b group"
          style={{ borderColor:"rgba(255,255,255,0.04)" }}>
          <div className="flex items-center pl-2.5">
            <input type="checkbox" checked={row.enabled} onChange={e => update(i,"enabled",e.target.checked)}
              className="w-3 h-3 accent-violet-500 cursor-pointer" />
          </div>
          {(["key","value"] as const).map(field => (
            <input key={field} value={row[field]} placeholder={field}
              onChange={e => update(i, field, e.target.value)}
              className="bg-transparent px-3 py-2 outline-none border-r transition-colors"
              style={{
                fontSize: 12, color: row.enabled ? (field === "key" ? "#60a5fa" : "#a3e635") : "#3f3f46",
                borderColor:"rgba(255,255,255,0.04)", fontFamily:"'JetBrains Mono',monospace",
              }}
            />
          ))}
          <button onClick={() => remove(i)}
            className="opacity-0 group-hover:opacity-100 flex items-center justify-center text-zinc-700 hover:text-red-400 transition-all">
            <Trash2 size={11}/>
          </button>
        </div>
      ))}
      <button onClick={() => setRows([...rows, {key:"",value:"",enabled:true}])}
        className="flex items-center gap-2 px-3 py-2 text-zinc-700 hover:text-zinc-400 transition-colors"
        style={{ fontSize:12, fontFamily:"'JetBrains Mono',monospace" }}>
        <Plus size={11}/> Add row
      </button>
    </div>
  );
}

// ─── Log Line ─────────────────────────────────────────────────────────────────
function LogLine({ entry }: { entry: LogEntry }) {
  const colors = { info:"#52525b", warn:"#f59e0b", error:"#ef4444", success:"#10b981" };
  const labels = { info:"INFO", warn:"WARN", error:"ERR ", success:" OK " };
  return (
    <div className="flex items-start gap-3 py-0.5 hover:bg-white/[0.02] px-3 transition-colors">
      <span style={{ color:"#27272a", fontFamily:"'JetBrains Mono',monospace", fontSize:11, flexShrink:0 }}>{entry.time}</span>
      <span className="px-1.5 rounded flex-shrink-0"
        style={{ background:`${colors[entry.level]}15`, color:colors[entry.level], fontFamily:"'JetBrains Mono',monospace", fontSize:10, fontWeight:700 }}>
        {labels[entry.level]}
      </span>
      <span style={{ color:"#71717a", fontFamily:"'JetBrains Mono',monospace", fontSize:11, wordBreak:"break-all" }}>{entry.message}</span>
    </div>
  );
}

// ─── Resize Divider ───────────────────────────────────────────────────────────
function ResizeDivider({ onDrag }: { onDrag: (dx: number) => void }) {
  const dragging = useRef(false);
  const lastX    = useRef(0);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (!dragging.current) return;
      onDrag(e.clientX - lastX.current);
      lastX.current = e.clientX;
    };
    const up = () => {
      if (!dragging.current) return;
      dragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
  }, [onDrag]);

  return (
    <div
      onMouseDown={e => {
        dragging.current = true;
        lastX.current = e.clientX;
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
      }}
      className="group relative flex-shrink-0 cursor-col-resize select-none z-10 flex items-center justify-center"
      style={{ width: 5 }}
    >
      <div className="w-px h-full transition-colors duration-150 group-hover:bg-violet-500/70"
        style={{ background:"rgba(255,255,255,0.06)" }}/>
      <div className="absolute inset-y-0 -left-1.5 -right-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ background:"rgba(139,92,246,0.04)" }}/>
    </div>
  );
}

// ─── Global Styles ─────────────────────────────────────────────────────────────
function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800;900&family=DM+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      html, body { height: 100%; overflow: hidden; background: #09090b; }
      ::-webkit-scrollbar { width: 4px; height: 4px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #27272a; border-radius: 2px; }
      ::-webkit-scrollbar-thumb:hover { background: #3f3f46; }
      textarea::placeholder { color: #3f3f46; font-family: 'JetBrains Mono', monospace; }
      textarea { outline: none; }
      @keyframes spinA { to { transform: rotate(360deg); } }
      @keyframes blinkA { 0%,100%{opacity:1} 50%{opacity:0.3} }
      @keyframes scanA { 0%{top:0%} 100%{top:100%} }
    `}</style>
  );
}

// ─── Title Bar ────────────────────────────────────────────────────────────────
function TitleBar() {
  return (
    <div className="flex items-center h-10 flex-shrink-0 border-b select-none"
      style={{ background:"#0a0a0d", borderColor:"rgba(255,255,255,0.06)" }}>
      <div className="flex items-center gap-1.5 px-4">
        {["#ef4444","#f59e0b","#10b981"].map((c,i) => (
          <div key={i} className="w-3 h-3 rounded-full" style={{ background:c, opacity:0.75 }}/>
        ))}
      </div>
      <div className="flex items-center h-full ml-1">
        {["Commerce API","Auth Service"].map((t,i) => (
          <div key={i} className="flex items-center gap-2 px-5 h-full text-xs border-r cursor-pointer"
            style={{
              borderColor:"rgba(255,255,255,0.06)",
              background: i===0 ? "rgba(255,255,255,0.03)" : "transparent",
              color: i===0 ? "#d4d4d8" : "#3f3f46",
              fontFamily:"'JetBrains Mono',monospace",
            }}>
            <Braces size={11} style={{ color: i===0 ? "#7c3aed" : "#3f3f46" }}/>
            {t}
            {i===0 && <div className="w-1.5 h-1.5 rounded-full bg-violet-500 ml-1"/>}
          </div>
        ))}
        <button className="flex items-center px-3 h-full text-zinc-700 hover:text-zinc-400 transition-colors">
          <Plus size={14}/>
        </button>
      </div>
      <div className="ml-auto flex items-center gap-1 px-3">
        {[Share2, Settings2, Maximize2].map((Icon,i) => (
          <button key={i} className="w-7 h-7 flex items-center justify-center rounded text-zinc-700 hover:text-zinc-400 hover:bg-white/[0.04] transition-colors">
            <Icon size={13}/>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Left Panel ───────────────────────────────────────────────────────────────
function LeftPanel({ selected, setSelected, width }: { selected:string; setSelected:(id:string)=>void; width:number }) {
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string,boolean>>({});
  const groups = [...new Set(ENDPOINTS.map(e => e.group))];
  const toggle = (g: string) => setCollapsed(c => ({ ...c, [g]: !c[g] }));
  const filtered = ENDPOINTS.filter(e =>
    e.path.toLowerCase().includes(search.toLowerCase()) ||
    e.method.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ width, minWidth:170 }}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b flex-shrink-0"
        style={{ borderColor:"rgba(255,255,255,0.06)" }}>
        <span className="text-xs font-semibold uppercase tracking-widest"
          style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>Endpoints</span>
        <div className="flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded text-xs"
            style={{ background:"rgba(124,58,237,0.2)", color:"#a78bfa", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>
            {ENDPOINTS.length}
          </span>
          <button className="w-5 h-5 flex items-center justify-center text-zinc-700 hover:text-violet-400 transition-colors">
            <Plus size={12}/>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-2.5 py-2 flex-shrink-0 border-b" style={{ borderColor:"rgba(255,255,255,0.04)" }}>
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg"
          style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)" }}>
          <Search size={11} className="text-zinc-700 flex-shrink-0"/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Filter routes..."
            className="bg-transparent flex-1 outline-none text-zinc-300 placeholder-zinc-700 min-w-0"
            style={{ fontSize:12, fontFamily:"'JetBrains Mono',monospace" }}/>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto py-1">
        {groups.map(group => {
          const eps = filtered.filter(e => e.group === group);
          if (!eps.length) return null;
          const isCol = collapsed[group];
          return (
            <div key={group}>
              <button onClick={() => toggle(group)}
                className="flex items-center gap-1.5 w-full px-3 py-1.5 hover:bg-white/[0.02] transition-colors">
                {isCol ? <ChevronRight size={11} className="text-zinc-700"/> : <ChevronDown size={11} className="text-zinc-700"/>}
                {isCol ? <Folder size={11} className="text-zinc-600"/> : <FolderOpen size={11} className="text-violet-500"/>}
                <span className="text-xs font-semibold" style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>{group}</span>
                <span className="ml-auto" style={{ color:"#27272a", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>{eps.length}</span>
              </button>
              <AnimatePresence>
                {!isCol && (
                  <motion.div initial={{ height:0, opacity:0 }} animate={{ height:"auto", opacity:1 }}
                    exit={{ height:0, opacity:0 }} transition={{ duration:0.18 }} className="overflow-hidden">
                    {eps.map(ep => {
                      const isSel = selected === ep.id;
                      return (
                        <button key={ep.id} onClick={() => setSelected(ep.id)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-left group relative"
                          style={{
                            background: isSel ? "rgba(124,58,237,0.1)" : "transparent",
                            borderLeft: `2px solid ${isSel ? "rgba(139,92,246,0.7)" : "transparent"}`,
                          }}
                          onMouseEnter={e => { if (!isSel) (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.025)"; }}
                          onMouseLeave={e => { if (!isSel) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                        >
                          <MethodBadge method={ep.method} size="xs"/>
                          <span className="truncate text-xs flex-1 min-w-0"
                            style={{ color: isSel ? "#d4d4d8" : "#71717a", fontFamily:"'JetBrains Mono',monospace" }}>
                            {ep.path}
                          </span>
                          {ep.protected && <Lock size={9} style={{ color:"#3f3f46", flexShrink:0 }}/>}
                          {ep.status && (
                            <span className="hidden group-hover:inline"
                              style={{ color: ep.status<300?"#10b981":"#ef4444", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>
                              {ep.status}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-2 px-3 py-2 border-t flex-shrink-0"
        style={{ borderColor:"rgba(255,255,255,0.05)", background:"rgba(0,0,0,0.25)" }}>
        <Wifi size={10} className="text-emerald-500"/>
        <span style={{ color:"#27272a", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>mock://localhost:4000</span>
      </div>
    </div>
  );
}

// ─── Center Panel ─────────────────────────────────────────────────────────────
function CenterPanel({ endpoint, onGenerate, generating }: {
  endpoint: Endpoint|undefined; onGenerate: (p:string)=>void; generating: boolean;
}) {
  const [prompt, setPrompt]       = useState("");
  const [tab, setTab]             = useState<CenterTab>("params");
  const [method, setMethod]       = useState<HttpMethod>(endpoint?.method ?? "GET");
  const [urlVal, setUrlVal]       = useState("");
  const [focused, setFocused]     = useState(false);
  const [methodOpen, setMethodOpen] = useState(false);
  const [params, setParams]       = useState<KVRow[]>([
    { key:"limit", value:"20", enabled:true }, { key:"page", value:"1", enabled:true }
  ]);
  const [headers, setHeaders]     = useState<KVRow[]>([
    { key:"Content-Type", value:"application/json", enabled:true },
    { key:"Authorization", value:"Bearer <token>", enabled:false },
  ]);
  const [body, setBody]           = useState(`{\n  "name": "New User",\n  "email": "user@example.com",\n  "role": "member"\n}`);

  useEffect(() => {
    if (endpoint) { setMethod(endpoint.method); setUrlVal(`https://api.example.com${endpoint.path}`); }
  }, [endpoint?.id]);

  const tabs: { id: CenterTab; label: string }[] = [
    { id:"params", label:"Params" }, { id:"headers", label:"Headers" },
    { id:"body",   label:"Body"   }, { id:"auth",    label:"Auth"    },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* AI Forge section */}
      <div className="flex-shrink-0 border-b" style={{ borderColor:"rgba(255,255,255,0.06)" }}>
        <div className="flex items-center gap-2 px-4 py-2 border-b" style={{ borderColor:"rgba(255,255,255,0.05)" }}>
          <Sparkles size={12} className="text-violet-400"/>
          <span className="text-xs font-semibold tracking-widest uppercase"
            style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>AI Forge</span>
        </div>
        <div className="p-3 space-y-2.5">
          {/* Textarea */}
          <div className="relative rounded-xl overflow-hidden">
            <motion.div className="absolute inset-0 rounded-xl pointer-events-none" style={{ borderRadius:10 }}
              animate={{ boxShadow: focused
                ? "0 0 0 1px rgba(139,92,246,0.55), 0 0 24px rgba(139,92,246,0.1)"
                : "0 0 0 1px rgba(255,255,255,0.07)" }}
              transition={{ duration:0.2 }}/>
            <textarea value={prompt} onChange={e => setPrompt(e.target.value)}
              onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
              placeholder={`Describe your API...\n\ne.g. "Add cursor-based pagination to GET /users, return total in X-Total-Count header"`}
              rows={5}
              className="w-full resize-none text-xs p-3 leading-relaxed"
              style={{
                background:"rgba(255,255,255,0.025)", color:"#d4d4d8",
                fontFamily:"'JetBrains Mono',monospace", border:"none", borderRadius:10,
              }}
            />
          </div>

          {/* Generate button */}
          <motion.button onClick={() => prompt.trim() && onGenerate(prompt)}
            disabled={generating || !prompt.trim()}
            whileHover={!generating && prompt.trim() ? { scale:1.01 } : {}}
            whileTap={!generating && prompt.trim() ? { scale:0.99 } : {}}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 rounded-xl text-sm font-bold relative overflow-hidden transition-all duration-300"
            style={{
              fontFamily:"'DM Sans',sans-serif",
              background: generating||!prompt.trim() ? "rgba(255,255,255,0.05)" : "linear-gradient(135deg,#7c3aed,#2563eb)",
              color: generating||!prompt.trim() ? "#3f3f46" : "#fff",
              boxShadow: !generating&&prompt.trim() ? "0 0 16px rgba(124,58,237,0.3)" : "none",
            }}>
            <AnimatePresence mode="wait">
              {generating ? (
                <motion.span key="gen" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
                  className="flex items-center gap-2">
                  <Loader2 size={14} style={{ animation:"spinA 1s linear infinite" }}/> Generating…
                </motion.span>
              ) : (
                <motion.span key="idle" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
                  className="flex items-center gap-2">
                  <Sparkles size={14}/> Generate API
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Request Builder */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2 border-b flex-shrink-0" style={{ borderColor:"rgba(255,255,255,0.05)" }}>
          <Send size={11} className="text-zinc-600"/>
          <span className="text-xs font-semibold tracking-widest uppercase"
            style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>Request</span>
        </div>

        {/* URL bar */}
        <div className="flex items-center mx-3 mt-3 mb-3 rounded-xl overflow-visible flex-shrink-0 relative"
          style={{ border:"1px solid rgba(255,255,255,0.08)", background:"rgba(255,255,255,0.025)" }}>
          {/* Method dropdown */}
          <div className="relative flex-shrink-0">
            <button onClick={() => setMethodOpen(!methodOpen)}
              className="flex items-center gap-1.5 px-3 h-9 border-r text-xs font-bold hover:bg-white/[0.05] transition-colors"
              style={{ borderColor:"rgba(255,255,255,0.07)", color:METHOD_CONFIG[method].text, fontFamily:"'JetBrains Mono',monospace" }}>
              {method}<ChevronDown size={11}/>
            </button>
            <AnimatePresence>
              {methodOpen && (
                <motion.div initial={{opacity:0,y:4,scale:0.96}} animate={{opacity:1,y:0,scale:1}}
                  exit={{opacity:0,y:4,scale:0.96}} transition={{duration:0.14}}
                  className="absolute left-0 top-full mt-1 rounded-xl overflow-hidden z-50 w-28"
                  style={{ background:"#111113", border:"1px solid rgba(255,255,255,0.1)", boxShadow:"0 16px 40px rgba(0,0,0,0.8)" }}>
                  {(["GET","POST","PUT","PATCH","DELETE"] as HttpMethod[]).map(m => (
                    <button key={m} onClick={() => { setMethod(m); setMethodOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold hover:bg-white/[0.05] transition-colors"
                      style={{ color:METHOD_CONFIG[m].text, fontFamily:"'JetBrains Mono',monospace" }}>
                      <div className="w-1.5 h-1.5 rounded-full" style={{ background:METHOD_CONFIG[m].text }}/>{m}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <input value={urlVal} onChange={e => setUrlVal(e.target.value)}
            className="flex-1 h-9 px-3 bg-transparent outline-none min-w-0"
            style={{ color:"#a1a1aa", fontFamily:"'JetBrains Mono',monospace", fontSize:12 }}/>
          <motion.button whileHover={{scale:1.05}} whileTap={{scale:0.95}}
            className="flex items-center gap-1.5 px-3 h-9 border-l text-xs font-semibold"
            style={{ borderColor:"rgba(255,255,255,0.07)", color:"#10b981", fontFamily:"'DM Sans',sans-serif" }}>
            <Play size={11} className="fill-emerald-500"/> Send
          </motion.button>
        </div>

        {/* Tabs */}
        <div className="flex items-center border-b flex-shrink-0" style={{ borderColor:"rgba(255,255,255,0.06)" }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className="relative px-4 py-2 text-xs font-medium transition-colors"
              style={{ color: tab===t.id ? "#d4d4d8" : "#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>
              {t.label}
              {tab===t.id && (
                <motion.div layoutId="cTab" className="absolute bottom-0 left-0 right-0 h-px"
                  style={{ background:"linear-gradient(90deg,transparent,#7c3aed,transparent)" }}
                  transition={{ duration:0.25 }}/>
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:0.15}}>
              {tab==="params"  && <KVTable rows={params}  setRows={setParams}/>}
              {tab==="headers" && <KVTable rows={headers} setRows={setHeaders}/>}
              {tab==="body"    && (
                <textarea value={body} onChange={e => setBody(e.target.value)}
                  className="w-full resize-none p-3 leading-relaxed outline-none"
                  style={{ background:"transparent", color:"#a3e635", fontFamily:"'JetBrains Mono',monospace", fontSize:12, minHeight:140 }}/>
              )}
              {tab==="auth"    && (
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-2.5 p-3 rounded-xl"
                    style={{ background:"rgba(245,158,11,0.05)", border:"1px solid rgba(245,158,11,0.15)" }}>
                    <Lock size={13} className="text-amber-400 flex-shrink-0"/>
                    <p className="text-xs" style={{ color:"#71717a", fontFamily:"'JetBrains Mono',monospace" }}>
                      Bearer token inherited from env
                    </p>
                  </div>
                  <input placeholder="Override token..."
                    className="w-full px-3 py-2 rounded-lg outline-none"
                    style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)", color:"#a1a1aa", fontFamily:"'JetBrains Mono',monospace", fontSize:12 }}/>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ─── Right Panel ──────────────────────────────────────────────────────────────
function RightPanel({ endpoint, generating, hasResult, apiResult, error }: { endpoint:Endpoint|undefined; generating:boolean; hasResult:boolean; apiResult?: any; error?: string }) {
  const [tab, setTab]       = useState<RightTab>("response");
  const [copied, setCopied] = useState(false);

  const logs: LogEntry[] = [
    { time:"10:42:01.221", level:"info",    message:"Mock server started on port 4000" },
    { time:"10:42:03.881", level:"success", message:"GET /users → 200 OK (42ms)" },
    { time:"10:42:09.103", level:"success", message:"POST /auth/login → 200 OK (120ms)" },
    { time:"10:42:15.554", level:"warn",    message:"POST /users missing 'role', defaulted to 'member'" },
    { time:"10:42:22.991", level:"error",   message:"DELETE /users/unknown_id → 404 Not Found" },
    { time:"10:42:31.007", level:"success", message:"GET /posts → 200 OK (38ms)" },
    { time:"10:42:44.330", level:"info",    message:"Schema validation passed for PATCH /posts/pst_001" },
  ];

  const key = endpoint ? `${endpoint.method} ${endpoint.path.replace("/:id","")}` : "";
  const responseData = (hasResult && RESPONSE_SAMPLES[key]) ?? RESPONSE_SAMPLES["GET /users"];
  const schemaData   = SCHEMA_SAMPLES[key] ?? SCHEMA_SAMPLES["GET /users"];
  const jsonStr = apiResult 
    ? JSON.stringify(apiResult.previewData, null, 2) 
    : JSON.stringify(tab === "schema" ? schemaData : responseData, null, 2);

  const copy = () => {
    navigator.clipboard.writeText(jsonStr);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const rtabs: { id:RightTab; icon:React.ElementType; label:string }[] = [
    { id:"response", icon:FileJson,   label:"Response" },
    { id:"schema",   icon:Braces,     label:"Schema"   },
    { id:"logs",     icon:ScrollText, label:"Logs"     },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b flex-shrink-0"
        style={{ borderColor:"rgba(255,255,255,0.06)" }}>
        <div className="flex items-center gap-1">
          {rtabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: tab===t.id ? "rgba(124,58,237,0.15)" : "transparent",
                color:      tab===t.id ? "#a78bfa" : "#3f3f46",
                border:     `1px solid ${tab===t.id ? "rgba(139,92,246,0.25)" : "transparent"}`,
                fontFamily: "'JetBrains Mono',monospace",
              }}>
              <t.icon size={11}/>{t.label}
              {t.id==="logs" && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 ml-0.5"
                  style={{ animation:"blinkA 2s ease-in-out infinite" }}/>
              )}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {endpoint?.status && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg mr-1"
              style={{ background:"rgba(16,185,129,0.08)", border:"1px solid rgba(16,185,129,0.2)" }}>
              <CheckCircle2 size={10} className="text-emerald-400"/>
              <span style={{ color:"#10b981", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>{endpoint.status}</span>
              {endpoint.latency && (
                <span style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>· {endpoint.latency}ms</span>
              )}
            </div>
          )}
          <button onClick={copy}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all"
            style={{
              background: copied ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${copied ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.08)"}`,
              color: copied ? "#10b981" : "#52525b",
              fontFamily:"'JetBrains Mono',monospace",
            }}>
            {copied ? <Check size={11}/> : <Copy size={11}/>}
            <span>{copied ? "Copied!" : "Copy"}</span>
          </button>
          <button className="w-7 h-7 flex items-center justify-center rounded-lg text-zinc-700 hover:text-zinc-400 hover:bg-white/[0.04] transition-colors">
            <Download size={12}/>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden relative" style={{ background:"rgba(0,0,0,0.25)" }}>
        {/* Generating overlay */}
        <AnimatePresence>
          {generating && (
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 overflow-hidden"
              style={{ background:"rgba(9,9,11,0.88)", backdropFilter:"blur(4px)" }}>
              <div className="relative">
                <motion.div animate={{rotate:360}} transition={{duration:1.4,repeat:Infinity,ease:"linear"}}
                  className="w-12 h-12 rounded-full"
                  style={{ border:"2px solid transparent", borderTopColor:"#7c3aed", borderRightColor:"#2563eb" }}/>
                <Sparkles size={18} className="absolute inset-0 m-auto text-violet-400"/>
              </div>
              <div className="text-center">
                <p className="text-white text-sm font-semibold mb-1" style={{ fontFamily:"'DM Sans',sans-serif" }}>
                  Generating schema…
                </p>
                <p className="text-zinc-600 text-xs" style={{ fontFamily:"'JetBrains Mono',monospace" }}>
                  Analyzing · Building routes · Validating types
                </p>
              </div>
              <motion.div className="absolute left-0 right-0 h-px pointer-events-none"
                animate={{ top:["0%","100%"] }} transition={{ duration:1.8,repeat:Infinity,ease:"linear" }}
                style={{ background:"linear-gradient(90deg,transparent,rgba(124,58,237,0.5),transparent)" }}/>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {tab !== "logs" ? (
            <motion.div key={tab+String(hasResult)} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
              transition={{duration:0.2}} className="h-full overflow-y-auto py-3">
              
              {/* REAL DATA ADDITIONS: Error and Live URL */}
              {error && (
                <div className="mx-4 mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs font-mono">
                  {error}
                </div>
              )}
              {apiResult && (
                <div className="mx-4 mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                  <p className="text-emerald-400 text-xs font-bold mb-1">✅ API Successfully Forged!</p>
                  <p className="text-zinc-300 font-mono text-xs break-all">
                    LIVE URL:{' '}
                    <a href={`http://localhost:8000${apiResult.projectDetails.liveUrl}`} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">
                      http://localhost:8000{apiResult.projectDetails.liveUrl}
                    </a>
                  </p>
                </div>
              )}

              {/* The existing beautiful JSON syntax highlighter */}
              {highlight(jsonStr)}
            </motion.div>
          ) : (
            <motion.div key="logs" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
              className="h-full overflow-y-auto py-2">
              {logs.map((l,i) => <LogLine key={i} entry={l}/>)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-3 py-1.5 border-t flex-shrink-0"
        style={{ borderColor:"rgba(255,255,255,0.05)", background:"rgba(0,0,0,0.35)" }}>
        <div className="flex items-center gap-3">
          <span style={{ color:"#27272a", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>{jsonStr.split("\n").length} lines</span>
          <span style={{ color:"#27272a", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>
            {(new TextEncoder().encode(jsonStr).length / 1024).toFixed(1)} KB
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" style={{ animation:"blinkA 3s ease-in-out infinite" }}/>
          <span style={{ color:"#27272a", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>JSON · UTF-8</span>
        </div>
      </div>
    </div>
  );
}

// ─── GitBranch icon shim ──────────────────────────────────────────────────────
function GitBranchIcon({ size, style }: { size:number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/>
      <circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>
    </svg>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function WorkspacePage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftW,   setLeftW]   = useState(220);
  const [centerW, setCenterW] = useState(440);
  const [selectedId, setSelectedId] = useState("e1");
  const [generating, setGenerating] = useState(false);
  const [hasResult,  setHasResult]  = useState(true);
  
  // NEW STATE FOR REAL DATA
  const [apiResult, setApiResult] = useState<any>(null);
  const [error, setError] = useState("");

  const onDrag1 = useCallback((dx: number) => setLeftW(w => Math.max(160, Math.min(320, w + dx))), []);
  const onDrag2 = useCallback((dx: number) => setCenterW(w => Math.max(280, Math.min(680, w + dx))), []);

  const endpoint = ENDPOINTS.find(e => e.id === selectedId);

  // REAL API CALL TO YOUR NODE.JS BACKEND
  const handleGenerate = async (prompt: string) => {
    setGenerating(true); 
    setHasResult(false);
    setError("");
    setApiResult(null);

    try {
      const response = await apiClient.post('/ai/generate', { prompt });
      setApiResult(response.data);
      setHasResult(true);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to forge API");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      <GlobalStyles/>
      <div ref={containerRef} className="flex flex-col" style={{ height:"100vh", background:"#09090b", overflow:"hidden" }}>
        <TitleBar/>

        {/* 3-panel */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left */}
          <div className="flex-shrink-0 overflow-hidden" style={{ width:leftW, borderRight:"1px solid rgba(255,255,255,0.06)" }}>
            <LeftPanel selected={selectedId} setSelected={setSelectedId} width={leftW}/>
          </div>

          <ResizeDivider onDrag={onDrag1}/>

          {/* Center */}
          <div className="flex-shrink-0 overflow-hidden" style={{ width:centerW, borderRight:"1px solid rgba(255,255,255,0.06)" }}>
            <CenterPanel endpoint={endpoint} onGenerate={handleGenerate} generating={generating}/>
          </div>

          <ResizeDivider onDrag={onDrag2}/>

          {/* Right - PASSING THE NEW PROPS HERE */}
          <div className="flex-1 overflow-hidden min-w-0">
            <RightPanel endpoint={endpoint} generating={generating} hasResult={hasResult} apiResult={apiResult} error={error}/>
          </div>
        </div>

        {/* ... (Keep the Bottom status bar exactly as it is) ... */}
        <div className="flex items-center justify-between px-4 flex-shrink-0 border-t"
          style={{ height:28, background:"#0a0a0d", borderColor:"rgba(255,255,255,0.05)" }}>
          <div className="flex items-center gap-4">
            {[
              { icon: Zap,          label:"API Forge",    color:"#7c3aed" },
              { icon: Globe,        label:"Commerce API", color:"#52525b" },
              { icon: GitBranchIcon,label:"main",         color:"#52525b" },
            ].map(({ icon:Icon, label, color }, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <Icon size={10} style={{ color }}/>
                <span style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>{label}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" style={{ animation:"blinkA 2s ease-in-out infinite" }}/>
              <span style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>Mock server running</span>
            </div>
            <span style={{ color:"#27272a", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>
              {ENDPOINTS.length} endpoints · 0 errors
            </span>
          </div>
        </div>
      </div>
    </>
  );
}