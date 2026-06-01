import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useInView, AnimatePresence } from "framer-motion";
import {
  Zap, Terminal, Globe, Shield, Code2, Layers, ArrowRight,
  ChevronRight, Play, Star, GitBranch, Cpu, Database, Lock,
  BarChart3, Sparkles, Check, Menu, X
} from "lucide-react";

// ─── Utility ────────────────────────────────────────────────────────────────
const cn = (...classes: (string | boolean | undefined)[]) =>
  classes.filter(Boolean).join(" ");

// ─── Types ───────────────────────────────────────────────────────────────────
interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  direction?: "up" | "left" | "right" | "none";
}

// ─── Animation Helpers ───────────────────────────────────────────────────────
function FadeIn({ children, delay = 0, className = "", direction = "up" }: FadeInProps) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const variants = {
    hidden: {
      opacity: 0,
      y: direction === "up" ? 32 : 0,
      x: direction === "left" ? -32 : direction === "right" ? 32 : 0,
    },
    visible: { opacity: 1, y: 0, x: 0 },
  };
  return (
    <motion.div
      ref={ref}
      variants={variants}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ─── Demo Terminal ────────────────────────────────────────────────────────────
const demoLines = [
  { type: "prompt", text: '> "Generate a REST API for a blog platform with auth"' },
  { type: "thinking", text: "⠋ Analyzing schema requirements..." },
  { type: "output", text: "✓ Routes generated: 14" },
  { type: "output", text: "✓ Auth middleware: JWT + refresh tokens" },
  { type: "output", text: "✓ Validation schemas: Zod v3" },
  { type: "code", text: 'POST /api/auth/login → { token, user }' },
  { type: "code", text: 'GET  /api/posts     → { posts[], meta }' },
  { type: "code", text: 'POST /api/posts     → { id, slug, ... }' },
  { type: "success", text: "🚀 Mock server live at localhost:4000" },
];

function TerminalDemo() {
  const [visibleLines, setVisibleLines] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setVisibleLines(i);
      if (i >= demoLines.length) clearInterval(interval);
    }, 420);
    return () => clearInterval(interval);
  }, [inView]);

  const lineColor = (type: string) => {
    switch (type) {
      case "prompt": return "text-violet-300 font-semibold";
      case "thinking": return "text-amber-400/80 italic";
      case "output": return "text-emerald-400";
      case "code": return "text-sky-300 font-mono text-sm";
      case "success": return "text-emerald-300 font-bold";
      default: return "text-zinc-300";
    }
  };

  return (
    <div
      ref={ref}
      className="relative w-full max-w-2xl mx-auto"
      style={{ perspective: "1200px" }}
    >
      {/* Glow behind terminal */}
      <div className="absolute inset-0 rounded-2xl bg-violet-600/20 blur-3xl scale-110 pointer-events-none" />

      <motion.div
        initial={{ rotateX: 12, rotateY: -8, opacity: 0, y: 40 }}
        whileInView={{ rotateX: 6, rotateY: -4, opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        viewport={{ once: true }}
        className="relative rounded-2xl overflow-hidden border border-white/10"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Terminal chrome */}
        <div className="flex items-center gap-2 px-4 py-3 bg-zinc-900/90 border-b border-white/10 backdrop-blur-xl">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/80" />
            <div className="w-3 h-3 rounded-full bg-amber-400/80" />
            <div className="w-3 h-3 rounded-full bg-emerald-400/80" />
          </div>
          <span className="text-zinc-500 text-xs font-mono ml-2">api-forge — terminal</span>
          <div className="ml-auto flex items-center gap-1.5">
            <Terminal size={12} className="text-zinc-600" />
            <span className="text-zinc-600 text-xs font-mono">bash</span>
          </div>
        </div>

        {/* Terminal body */}
        <div className="bg-zinc-950/95 backdrop-blur-xl p-6 font-mono text-sm min-h-[320px]">
          <AnimatePresence>
            {demoLines.slice(0, visibleLines).map((line, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                className={cn("mb-2 leading-relaxed", lineColor(line.type))}
              >
                {line.text}
              </motion.div>
            ))}
          </AnimatePresence>
          {visibleLines < demoLines.length && (
            <motion.span
              animate={{ opacity: [1, 0] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="inline-block w-2 h-4 bg-violet-400 ml-1"
            />
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ─── Floating Orb Background ─────────────────────────────────────────────────
function HeroBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Deep base */}
      <div className="absolute inset-0 bg-zinc-950" />

      {/* Radial mesh */}
      <div className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 80% 60% at 50% -10%, rgba(109,40,217,0.35) 0%, transparent 70%),
            radial-gradient(ellipse 50% 40% at 80% 20%, rgba(59,130,246,0.2) 0%, transparent 60%),
            radial-gradient(ellipse 40% 30% at 20% 60%, rgba(139,92,246,0.15) 0%, transparent 55%)
          `
        }}
      />

      {/* Grid overlay */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)
          `,
          backgroundSize: "72px 72px"
        }}
      />

      {/* Floating blobs */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.15, 0.25, 0.15] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-violet-600/20 blur-[100px]"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.18, 0.1] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute top-1/3 right-1/4 w-80 h-80 rounded-full bg-blue-600/15 blur-[80px]"
      />
    </div>
  );
}

// ─── Navbar ──────────────────────────────────────────────────────────────────
function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-500",
        scrolled
          ? "bg-zinc-950/80 backdrop-blur-xl border-b border-white/[0.06] shadow-2xl shadow-black/40"
          : "bg-transparent"
      )}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <Zap size={16} className="text-white" />
            </div>
            <div className="absolute inset-0 rounded-lg bg-violet-500/40 blur-md -z-10" />
          </div>
          <span className="text-white font-bold text-lg tracking-tight" style={{ fontFamily: "'Syne', sans-serif" }}>
            API Forge
          </span>
        </div>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8">
          {["Docs", "Features", "Pricing", "Blog"].map((item) => (
            <a
              key={item}
              href="#"
              className="text-zinc-400 hover:text-white text-sm font-medium transition-colors duration-200"
            >
              {item}
            </a>
          ))}
        </nav>

        {/* CTA */}
        <div className="hidden md:flex items-center gap-3">
          <a href="#" className="text-zinc-400 hover:text-white text-sm font-medium transition-colors">
            Sign in
          </a>
          <a
            href="#"
            className="relative px-4 py-1.5 rounded-lg text-sm font-semibold text-white overflow-hidden group"
            style={{
              background: "linear-gradient(135deg, #7c3aed, #2563eb)",
            }}
          >
            <span className="relative z-10">Get Started</span>
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>
        </div>

        {/* Mobile toggle */}
        <button
          className="md:hidden text-zinc-400 hover:text-white"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-zinc-950/95 backdrop-blur-xl border-b border-white/[0.06]"
          >
            <div className="px-6 py-4 flex flex-col gap-4">
              {["Docs", "Features", "Pricing", "Blog"].map((item) => (
                <a key={item} href="#" className="text-zinc-300 text-sm font-medium">
                  {item}
                </a>
              ))}
              <a href="#" className="text-violet-400 text-sm font-semibold">Get Started →</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function Hero() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-20 pb-32 overflow-hidden">
      <HeroBackground />

      <div className="relative z-10 max-w-5xl mx-auto">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 backdrop-blur-sm mb-8"
        >
          <Sparkles size={13} className="text-violet-400" />
          <span className="text-violet-300 text-xs font-medium tracking-wide uppercase">
            Powered by GPT-4o + Claude 3.5
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="text-6xl md:text-8xl font-black text-white leading-[0.95] tracking-tighter mb-6"
          style={{ fontFamily: "'Syne', sans-serif" }}
        >
          Build APIs at
          <br />
          <span
            className="inline-block"
            style={{
              background: "linear-gradient(135deg, #a78bfa, #60a5fa, #a78bfa)",
              backgroundSize: "200% auto",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              animation: "shimmer 4s linear infinite",
            }}
          >
            the speed of thought.
          </span>
        </motion.h1>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="text-zinc-400 text-xl md:text-2xl max-w-2xl mx-auto leading-relaxed mb-12 font-light"
        >
          Describe your API in plain English. API Forge generates production-ready
          routes, validation schemas, and live mock servers in seconds.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          {/* Primary - breathing glow */}
          <motion.a
            href="#"
            animate={{
              boxShadow: [
                "0 0 20px rgba(124,58,237,0.4), 0 0 40px rgba(124,58,237,0.1)",
                "0 0 32px rgba(124,58,237,0.7), 0 0 60px rgba(124,58,237,0.25)",
                "0 0 20px rgba(124,58,237,0.4), 0 0 40px rgba(124,58,237,0.1)",
              ],
            }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            className="relative group flex items-center gap-2 px-8 py-4 rounded-xl text-white font-bold text-base overflow-hidden"
            style={{ background: "linear-gradient(135deg, #7c3aed, #2563eb)" }}
          >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              style={{ background: "linear-gradient(135deg, #6d28d9, #1d4ed8)" }} />
            <Zap size={16} className="relative z-10" />
            <span className="relative z-10">Start Building</span>
            <ArrowRight size={16} className="relative z-10 group-hover:translate-x-1 transition-transform" />
          </motion.a>

          {/* Secondary */}
          <a
            href="#"
            className="flex items-center gap-2.5 px-8 py-4 rounded-xl text-zinc-300 font-semibold text-base border border-white/10 hover:border-white/25 hover:text-white transition-all duration-200 backdrop-blur-sm bg-white/[0.03] hover:bg-white/[0.06]"
          >
            <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center">
              <Play size={11} className="text-white ml-0.5" />
            </div>
            Watch Demo
          </a>
        </motion.div>

        {/* Social proof */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.9 }}
          className="mt-16 flex flex-col items-center gap-3"
        >
          <div className="flex -space-x-2">
            {["bg-violet-500", "bg-blue-500", "bg-emerald-500", "bg-amber-500", "bg-pink-500"].map((c, i) => (
              <div key={i} className={`w-8 h-8 rounded-full ${c} border-2 border-zinc-950 flex items-center justify-center text-white text-xs font-bold`}>
                {String.fromCharCode(65 + i)}
              </div>
            ))}
          </div>
          <p className="text-zinc-500 text-sm">
            <span className="text-zinc-300 font-semibold">2,400+</span> developers building with API Forge
          </p>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <span className="text-zinc-600 text-xs tracking-widest uppercase">Scroll</span>
        <div className="w-px h-8 bg-gradient-to-b from-zinc-600 to-transparent" />
      </motion.div>
    </section>
  );
}

// ─── How It Works ─────────────────────────────────────────────────────────────
const steps = [
  {
    icon: Terminal,
    number: "01",
    title: "Describe",
    desc: "Write your API requirements in plain English. Tell Forge what endpoints, data shapes, and auth rules you need.",
    accent: "from-violet-500 to-violet-700",
    glow: "rgba(139,92,246,0.3)",
  },
  {
    icon: Cpu,
    number: "02",
    title: "Generate",
    desc: "Our AI engine analyzes your prompt and produces typed schemas, route handlers, and validation logic instantly.",
    accent: "from-blue-500 to-blue-700",
    glow: "rgba(59,130,246,0.3)",
  },
  {
    icon: Globe,
    number: "03",
    title: "Deploy",
    desc: "Export to Express, Fastify, or Hono. Or launch a live mock server instantly your frontend won't wait.",
    accent: "from-emerald-500 to-emerald-700",
    glow: "rgba(16,185,129,0.3)",
  },
];

function HowItWorks() {
  return (
    <section className="py-32 px-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-zinc-950" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="relative z-10 max-w-7xl mx-auto">
        <FadeIn className="text-center mb-20">
          <p className="text-violet-400 text-sm font-semibold tracking-widest uppercase mb-4">Process</p>
          <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight" style={{ fontFamily: "'Syne', sans-serif" }}>
            From idea to API<br />in three steps.
          </h2>
        </FadeIn>

        <div className="grid md:grid-cols-3 gap-6">
          {steps.map((step, i) => (
            <FadeIn key={i} delay={i * 0.12}>
              <motion.div
                whileHover={{ y: -8, scale: 1.02 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="relative group p-8 rounded-2xl border border-white/[0.08] bg-white/[0.02] backdrop-blur-sm overflow-hidden cursor-default"
                style={{
                  boxShadow: `0 0 0 0 ${step.glow}`,
                }}
              >
                {/* Hover border glow */}
                <motion.div
                  className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{ boxShadow: `inset 0 0 0 1px ${step.glow}` }}
                />

                {/* Number */}
                <div className="text-zinc-800 text-6xl font-black absolute top-6 right-6 leading-none select-none"
                  style={{ fontFamily: "'Syne', sans-serif" }}>
                  {step.number}
                </div>

                {/* Icon */}
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${step.accent} flex items-center justify-center mb-6 relative`}>
                  <step.icon size={22} className="text-white" />
                  <div className="absolute inset-0 rounded-xl opacity-40 blur-md -z-10"
                    style={{ background: `${step.glow}` }} />
                </div>

                <h3 className="text-white text-2xl font-bold mb-3" style={{ fontFamily: "'Syne', sans-serif" }}>
                  {step.title}
                </h3>
                <p className="text-zinc-400 leading-relaxed text-sm">{step.desc}</p>

                {/* Bottom connector */}
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 -right-3 z-20">
                    <ChevronRight size={20} className="text-zinc-700" />
                  </div>
                )}
              </motion.div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Demo Section ─────────────────────────────────────────────────────────────
function DemoSection() {
  return (
    <section className="py-32 px-6 relative overflow-hidden">
      <div className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(109,40,217,0.08) 0%, transparent 70%)"
        }}
      />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/20 to-transparent" />

      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <FadeIn direction="left">
            <p className="text-violet-400 text-sm font-semibold tracking-widest uppercase mb-4">Live Demo</p>
            <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight mb-6"
              style={{ fontFamily: "'Syne', sans-serif" }}>
              Watch your API
              <br />
              <span className="text-zinc-500">come to life.</span>
            </h2>
            <p className="text-zinc-400 text-lg leading-relaxed mb-8">
              Type in plain English — API Forge reasons about your data model, infers
              relationships, and emits battle-tested code your team can ship immediately.
            </p>
            <div className="space-y-4">
              {[
                "Zero-config mock server with live reload",
                "TypeScript types exported automatically",
                "OpenAPI 3.1 spec generated on save",
              ].map((feat, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-violet-500/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0">
                    <Check size={11} className="text-violet-400" />
                  </div>
                  <span className="text-zinc-300 text-sm">{feat}</span>
                </div>
              ))}
            </div>
          </FadeIn>

          <FadeIn direction="right" delay={0.15}>
            <TerminalDemo />
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

// ─── Features Grid ────────────────────────────────────────────────────────────
const features = [
  {
    icon: GitBranch,
    title: "Dynamic Routing",
    desc: "Nested resources, query parameters, and path variables — all generated from natural language descriptions.",
    tag: "Routing",
  },
  {
    icon: Layers,
    title: "AI Schemas",
    desc: "Zod, Joi, or Yup. Pick your validator. Our AI models generate typed schemas that enforce your business rules.",
    tag: "Validation",
  },
  {
    icon: Database,
    title: "Mock Servers",
    desc: "Instant HTTP servers with realistic fixture data. Unblock your frontend team on day one.",
    tag: "Testing",
  },
  {
    icon: Lock,
    title: "Auth Built-in",
    desc: "JWT, OAuth2, API keys — describe your auth model and Forge wires it up across all your routes automatically.",
    tag: "Security",
  },
  {
    icon: BarChart3,
    title: "Request Analytics",
    desc: "Track latency, error rates, and usage patterns in the built-in dashboard. No extra setup needed.",
    tag: "Observability",
  },
  {
    icon: Code2,
    title: "Framework Export",
    desc: "Export clean, idiomatic code for Express, Fastify, Hono, or NestJS. Or deploy to Forge Cloud in one click.",
    tag: "Deploy",
  },
];

function Features() {
  return (
    <section className="py-32 px-6 relative overflow-hidden bg-zinc-950">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/8 to-transparent" />

      <div className="relative z-10 max-w-7xl mx-auto">
        <FadeIn className="text-center mb-20">
          <p className="text-blue-400 text-sm font-semibold tracking-widest uppercase mb-4">Capabilities</p>
          <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight" style={{ fontFamily: "'Syne', sans-serif" }}>
            Everything you need.
            <br />
            <span className="text-zinc-500">Nothing you don't.</span>
          </h2>
        </FadeIn>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feat, i) => (
            <FadeIn key={i} delay={i * 0.06}>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.25 }}
                className="group relative p-7 rounded-2xl border border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.04] hover:border-white/[0.12] transition-all duration-300 cursor-default"
              >
                <div className="flex items-start justify-between mb-5">
                  <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-white/[0.08] flex items-center justify-center group-hover:border-violet-500/30 transition-colors duration-300">
                    <feat.icon size={18} className="text-zinc-400 group-hover:text-violet-400 transition-colors duration-300" />
                  </div>
                  <span className="text-xs font-mono text-zinc-600 bg-zinc-900 border border-white/[0.06] px-2 py-0.5 rounded-full">
                    {feat.tag}
                  </span>
                </div>
                <h3 className="text-white font-bold text-lg mb-2" style={{ fontFamily: "'Syne', sans-serif" }}>
                  {feat.title}
                </h3>
                <p className="text-zinc-500 text-sm leading-relaxed">{feat.desc}</p>
              </motion.div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Stats ────────────────────────────────────────────────────────────────────
const stats = [
  { value: "10M+", label: "API Requests Served", sub: "this month alone" },
  { value: "94%", label: "Developer Satisfaction", sub: "across 2,400+ users" },
  { value: "8.2s", label: "Avg. Time to First API", sub: "from blank prompt" },
  { value: "340K+", label: "Routes Generated", sub: "and counting" },
];

function Stats() {
  return (
    <section className="py-32 px-6 relative overflow-hidden">
      <div className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(37,99,235,0.06) 0%, transparent 70%)"
        }}
      />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />

      <div className="relative z-10 max-w-7xl mx-auto">
        <FadeIn className="text-center mb-16">
          <p className="text-blue-400 text-sm font-semibold tracking-widest uppercase mb-4">By the Numbers</p>
          <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight" style={{ fontFamily: "'Syne', sans-serif" }}>
            Developers trust Forge
            <br />
            <span className="text-zinc-500">at every scale.</span>
          </h2>
        </FadeIn>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <FadeIn key={i} delay={i * 0.08}>
              <motion.div
                whileHover={{ scale: 1.03 }}
                transition={{ duration: 0.25 }}
                className="relative p-8 rounded-2xl border border-white/[0.07] bg-white/[0.025] text-center overflow-hidden group"
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="text-5xl font-black text-white mb-1 tracking-tight"
                  style={{
                    fontFamily: "'Syne', sans-serif",
                    background: "linear-gradient(135deg, #fff, #a78bfa)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}>
                  {stat.value}
                </div>
                <div className="text-zinc-300 font-semibold text-sm mb-1">{stat.label}</div>
                <div className="text-zinc-600 text-xs">{stat.sub}</div>
              </motion.div>
            </FadeIn>
          ))}
        </div>

        {/* Testimonial */}
        <FadeIn delay={0.3} className="mt-16">
          <div className="relative p-8 md:p-12 rounded-2xl border border-white/[0.07] bg-white/[0.02] text-center max-w-3xl mx-auto overflow-hidden">
            <div className="flex justify-center gap-1 mb-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={16} className="text-amber-400 fill-amber-400" />
              ))}
            </div>
            <blockquote className="text-zinc-200 text-xl md:text-2xl font-light leading-relaxed mb-6">
              "API Forge cut our backend scaffolding time by{" "}
              <span className="text-white font-semibold">80%</span>. What used to take
              a full sprint now takes an afternoon."
            </blockquote>
            <div className="flex items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center text-white font-bold">
                S
              </div>
              <div className="text-left">
                <div className="text-white font-semibold text-sm">Sarah Chen</div>
                <div className="text-zinc-500 text-xs">Staff Engineer @ Vercel</div>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

// ─── Final CTA ────────────────────────────────────────────────────────────────
function FinalCTA() {
  return (
    <section className="py-32 px-6 relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/8 to-transparent" />

      {/* Dramatic background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-zinc-950" />
        <motion.div
          animate={{
            opacity: [0.3, 0.5, 0.3],
            scale: [1, 1.1, 1],
          }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0"
          style={{
            background: "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(109,40,217,0.2) 0%, transparent 70%)"
          }}
        />
        <div className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize: "48px 48px"
          }}
        />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto text-center">
        <FadeIn>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 mb-8">
            <div className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
            <span className="text-violet-300 text-xs font-medium">Free tier available — no credit card</span>
          </div>

          <h2 className="text-5xl md:text-7xl font-black text-white tracking-tighter leading-tight mb-6"
            style={{ fontFamily: "'Syne', sans-serif" }}>
            Start building your
            <br />
            <span
              style={{
                background: "linear-gradient(135deg, #a78bfa, #60a5fa)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              next great API.
            </span>
          </h2>

          <p className="text-zinc-400 text-xl mb-12 max-w-xl mx-auto leading-relaxed">
            Join thousands of developers shipping faster. Your first 500 requests are free.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <motion.a
              href="#"
              animate={{
                boxShadow: [
                  "0 0 24px rgba(124,58,237,0.5), 0 0 50px rgba(124,58,237,0.15)",
                  "0 0 40px rgba(124,58,237,0.8), 0 0 80px rgba(124,58,237,0.3)",
                  "0 0 24px rgba(124,58,237,0.5), 0 0 50px rgba(124,58,237,0.15)",
                ],
              }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
              className="group flex items-center gap-2 px-10 py-4 rounded-xl text-white font-bold text-lg relative overflow-hidden"
              style={{ background: "linear-gradient(135deg, #7c3aed, #2563eb)" }}
            >
              <span>Create free account</span>
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </motion.a>

            <a
              href="#"
              className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors font-medium"
            >
              <Code2 size={16} />
              Read the docs
            </a>
          </div>

          <p className="text-zinc-600 text-sm mt-8">
            No setup. No config. Just describe and build.
          </p>
        </FadeIn>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="py-12 px-6 border-t border-white/[0.06] bg-zinc-950">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <Zap size={14} className="text-white" />
            </div>
            <span className="text-white font-bold" style={{ fontFamily: "'Syne', sans-serif" }}>
              API Forge
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-zinc-500 text-sm">
            {["Privacy", "Terms", "Docs", "Blog", "Status", "GitHub"].map(item => (
              <a key={item} href="#" className="hover:text-zinc-300 transition-colors">{item}</a>
            ))}
          </div>
          <p className="text-zinc-600 text-xs">
            © 2025 API Forge, Inc.
          </p>
        </div>
      </div>
    </footer>
  );
}

// ─── Google Fonts + Shimmer ───────────────────────────────────────────────────
function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800;900&display=swap');

      * { box-sizing: border-box; }
      html { scroll-behavior: smooth; }
      body { margin: 0; background: #09090b; overflow-x: hidden; }

      @keyframes shimmer {
        0% { background-position: 0% center; }
        100% { background-position: 200% center; }
      }

      ::-webkit-scrollbar { width: 6px; }
      ::-webkit-scrollbar-track { background: #09090b; }
      ::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 3px; }
      ::-webkit-scrollbar-thumb:hover { background: #52525b; }
    `}</style>
  );
}

// ─── Root Component ───────────────────────────────────────────────────────────
export default function LandingPage() {
  return (
    <>
      <GlobalStyles />
      <div className="min-h-screen bg-zinc-950 text-white">
        <Navbar />
        <main>
          <Hero />
          <HowItWorks />
          <DemoSection />
          <Features />
          <Stats />
          <FinalCTA />
        </main>
        <Footer />
      </div>
    </>
  );
}