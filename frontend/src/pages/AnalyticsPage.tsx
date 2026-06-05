import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../api/axios";
import { motion } from "framer-motion";
import { Activity, Layers, Lock, Sparkles, Loader2 } from "lucide-react";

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
    `}</style>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  // Fetch real data from the backend to calculate global stats
  const { data: projects, isLoading } = useQuery({
    queryKey: ['user-projects'],
    queryFn: async () => {
      const res = await apiClient.get('/mock/projects');
      return res.data.data;
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-950">
        <Loader2 className="animate-spin text-violet-500 w-10 h-10" />
      </div>
    );
  }

  // Calculate dynamic totals
  const totalProjects = projects?.length || 0;
  const totalEndpoints = projects?.reduce((acc: number, p: any) => acc + (p.endpointCount || 0), 0) || 0;

  return (
    <>
      <GlobalStyles />
      <div className="min-h-screen py-8 px-6" style={{ background: "#09090b" }}>
        <div className="max-w-7xl mx-auto space-y-6">
          
          {/* Page header */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-black text-white mb-1" style={{ fontFamily: "'Syne',sans-serif" }}>Analytics</h1>
              <p className="text-sm text-zinc-500" style={{ fontFamily: "'DM Sans',sans-serif" }}>
                Global workspace metrics
              </p>
            </div>
          </motion.div>

          {/* Real Dynamic Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Projects Stat */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
              className="p-6 rounded-2xl border" style={{ background: "#18181b", borderColor: "#27272a" }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(167,139,250,0.15)", border: "1px solid rgba(167,139,250,0.25)" }}>
                  <Layers size={15} className="text-violet-400" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500" style={{ fontFamily: "'JetBrains Mono',monospace" }}>Total Projects</span>
              </div>
              <p className="text-4xl font-black tracking-tight text-zinc-100" style={{ fontFamily: "'Syne',sans-serif" }}>
                {totalProjects}
              </p>
            </motion.div>

            {/* Endpoints Stat */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
              className="p-6 rounded-2xl border" style={{ background: "#18181b", borderColor: "#27272a" }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(96,165,250,0.15)", border: "1px solid rgba(96,165,250,0.25)" }}>
                  <Activity size={15} className="text-blue-400" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500" style={{ fontFamily: "'JetBrains Mono',monospace" }}>Total Endpoints</span>
              </div>
              <p className="text-4xl font-black tracking-tight text-zinc-100" style={{ fontFamily: "'Syne',sans-serif" }}>
                {totalEndpoints}
              </p>
            </motion.div>
          </div>

          {/* Locked / Coming Soon Section */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-8 rounded-2xl border overflow-hidden relative" style={{ background: "#111113", borderColor: "#27272a", minHeight: "400px" }}>
            
            {/* Background aesthetic to make it look premium */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ 
              backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)`, 
              backgroundSize: "24px 24px" 
            }} />
            
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center z-10">
              <div className="w-16 h-16 mb-6 rounded-2xl flex items-center justify-center" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <Lock size={24} className="text-zinc-600" />
              </div>
              
              <h2 className="text-2xl font-black text-white mb-3" style={{ fontFamily: "'Syne',sans-serif" }}>
                Advanced Request Logging
              </h2>
              
              <p className="text-sm text-zinc-500 max-w-md mb-8 leading-relaxed" style={{ fontFamily: "'DM Sans',sans-serif" }}>
                Detailed traffic analysis, latency monitoring, and request body inspection require the upcoming API Forge logging engine.
              </p>
              
              <button className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all"
                style={{ background: "linear-gradient(135deg,#7c3aed,#2563eb)", fontFamily: "'DM Sans',sans-serif", boxShadow: "0 0 20px rgba(124,58,237,0.3)" }}>
                <Sparkles size={16} />
                Coming in v2.0
              </button>
            </div>
          </motion.div>

        </div>
      </div>
    </>
  );
}