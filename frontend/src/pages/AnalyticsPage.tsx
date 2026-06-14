import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../api/axios";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Layers, Loader2, Globe, Clock, AlertTriangle } from "lucide-react";

// ─── Global Styles ────────────────────────────────────────────────────────────
function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800;900&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap');
      *, *::before, *::after { box-sizing: border-box; }
      body { margin: 0; background: #09090b; }
      ::-webkit-scrollbar { width: 5px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #27272a; border-radius: 3px; }
    `}</style>
  );
}

// ─── Method Badge Helper ──────────────────────────────────────────────────────
const METHOD_CFG: Record<string, { bg: string; text: string; border: string }> = {
  GET:    { bg:"rgba(16,185,129,0.1)",  text:"#10b981", border:"rgba(16,185,129,0.25)"  },
  POST:   { bg:"rgba(245,158,11,0.1)",  text:"#f59e0b", border:"rgba(245,158,11,0.25)"  },
  PUT:    { bg:"rgba(96,165,250,0.1)",  text:"#60a5fa", border:"rgba(96,165,250,0.25)"  },
  PATCH:  { bg:"rgba(167,139,250,0.1)", text:"#a78bfa", border:"rgba(167,139,250,0.25)" },
  DELETE: { bg:"rgba(239,68,68,0.1)",   text:"#ef4444", border:"rgba(239,68,68,0.25)"   },
};

function MethodBadge({ method }: { method: string }) {
  const c = METHOD_CFG[method.toUpperCase()] || { bg:"rgba(255,255,255,0.1)", text:"#fff", border:"rgba(255,255,255,0.2)" };
  return (
    <span className="font-bold rounded tracking-wider text-center inline-block"
      style={{ background:c.bg, color:c.text, border:`1px solid ${c.border}`,
        fontFamily:"'JetBrains Mono',monospace", fontSize:10, padding:"2px 7px", minWidth:48 }}>
      {method}
    </span>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  
  // 1. Fetch total projects
  const { data: projects, isLoading: projectsLoading } = useQuery({
    queryKey: ['analytics-projects'],
    queryFn: async () => {
      const res = await apiClient.get('/mock/projects');
      return res.data.data;
    }
  });

  // 2. Fetch the new Analytics Data!
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['global-analytics'],
    queryFn: async () => {
      const res = await apiClient.get('/mock/analytics');
      return res.data.data;
    },
    refetchInterval: 5000 // Automatically refresh logs every 5 seconds!
  });

  if (projectsLoading || analyticsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-950">
        <Loader2 className="animate-spin text-violet-500 w-10 h-10" />
      </div>
    );
  }

  const totalProjects = projects?.length || 0;
  const { totalRequests = 0, avgLatency = 0, errorRate = 0, recentLogs = [] } = analytics || {};

  return (
    <>
      <GlobalStyles />
      <div className="min-h-screen py-8 px-6" style={{ background: "#09090b" }}>
        <div className="max-w-7xl mx-auto space-y-6">
          
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-black text-white mb-1" style={{ fontFamily: "'Syne',sans-serif" }}>Analytics Dashboard</h1>
              <p className="text-sm text-zinc-500" style={{ fontFamily: "'DM Sans',sans-serif" }}>
                Global workspace metrics and live request logs
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full" style={{ background:"rgba(16,185,129,0.1)", border:"1px solid rgba(16,185,129,0.2)" }}>
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" style={{ animation:"pulse-ring 2s ease-in-out infinite" }}/>
              <span className="text-xs font-semibold text-emerald-400" style={{ fontFamily:"'JetBrains Mono',monospace" }}>Live Sync</span>
            </div>
          </motion.div>

          {/* Top Stat Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label:"Total Projects", val: totalProjects, icon: Layers, color:"#a78bfa" },
              { label:"Total Requests", val: totalRequests, icon: Globe, color:"#60a5fa" },
              { label:"Avg Latency",    val: `${avgLatency}ms`, icon: Clock, color:"#10b981" },
              { label:"Error Rate",     val: `${errorRate}%`, icon: AlertTriangle, color: errorRate > 5 ? "#ef4444" : "#f59e0b" },
            ].map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: i*0.05 }}
                className="p-5 rounded-2xl border" style={{ background: "#18181b", borderColor: "#27272a" }}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `rgba(255,255,255,0.05)`, border: `1px solid rgba(255,255,255,0.08)` }}>
                    <s.icon size={13} style={{ color: s.color }} />
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500" style={{ fontFamily: "'JetBrains Mono',monospace" }}>{s.label}</span>
                </div>
                <p className="text-3xl font-black tracking-tight text-zinc-100" style={{ fontFamily: "'Syne',sans-serif" }}>
                  {s.val}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Live Request Table */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}
            className="rounded-2xl border overflow-hidden" style={{ background:"#18181b", borderColor:"#27272a" }}>
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor:"#27272a" }}>
              <h3 className="text-sm font-bold text-zinc-100" style={{ fontFamily:"'Syne',sans-serif" }}>Global Recent Requests</h3>
              <span className="text-xs" style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>Last 20 requests across all projects</span>
            </div>
            
            <div className="overflow-x-auto">
              <div className="grid grid-cols-[120px_100px_1fr_80px_100px_120px] gap-4 px-6 py-3 border-b" style={{ borderColor:"#27272a", minWidth: 700 }}>
                {["Time", "Project", "Method + Path", "Status", "Latency", "IP"].map((h, i) => (
                  <span key={i} className="text-xs font-semibold uppercase tracking-widest" style={{ color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>{h}</span>
                ))}
              </div>

              <div className="min-w-[700px]">
                <AnimatePresence>
                  {recentLogs.map((log: any, i: number) => (
                    <motion.div key={log._id} initial={{ opacity:0, x:-8 }} animate={{ opacity:1, x:0 }}
                      className="grid grid-cols-[120px_100px_1fr_80px_100px_120px] gap-4 items-center px-6 py-3.5 border-b hover:bg-white/[0.02] transition-colors"
                      style={{ borderColor:"#27272a" }}>
                      
                      <span className="text-xs" style={{ color:"#71717a", fontFamily:"'JetBrains Mono',monospace" }}>
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </span>
                      
                      <span className="text-xs truncate font-semibold" style={{ color:"#a78bfa", fontFamily:"'DM Sans',sans-serif" }}>
                        {log.projectId?.name || "Unknown"}
                      </span>

                      <div className="flex items-center gap-3 overflow-hidden">
                        <MethodBadge method={log.method}/>
                        <span className="text-sm text-zinc-300 truncate" style={{ fontFamily:"'JetBrains Mono',monospace" }}>/{log.routePath}</span>
                      </div>

                      <span className="text-xs font-bold px-2 py-0.5 rounded-full w-max"
                        style={{
                          background: log.status < 300 ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                          color: log.status < 300 ? "#10b981" : "#ef4444",
                          border: `1px solid ${log.status < 300 ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)"}`,
                          fontFamily:"'JetBrains Mono',monospace",
                        }}>
                        {log.status}
                      </span>

                      <span className="text-xs font-semibold" style={{ color: log.latency < 50 ? "#10b981" : log.latency < 200 ? "#f59e0b" : "#ef4444", fontFamily:"'JetBrains Mono',monospace" }}>
                        {log.latency}ms
                      </span>

                      <span className="text-xs text-zinc-600 font-mono">{log.ip === "::1" ? "127.0.0.1" : log.ip}</span>

                    </motion.div>
                  ))}
                  {recentLogs.length === 0 && (
                    <div className="py-12 text-center">
                      <p className="text-zinc-600 text-sm" style={{ fontFamily:"'DM Sans',sans-serif" }}>No request data available yet.</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  );
}