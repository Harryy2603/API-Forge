import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/axios';
import { Loader2 } from 'lucide-react';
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
function OverviewTab({ project, endpoints }: { project: any; endpoints: any[] }) {
  return (
    <div className="space-y-8">
      {/* Real Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border" style={{ background:"#18181b", borderColor:"#27272a" }}>
          <p className="text-xs font-semibold uppercase tracking-widest mb-3"
            style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>Total Endpoints</p>
          <p className="text-3xl font-black tracking-tight"
            style={{ color:"#f4f4f5", fontFamily:"'Syne',sans-serif" }}>{endpoints.length}</p>
        </div>
        <div className="p-5 rounded-2xl border" style={{ background:"#18181b", borderColor:"#27272a" }}>
          <p className="text-xs font-semibold uppercase tracking-widest mb-3"
            style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>Created Date</p>
          <p className="text-3xl font-black tracking-tight"
            style={{ color:"#f4f4f5", fontFamily:"'Syne',sans-serif" }}>
            {new Date(project.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Real Infrastructure Details */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)" }}>
            <Code2 size={13} className="text-zinc-600"/>
          </div>
          <div>
            <p className="text-xs" style={{ color:"#3f3f46", fontFamily:"'DM Sans',sans-serif" }}>Engine</p>
            <p className="text-sm font-semibold text-zinc-300" style={{ fontFamily:"'DM Sans',sans-serif" }}>Express + MongoDB</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)" }}>
            <Activity size={13} className="text-zinc-600"/>
          </div>
          <div>
            <p className="text-xs" style={{ color:"#3f3f46", fontFamily:"'DM Sans',sans-serif" }}>Mock Server</p>
            <p className="text-sm font-semibold text-emerald-400" style={{ fontFamily:"'DM Sans',sans-serif" }}>Live & Routing</p>
          </div>
        </div>
      </div>
    </div>
  );
}
// ─── Endpoints Tab ────────────────────────────────────────────────────────────
function EndpointsTab({ endpoints }: { endpoints: any[] }) {
  const [search, setSearch] = useState("");
  const [filterMethod, setFilterMethod] = useState<HttpMethod | "ALL">("ALL");

  // 1. Expand the endpoints to show both GET and POST
  const expandedEndpoints = endpoints.flatMap(ep => [
    { ...ep, method: 'GET' },
    { ...ep, method: 'POST' }
  ]);

  // 2. Filter based on the expanded endpoints
  const filtered = expandedEndpoints.filter(e =>
    (filterMethod === "ALL" || e.method === filterMethod) &&
    (e.routePath || "").toLowerCase().includes(search.toLowerCase())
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
          {(["ALL","GET","POST"] as const).map(m => (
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
      </div>

      {/* Table */}
      <div className="rounded-2xl border overflow-hidden" style={{ background:"#18181b", borderColor:"#27272a" }}>
        <div className="grid grid-cols-[48px_1fr_1.5fr_80px_80px_60px] gap-0 px-5 py-3 border-b"
          style={{ borderColor:"#27272a" }}>
          {["", "Method + Path", "Name", "Status", "Latency", ""].map((h, i) => (
            <span key={i} className="text-xs font-semibold uppercase tracking-widest"
              style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>{h}</span>
          ))}
        </div>
        <AnimatePresence>
          {filtered.map((ep, i) => (
            <motion.div key={`${ep._id}-${ep.method}`} initial={{ opacity:0, x:-8 }} animate={{ opacity:1, x:0 }} // <-- Updated Key
              transition={{ duration:0.25, delay:i*0.04 }}
              className="grid grid-cols-[48px_1fr_1.5fr_80px_80px_60px] gap-0 items-center px-5 py-3.5 border-b hover:bg-white/[0.02] group transition-colors"
              style={{ borderColor:"#27272a" }}>
              <div className="flex items-center">
                <Unlock size={13} className="text-zinc-700"/>
              </div>
              <div className="flex items-center gap-2.5">
                <MethodBadge method={ep.method as any}/> {/* <-- Updated to use ep.method */}
                <span className="text-sm text-zinc-300" style={{ fontFamily:"'JetBrains Mono',monospace" }}>/{ep.routePath}</span>
              </div>
              <span className="text-sm text-zinc-500 pr-4" style={{ fontFamily:"'DM Sans',sans-serif" }}>{ep.name}</span>
              <span className="text-xs font-semibold"
                style={{ color: "#10b981", fontFamily:"'JetBrains Mono',monospace" }}>
                200
              </span>
              <span className="text-xs" style={{ color:"#71717a", fontFamily:"'JetBrains Mono',monospace" }}>12ms</span>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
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
      <p className="text-xs text-right mt-2" style={{ color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>
        {filtered.length} of {endpoints.length} endpoints
      </p>
    </div>
  );
}


// ─── Settings Tab ─────────────────────────────────────────────────────────────
function SettingsTab({ project }: { project: any }) {
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteInput,  setDeleteInput]  = useState("");
  const [deleting, setDeleting] = useState(false);
  
  const navigate = useNavigate(); // ADD THIS IMPORT AT THE TOP OF FILE IF MISSING

  const handleDelete = async () => {
    if (deleteInput !== project.name) return;
    setDeleting(true);
    
    try {
      // Hit the new backend route!
      await apiClient.delete(`/mock/projects/${project._id}`);
      
      // Navigate back to the dashboard on success
      navigate('/dashboard');
    } catch (err) {
      console.error("Failed to delete:", err);
      alert("Failed to delete project.");
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      {/* General (Stripped down to just show the read-only name for now) */}
      <div className="rounded-2xl border overflow-hidden" style={{ background:"#18181b", borderColor:"#27272a" }}>
        <div className="px-6 py-4 border-b" style={{ borderColor:"#27272a" }}>
          <h3 className="text-sm font-bold text-zinc-100" style={{ fontFamily:"'Syne',sans-serif" }}>General</h3>
        </div>
        <div className="p-6">
          <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
            style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>Project Name</label>
          <input value={project.name} disabled
            className="w-full px-4 py-3 rounded-xl outline-none text-sm text-zinc-500"
            style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.05)", fontFamily:"'DM Sans',sans-serif" }}/>
        </div>
      </div>

      {/* Danger Zone */}
      <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.4, delay:0.2 }}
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
              Permanently deletes all endpoints and mock server config.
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
                <h3 className="text-base font-black text-zinc-100 mb-4" style={{ fontFamily:"'Syne',sans-serif" }}>Delete Project</h3>
                <p className="text-sm text-zinc-400 mb-5 leading-relaxed" style={{ fontFamily:"'DM Sans',sans-serif" }}>
                  To confirm, type <span className="text-red-300 font-semibold">{project.name}</span> below.
                </p>
                <input value={deleteInput} onChange={e => setDeleteInput(e.target.value)}
                  placeholder={project.name}
                  className="w-full px-4 py-3 rounded-xl outline-none text-sm text-zinc-200 mb-4"
                  style={{ background:"rgba(255,255,255,0.04)", border:`1px solid ${deleteInput === project.name ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.09)"}` }}/>
                <div className="flex items-center gap-3">
                  <button onClick={() => { setDeleteModal(false); setDeleteInput(""); }}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-zinc-400 hover:text-zinc-200 transition-colors border border-white/[0.08]"
                    style={{ fontFamily:"'DM Sans',sans-serif" }}>
                    Cancel
                  </button>
                  <motion.button onClick={handleDelete}
                    disabled={deleteInput !== project.name || deleting}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all"
                    style={{
                      background: deleteInput === project.name && !deleting ? "rgba(239,68,68,0.9)" : "rgba(239,68,68,0.15)",
                      color: deleteInput === project.name ? "#fff" : "#71717a",
                    }}>
                    {deleting ? "Deleting…" : "Delete Forever"}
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
  const { projectId } = useParams(); // Grab the ID from the URL
  const navigate = useNavigate();

  // 2. FETCH THE REAL PROJECT DATA
  const { data, isLoading, isError } = useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => {
      const res = await apiClient.get(`/mock/projects/${projectId}`);
      return res.data; // This contains { project, endpoints }
    },
    enabled: !!projectId, // Only run if we have an ID
  });

  const tabs: { id:Tab; label:string; icon:React.ElementType }[] = [
    { id:"overview",  label:"Overview",  icon:Globe  },
    { id:"endpoints", label:"Endpoints", icon:Layers },
    { id:"settings",  label:"Settings",  icon:Settings },
  ];

  // 3. HANDLE LOADING STATE
  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-violet-400">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  if (isError || !data?.project) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-red-400 font-mono">
        Failed to load project. It may have been deleted.
      </div>
    );
  }

  const { project, endpoints } = data;

  return (
    <>
      <GlobalStyles/>
      <div className="min-h-screen" style={{ background:"#09090b" }}>
        <div className="max-w-6xl mx-auto px-6 py-10">

          {/* Breadcrumb */}
          <div className="flex items-center gap-2 mb-6 text-xs" style={{ color:"#3f3f46", fontFamily:"'DM Sans',sans-serif" }}>
            <span onClick={() => navigate('/dashboard')} className="hover:text-zinc-300 cursor-pointer transition-colors">API Forge</span>
            <ChevronRight size={12}/>
            <span onClick={() => navigate('/dashboard')} className="hover:text-zinc-300 cursor-pointer transition-colors">Projects</span>
            <ChevronRight size={12}/>
            <span className="text-zinc-300">{project.name}</span>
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
                  <h1 className="text-2xl font-black text-white" style={{ fontFamily:"'Syne',sans-serif" }}>{project.name}</h1>
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                    style={{ background:"rgba(16,185,129,0.12)", border:"1px solid rgba(16,185,129,0.25)" }}>
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" style={{ animation:"pulse-ring 2s ease-in-out infinite" }}/>
                    <span className="text-xs font-semibold" style={{ color:"#10b981", fontFamily:"'JetBrains Mono',monospace" }}>Live</span>
                  </div>
                </div>
                <p className="text-sm text-zinc-500" style={{ fontFamily:"'DM Sans',sans-serif" }}>
                  Project ID: {project._id}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button 
                onClick={() => navigate(`/forge?project=${project._id}`)} 
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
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
              
              {/* PASS THE PROPS TO YOUR CLEANED UP TABS */}
              {tab === "overview"  && <OverviewTab project={project} endpoints={endpoints} />}
              {tab === "endpoints" && <EndpointsTab endpoints={endpoints} />} 
              {tab === "settings"  && <SettingsTab project={project} />}
              
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}