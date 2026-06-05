import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../api/axios";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import {
  Zap,
  LayoutDashboard,
  Hammer,
  Settings,
  LogOut,
  Search,
  Bell,
  ChevronDown,
  Plus,
  Globe,
  Calendar,
  ArrowRight,
  Layers,
  MoreHorizontal,
  Star,
  Trash2,
  Copy,
  ExternalLink,
  TrendingUp,
  Clock,
  Activity,
  Sparkles,
  X,
  Command,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Project {
  id: string;
  name: string;
  description: string;
  endpoints: number;
  status: "live" | "draft" | "building";
  createdAt: string;
  requests: string;
  lang: string;
  starred: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const statusConfig = {
  live: {
    label: "Live",
    dot: "#10b981",
    bg: "rgba(16,185,129,0.1)",
    border: "rgba(16,185,129,0.25)",
    text: "#10b981",
  },
  draft: {
    label: "Draft",
    dot: "#f59e0b",
    bg: "rgba(245,158,11,0.1)",
    border: "rgba(245,158,11,0.25)",
    text: "#f59e0b",
  },
  building: {
    label: "Building",
    dot: "#60a5fa",
    bg: "rgba(96,165,250,0.1)",
    border: "rgba(96,165,250,0.25)",
    text: "#60a5fa",
  },
};

const langColors: Record<string, string> = {
  TypeScript: "#3b82f6",
  Hono: "#f97316",
  Express: "#10b981",
  Fastify: "#a78bfa",
  NestJS: "#e11d48",
};

// ─── Global Styles ─────────────────────────────────────────────────────────────
function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800;900&family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
      *, *::before, *::after { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; background: #09090b; height: 100%; }
      ::-webkit-scrollbar { width: 5px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #27272a; border-radius: 4px; }
      ::-webkit-scrollbar-thumb:hover { background: #3f3f46; }
      @keyframes pulse-dot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.8)} }
      @keyframes spin-slow { to { transform: rotate(360deg); } }
    `}</style>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────
const NAV = [
  {
    icon: LayoutDashboard,
    label: "Dashboard",
    id: "dashboard",
    path: "/dashboard",
  },
  { icon: Hammer, label: "The Forge", id: "forge", path: "/forge" },
  { icon: Activity, label: "Analytics", id: "analytics", path: "/analytics" },
  { icon: Settings, label: "Settings", id: "settings", path: "/settings" },
];

function Sidebar({
  active,
  setActive,
  projects,
  onLogout,
  navigate,
}: {
  active: string;
  setActive: (v: string) => void;
  projects: any[];
  onLogout: () => void;
  navigate: any;
}) {
  return (
    <aside
      className="fixed left-0 top-0 bottom-0 flex flex-col z-30"
      style={{
        width: 250,
        background: "#0c0c0f",
        borderRight: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-3 px-5 h-16 border-b"
        style={{ borderColor: "rgba(255,255,255,0.05)" }}
      >
        <div className="relative">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
            <Zap size={15} className="text-white" />
          </div>
        </div>
        <span
          className="text-white font-black text-base tracking-tight"
          style={{ fontFamily: "'Syne', sans-serif" }}
        >
          API Forge
        </span>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p
          className="text-zinc-600 text-xs font-semibold tracking-widest uppercase px-3 mb-3"
          style={{ fontFamily: "'DM Mono', monospace" }}
        >
          Navigation
        </p>
        {NAV.map(({ icon: Icon, label, id, path }) => {
          const isActive = active === id;
          return (
            <motion.button
              key={id}
              onClick={() => {
                setActive(id);
                navigate(path);
              }}
              whileHover={{ x: 2 }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all relative group"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                background: isActive ? "rgba(124,58,237,0.15)" : "transparent",
                color: isActive ? "#a78bfa" : "#52525b",
              }}
            >
              <Icon size={16} className="relative z-10 flex-shrink-0" />
              <span className="relative z-10">{label}</span>
            </motion.button>
          );
        })}

        {/* Divider */}
        <div
          className="my-4 h-px mx-3"
          style={{ background: "rgba(255,255,255,0.05)" }}
        />

        {/* Real Recent Projects */}
        <p
          className="text-zinc-600 text-xs font-semibold tracking-widest uppercase px-3 mb-3"
          style={{ fontFamily: "'DM Mono', monospace" }}
        >
          Recent
        </p>
        {projects.slice(0, 3).map((p) => (
          <button
            key={p.id}
            onClick={() => navigate(`/project/${p.id}`)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-200 hover:bg-white/[0.03] group"
            style={{ color: "#3f3f46", fontFamily: "'DM Sans', sans-serif" }}
          >
            <div
              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{
                background:
                  statusConfig[p.status as keyof typeof statusConfig].dot,
              }}
            />
            <span className="truncate group-hover:text-zinc-300 transition-colors">
              {p.name}
            </span>
          </button>
        ))}
      </nav>

      {/* Bottom: logout */}
      <div
        className="px-4 py-4 border-t space-y-3"
        style={{ borderColor: "rgba(255,255,255,0.05)" }}
      >
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all hover:bg-red-500/10 group"
          style={{ color: "#3f3f46", fontFamily: "'DM Sans', sans-serif" }}
        >
          <LogOut
            size={16}
            className="group-hover:text-red-400 transition-colors"
          />
          <span className="group-hover:text-red-400 transition-colors">
            Log out
          </span>
        </button>
      </div>
    </aside>
  );
}

// ─── Top Bar ──────────────────────────────────────────────────────────────────
function TopBar({ onNew, searchOpen, setSearchOpen, onLogout, userName, userInitials }: { 
  onNew: () => void; 
  searchOpen: boolean; 
  setSearchOpen: (v: boolean) => void; 
  onLogout: () => void;
  userName: string; // <-- ADD THIS
  userInitials: string; // <-- ADD THIS
}) {
  const [dropOpen, setDropOpen] = useState(false);

  return (
    <header
      className="fixed top-0 right-0 z-20 flex items-center justify-between px-6 gap-4"
      style={{
        left: 250,
        height: 64,
        background: "rgba(9,9,11,0.85)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      {/* Search */}
      <motion.button
        onClick={() => setSearchOpen(true)}
        whileHover={{ scale: 1.01 }}
        className="flex items-center gap-3 px-4 py-2 rounded-xl text-sm transition-all duration-200"
        style={{
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.07)",
          color: "#52525b",
          fontFamily: "'DM Sans', sans-serif",
          minWidth: 240,
        }}
      >
        <Search size={14} />
        <span>Search projects...</span>
        <div className="ml-auto flex items-center gap-1">
          <kbd
            className="px-1.5 py-0.5 rounded text-xs"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              fontFamily: "'DM Mono', monospace",
              color: "#3f3f46",
            }}
          >
            ⌘K
          </kbd>
        </div>
      </motion.button>

      <div className="flex items-center gap-3 ml-auto">
        {/* New API button */}
        <motion.button
          onClick={onNew}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white relative overflow-hidden group"
          style={{
            background: "linear-gradient(135deg, #7c3aed, #2563eb)",
            boxShadow:
              "0 0 16px rgba(124,58,237,0.3), 0 4px 8px rgba(0,0,0,0.3)",
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          <div
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ background: "linear-gradient(135deg, #6d28d9, #1d4ed8)" }}
          />
          <Plus size={15} className="relative z-10" />
          <span className="relative z-10">Generate API</span>
        </motion.button>

        {/* Bell */}
        <button
          className="relative w-9 h-9 flex items-center justify-center rounded-xl transition-colors hover:bg-white/[0.05]"
          style={{ border: "1px solid rgba(255,255,255,0.07)" }}
        >
          <Bell size={16} className="text-zinc-500" />
          <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-violet-500" />
        </button>

        {/* Avatar */}
        <div className="relative">
          <button
            onClick={() => setDropOpen(!dropOpen)}
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl transition-colors hover:bg-white/[0.05]"
            style={{ border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold"
              style={{ fontFamily: "'Syne', sans-serif" }}>
              {userInitials} {/* <-- USE INITIALS HERE */}
            </div>
            <span className="text-zinc-300 text-sm font-medium hidden sm:block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              {userName} {/* <-- USE NAME HERE */}
            </span>
            <ChevronDown size={13} className="text-zinc-600" />
          </button>

          <AnimatePresence>
            {dropOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className="absolute right-0 top-full mt-2 w-48 rounded-xl overflow-hidden z-50"
                style={{
                  background: "#111113",
                  border: "1px solid rgba(255,255,255,0.08)",
                  boxShadow: "0 16px 40px rgba(0,0,0,0.6)",
                }}
              >
                {[
                  { icon: Settings, label: "Settings" },
                  { icon: Star, label: "Upgrade to Pro" },
                  { icon: LogOut, label: "Log out", danger: true },
                ].map(({ icon: Icon, label, danger }) => (
                  <button
                    key={label}
                    onClick={() => {
                      setDropOpen(false);
                      if (label === "Log out") onLogout();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors"
                    style={{
                      color: danger ? "#ef4444" : "#71717a",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = danger
                        ? "rgba(239,68,68,0.08)"
                        : "rgba(255,255,255,0.04)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "transparent")
                    }
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

// ─── Search Modal ─────────────────────────────────────────────────────────────
function SearchModal({
  open,
  onClose,
  projects,
}: {
  open: boolean;
  onClose: () => void;
  projects: Project[];
}) {
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (!open) onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const results = q
    ? projects.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
    : projects;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4"
          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xl rounded-2xl overflow-hidden"
            style={{
              background: "#111113",
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 24px 80px rgba(0,0,0,0.7)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search input */}
            <div
              className="flex items-center gap-3 px-5 py-4 border-b"
              style={{ borderColor: "rgba(255,255,255,0.07)" }}
            >
              <Search size={16} className="text-zinc-600 flex-shrink-0" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search projects..."
                className="flex-1 bg-transparent text-white text-sm outline-none placeholder-zinc-600"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              />
              <button
                onClick={onClose}
                className="text-zinc-600 hover:text-zinc-300 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            {/* Results */}
            <div className="max-h-80 overflow-y-auto py-2">
              {results.map((p) => (
                <button
                  key={p.id}
                  className="w-full flex items-center gap-4 px-5 py-3 hover:bg-white/[0.04] transition-colors text-left"
                  onClick={onClose}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{
                      background: `${langColors[p.lang]}20`,
                      border: `1px solid ${langColors[p.lang]}30`,
                    }}
                  >
                    <Globe size={14} style={{ color: langColors[p.lang] }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-white text-sm font-medium truncate"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      {p.name}
                    </p>
                    <p
                      className="text-zinc-600 text-xs truncate"
                      style={{ fontFamily: "'DM Mono', monospace" }}
                    >
                      {p.endpoints} endpoints · {p.lang}
                    </p>
                  </div>
                  <div
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ background: statusConfig[p.status].dot }}
                  />
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Project Card ─────────────────────────────────────────────────────────────
function ProjectCard({
  project,
  onDelete,
}: {
  project: Project;
  onDelete: (id: string) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const st = statusConfig[project.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4, scale: 1.02 }}
      className="relative group rounded-2xl p-6 cursor-default flex flex-col gap-4 overflow-hidden"
      style={{
        background: "rgba(255,255,255,0.025)",
        border: "1px solid rgba(255,255,255,0.07)",
        transition: "border-color 0.25s, box-shadow 0.25s",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor =
          `${langColors[project.lang]}40`;
        (e.currentTarget as HTMLElement).style.boxShadow =
          `0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px ${langColors[project.lang]}20`;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor =
          "rgba(255,255,255,0.07)";
        (e.currentTarget as HTMLElement).style.boxShadow = "none";
      }}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Lang icon */}
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 relative"
            style={{
              background: `${langColors[project.lang]}15`,
              border: `1px solid ${langColors[project.lang]}25`,
            }}
          >
            <Globe size={18} style={{ color: langColors[project.lang] }} />
            {project.starred && (
              <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center">
                <Star size={9} className="text-zinc-900 fill-zinc-900" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h3
              className="text-white font-bold text-base truncate leading-tight"
              style={{ fontFamily: "'Syne', sans-serif" }}
            >
              {project.name}
            </h3>
            <p
              className="text-xs font-medium"
              style={{
                color: langColors[project.lang],
                fontFamily: "'DM Mono', monospace",
              }}
            >
              {project.lang}
            </p>
          </div>
        </div>

        {/* Status + menu */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{
              background: st.bg,
              border: `1px solid ${st.border}`,
              color: st.text,
              fontFamily: "'DM Mono', monospace",
            }}
          >
            <div
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background: st.dot,
                animation:
                  project.status === "live"
                    ? "pulse-dot 2s ease-in-out infinite"
                    : "none",
              }}
            />
            {st.label}
          </div>

          {/* Three-dot menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(!menuOpen);
              }}
              className="w-7 h-7 flex items-center justify-center rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/[0.08]"
              style={{ color: "#52525b" }}
            >
              <MoreHorizontal size={14} />
            </button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 4 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-full mt-1 w-40 rounded-xl overflow-hidden z-20"
                  style={{
                    background: "#111113",
                    border: "1px solid rgba(255,255,255,0.1)",
                    boxShadow: "0 12px 32px rgba(0,0,0,0.6)",
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {[
                    { icon: ExternalLink, label: "Open" },
                    { icon: Trash2, label: "Delete", danger: true },
                  ].map(({ icon: Icon, label, danger }) => (
                    <button
                      key={label}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs transition-colors"
                      style={{
                        color: danger ? "#ef4444" : "#71717a",
                        fontFamily: "'DM Sans', sans-serif",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background = danger
                          ? "rgba(239,68,68,0.08)"
                          : "rgba(255,255,255,0.04)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "transparent")
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(false);
                        if (danger) onDelete(project.id);
                        if (label === "Open")
                          window.location.href = `/project/${project.id}`;
                      }}
                    >
                      <Icon size={13} />
                      {label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Description */}
      <p
        className="text-zinc-500 text-sm leading-relaxed line-clamp-2 flex-1"
        style={{ fontFamily: "'DM Sans', sans-serif" }}
      >
        {project.description}
      </p>

      {/* Meta row */}
      <div
        className="flex items-center gap-4 text-xs"
        style={{ color: "#3f3f46", fontFamily: "'DM Mono', monospace" }}
      >
        <div className="flex items-center gap-1.5">
          <Layers size={11} />
          <span>{project.endpoints} endpoints</span>
        </div>
        {project.requests !== "—" && (
          <div className="flex items-center gap-1.5">
            <TrendingUp size={11} className="text-emerald-500" />
            <span className="text-emerald-500">{project.requests} reqs</span>
          </div>
        )}
        <div className="flex items-center gap-1.5 ml-auto">
          <Calendar size={11} />
          <span>{project.createdAt}</span>
        </div>
      </div>

      {/* Bottom: manage button */}
      <div
        className="pt-1 border-t"
        style={{ borderColor: "rgba(255,255,255,0.05)" }}
      >
        <motion.button
          onClick={() => (window.location.href = `/project/${project.id}`)}
          whileHover={{ x: 3 }}
          className="flex items-center gap-1.5 text-xs font-semibold transition-colors"
          style={{ color: "#52525b", fontFamily: "'DM Sans', sans-serif" }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.color = langColors[project.lang])
          }
          onMouseLeave={(e) => (e.currentTarget.style.color = "#52525b")}
        >
          <span>Manage project</span>
          <ArrowRight size={12} />
        </motion.button>
      </div>
    </motion.div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center text-center py-24 px-6"
    >
      {/* Dashed border box */}
      <div
        className="relative flex flex-col items-center justify-center w-full max-w-lg py-20 px-8 rounded-3xl mb-8"
        style={{
          border: "2px dashed rgba(124,58,237,0.3)",
          background:
            "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(109,40,217,0.06) 0%, transparent 70%)",
        }}
      >
        {/* Animated icon */}
        <div className="relative mb-6">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full"
            style={{ border: "1px dashed rgba(139,92,246,0.3)", scale: 1.4 }}
          />
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center relative"
            style={{
              background: "rgba(124,58,237,0.15)",
              border: "1px solid rgba(139,92,246,0.25)",
            }}
          >
            <Hammer size={32} className="text-violet-400" />
            <div className="absolute -top-1 -right-1">
              <Sparkles size={14} className="text-amber-400" />
            </div>
          </div>
        </div>

        <h3
          className="text-white text-2xl font-black mb-2"
          style={{ fontFamily: "'Syne', sans-serif" }}
        >
          Your forge is empty.
        </h3>
        <p
          className="text-zinc-500 text-sm leading-relaxed max-w-xs mb-8"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          Describe your API in plain English and watch it come to life in
          seconds.
        </p>

        <motion.button
          onClick={onNew}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-white font-bold text-sm relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #7c3aed, #2563eb)",
            boxShadow:
              "0 0 24px rgba(124,58,237,0.4), 0 4px 12px rgba(0,0,0,0.3)",
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          <Plus size={16} />
          Forge Your First API
          <ArrowRight size={15} />
        </motion.button>
      </div>

      <p
        className="text-zinc-700 text-xs"
        style={{ fontFamily: "'DM Mono', monospace" }}
      >
        No credit card required · Free tier includes 500 requests
      </p>
    </motion.div>
  );
}

// ─── Stats Bar ────────────────────────────────────────────────────────────────
function StatsBar({ projects }: { projects: Project[] }) {
  const live = projects.filter((p) => p.status === "live").length;
  const totalEndpoints = projects.reduce((a, p) => a + p.endpoints, 0);

  const stats = [
    {
      icon: Layers,
      label: "Total Projects",
      value: projects.length,
      color: "#a78bfa",
    },
    { icon: Globe, label: "Live", value: live, color: "#10b981" },
    {
      icon: Activity,
      label: "Total Endpoints",
      value: totalEndpoints,
      color: "#60a5fa",
    },
    { icon: Clock, label: "Avg. Build Time", value: "8.2s", color: "#f59e0b" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
      {stats.map((s, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: i * 0.07 }}
          className="flex items-center gap-3 p-4 rounded-xl"
          style={{
            background: "rgba(255,255,255,0.025)",
            border: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{
              background: `${s.color}15`,
              border: `1px solid ${s.color}25`,
            }}
          >
            <s.icon size={15} style={{ color: s.color }} />
          </div>
          <div>
            <p
              className="text-white font-bold text-lg leading-none"
              style={{ fontFamily: "'Syne', sans-serif" }}
            >
              {s.value}
            </p>
            <p
              className="text-zinc-600 text-xs mt-0.5"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              {s.label}
            </p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ─── New Project Toast ────────────────────────────────────────────────────────
function Toast({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 20, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 10, x: "-50%" }}
          className="fixed bottom-6 left-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl text-sm font-medium"
          style={{
            background: "#111113",
            border: "1px solid rgba(139,92,246,0.4)",
            color: "#a78bfa",
            boxShadow:
              "0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(139,92,246,0.1)",
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          <Sparkles size={15} className="text-violet-400" />
          Opening the Forge… ✨
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [activeNav, setActiveNav] = useState("dashboard");
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState(false);
  const [filter, setFilter] = useState<"all" | "live" | "draft" | "building">(
    "all",
  );

  const navigate = useNavigate();
  const queryClient = useQueryClient(); // For refreshing data
  const logout = useAuthStore((state) => state.logout); // Grab logout from Zustand


  // NEW: Fetch User Profile
  const { data: userProfile } = useQuery({
    queryKey: ['user-me'],
    queryFn: async () => {
      const res = await apiClient.get('/auth/me');
      return res.data.user;
    }
  });

  // Helper to format the email into a nice name (test@apiforge.com -> "Test")
  const rawEmail = userProfile?.email || "Developer";
  const userName = rawEmail.split('@')[0].charAt(0).toUpperCase() + rawEmail.split('@')[0].slice(1);
  const userInitials = userName.substring(0, 2).toUpperCase();

  const {
    data: realProjects,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["user-projects"],
    queryFn: async () => {
      const res = await apiClient.get("/mock/projects");
      return res.data.data.map((p: any) => ({
        id: p._id,
        name: p.name,
        description: "Generated by API Forge AI",
        endpoints: p.endpointCount || 0,
        status: "live",
        createdAt: new Date(p.createdAt).toLocaleDateString(),
        requests: "—",
        lang: "Express",
        starred: false,
      }));
    },
  });

  const handleNew = () => {
    setToast(true);
    setTimeout(() => {
      setToast(false);
      navigate("/forge");
    }, 1000);
  };

  // REAL DELETE LOGIC
  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this project? This cannot be undone.",
      )
    )
      return;
    try {
      await apiClient.delete(`/mock/projects/${id}`);
      // Tell React Query to instantly refresh the dashboard!
      queryClient.invalidateQueries({ queryKey: ["user-projects"] });
    } catch (err) {
      console.error(err);
      alert("Failed to delete project");
    }
  };

  // LOGOUT LOGIC
  const handleLogout = () => {
    logout(); // Clears token from state and localStorage
    navigate("/auth"); // Kicks back to login
  };

  // cmd+k shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // 3. Handle Loading State
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-950">
        <div className="flex flex-col items-center gap-4">
          {/* Fallback loader using an SVG to avoid importing new icons */}
          <svg
            className="animate-spin h-8 w-8 text-violet-500"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <span className="text-zinc-400 font-mono text-sm">
            Loading your Forge...
          </span>
        </div>
      </div>
    );
  }

  // 4. Determine which array to use (default to empty array if undefined)
  const projectsToDisplay = realProjects || [];
  const filtered =
    filter === "all"
      ? projectsToDisplay
      : projectsToDisplay.filter((p: any) => p.status === filter);

  return (
    <>
      <GlobalStyles />
      <div
        className="min-h-screen bg-zinc-950"
        style={{ fontFamily: "'DM Sans', sans-serif" }}
      >
        <Sidebar
          active={activeNav}
          setActive={setActiveNav}
          projects={projectsToDisplay}
          onLogout={handleLogout}
          navigate={navigate}
        />
        <TopBar 
          onNew={handleNew} 
          searchOpen={searchOpen} 
          setSearchOpen={setSearchOpen} 
          onLogout={handleLogout}
          userName={userName}          // <-- PASS THIS
          userInitials={userInitials}  // <-- PASS THIS
        />

        {/* Pass the real projects to the search modal */}
        <SearchModal
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          projects={projectsToDisplay}
        />
        <Toast show={toast} />

        {/* Main */}
        <main style={{ marginLeft: 250, paddingTop: 64, minHeight: "100vh" }}>
          <div className="px-8 py-8 max-w-7xl">
            {/* Page header */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-8"
            >
              <div className="flex items-end justify-between gap-4 flex-wrap">
                <div>
                  <h1
                    className="text-white text-3xl font-black tracking-tight mb-1"
                    style={{ fontFamily: "'Syne', sans-serif" }}
                  >
                    Dashboard
                  </h1>
                  <p className="text-zinc-500 text-sm">
                    Good morning. You have{" "}
                    <span className="text-violet-400 font-semibold">
                      {projectsToDisplay.length} live APIs
                    </span>{" "}
                    running.
                  </p>
                </div>

                {/* Filter pills */}
                <div
                  className="flex items-center gap-1.5 p-1 rounded-xl"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  {(["all", "live", "draft", "building"] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all duration-200 relative"
                      style={{
                        fontFamily: "'DM Mono', monospace",
                        color: filter === f ? "#fff" : "#52525b",
                        background:
                          filter === f
                            ? "rgba(124,58,237,0.35)"
                            : "transparent",
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Stats */}
            <StatsBar projects={projectsToDisplay} />

            {/* Grid or empty */}
            <AnimatePresence mode="wait">
              {filtered.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <EmptyState onNew={handleNew} />
                </motion.div>
              ) : (
                <motion.div
                  key="grid"
                  className="grid gap-4"
                  style={{
                    gridTemplateColumns:
                      "repeat(auto-fill, minmax(320px, 1fr))",
                  }}
                >
                  <AnimatePresence>
                    {filtered.map((p: any) => (
                      <ProjectCard
                        key={p.id}
                        project={p}
                        onDelete={handleDelete}
                      />
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </>
  );
}
