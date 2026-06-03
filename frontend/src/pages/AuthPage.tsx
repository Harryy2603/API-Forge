import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../api/axios";
import { useAuthStore } from "../store/authStore";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  Loader2,
  Eye,
  EyeOff,
  ArrowRight,
  Globe,
  Lock,
  Mail,
  User,
  Shield,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
type Tab = "signin" | "register";

interface FloatingInputProps {
  id: string;
  type?: string;
  label: string;
  icon: React.ElementType;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  showToggle?: boolean;
}

// ─── Animated Grid Background ─────────────────────────────────────────────────
function AnimatedLeftBG() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const COLS = 18;
    const ROWS = 24;

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const cellW = W / COLS;
      const cellH = H / ROWS;

      // Draw grid lines with wave distortion
      ctx.strokeStyle = "rgba(139,92,246,0.12)";
      ctx.lineWidth = 0.5;

      for (let col = 0; col <= COLS; col++) {
        ctx.beginPath();
        for (let row = 0; row <= ROWS; row++) {
          const x = col * cellW + Math.sin(row * 0.3 + t + col * 0.2) * 6;
          const y = row * cellH;
          if (row === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      for (let row = 0; row <= ROWS; row++) {
        ctx.beginPath();
        for (let col = 0; col <= COLS; col++) {
          const x = col * cellW;
          const y = row * cellH + Math.sin(col * 0.3 + t * 0.7 + row * 0.2) * 6;
          if (col === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Glowing nodes at intersections
      for (let col = 0; col <= COLS; col++) {
        for (let row = 0; row <= ROWS; row++) {
          const wave = Math.sin(col * 0.8 + row * 0.6 + t * 1.2);
          if (wave > 0.6) {
            const x = col * cellW + Math.sin(row * 0.3 + t + col * 0.2) * 6;
            const y =
              row * cellH + Math.sin(col * 0.3 + t * 0.7 + row * 0.2) * 6;
            const alpha = (wave - 0.6) * 2.5;
            const radius = 1.5 + (wave - 0.6) * 6;
            const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
            grad.addColorStop(0, `rgba(167,139,250,${alpha * 0.9})`);
            grad.addColorStop(0.5, `rgba(96,165,250,${alpha * 0.4})`);
            grad.addColorStop(1, "transparent");
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();
          }
        }
      }

      t += 0.008;
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ mixBlendMode: "screen" }}
    />
  );
}

// ─── Floating Label Input ─────────────────────────────────────────────────────
function FloatingInput({
  id,
  type = "text",
  label,
  icon: Icon,
  value,
  onChange,
  autoComplete,
  showToggle,
}: FloatingInputProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const isActive = focused || value.length > 0;
  const inputType = showToggle ? (revealed ? "text" : "password") : type;

  return (
    <div className="relative group">
      {/* Glow ring on focus */}
      <motion.div
        className="absolute -inset-px rounded-xl pointer-events-none"
        animate={{
          opacity: focused ? 1 : 0,
          boxShadow: focused
            ? "0 0 0 1px rgba(96,165,250,0.6), 0 0 16px rgba(96,165,250,0.15)"
            : "0 0 0 1px transparent",
        }}
        transition={{ duration: 0.2 }}
        style={{ borderRadius: "0.75rem" }}
      />

      {/* Input wrapper */}
      <div
        className="relative flex items-center rounded-xl border transition-colors duration-200 overflow-hidden"
        style={{
          background: "rgba(255,255,255,0.03)",
          borderColor: focused
            ? "rgba(96,165,250,0.5)"
            : "rgba(255,255,255,0.08)",
        }}
      >
        {/* Icon */}
        <div className="pl-4 pr-2 flex-shrink-0">
          <Icon
            size={15}
            className="transition-colors duration-200"
            style={{ color: focused ? "#60a5fa" : "#52525b" }}
          />
        </div>

        {/* Input + Floating label */}
        <div className="relative flex-1 h-14">
          <input
            id={id}
            type={inputType}
            value={value}
            autoComplete={autoComplete}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 w-full bg-transparent text-white text-sm pt-5 pb-1 pr-4 outline-none placeholder-transparent"
            style={{ fontFamily: "'DM Mono', monospace" }}
            placeholder={label}
          />
          <motion.label
            htmlFor={id}
            animate={
              isActive
                ? {
                    y: -10,
                    scale: 0.78,
                    color: focused ? "#60a5fa" : "#71717a",
                  }
                : { y: 0, scale: 1, color: "#52525b" }
            }
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 top-1/2 -translate-y-1/2 text-sm pointer-events-none origin-left font-medium"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            {label}
          </motion.label>
        </div>

        {/* Password toggle */}
        {showToggle && (
          <button
            type="button"
            onClick={() => setRevealed(!revealed)}
            className="pr-4 pl-2 flex-shrink-0 text-zinc-600 hover:text-zinc-300 transition-colors"
          >
            {revealed ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Strength Meter ────────────────────────────────────────────────────────────
function PasswordStrength({ password }: { password: string }) {
  const strength = Math.min(
    4,
    [
      password.length >= 8,
      /[A-Z]/.test(password),
      /[0-9]/.test(password),
      /[^A-Za-z0-9]/.test(password),
    ].filter(Boolean).length,
  );
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["", "#ef4444", "#f59e0b", "#3b82f6", "#10b981"];

  if (!password) return null;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="space-y-1.5 overflow-hidden"
    >
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((level) => (
          <motion.div
            key={level}
            className="h-0.5 flex-1 rounded-full"
            animate={{
              backgroundColor:
                level <= strength ? colors[strength] : "rgba(255,255,255,0.08)",
            }}
            transition={{ duration: 0.3, delay: level * 0.04 }}
          />
        ))}
      </div>
      <p
        className="text-xs font-medium"
        style={{ color: colors[strength], fontFamily: "'DM Mono', monospace" }}
      >
        {labels[strength]}
      </p>
    </motion.div>
  );
}

// ─── Social Button ────────────────────────────────────────────────────────────
function SocialButton({
  icon: Icon,
  label,
}: {
  icon: React.ElementType;
  label: string;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.02, borderColor: "rgba(255,255,255,0.2)" }}
      whileTap={{ scale: 0.98 }}
      className="flex-1 flex items-center justify-center gap-2.5 py-3 rounded-xl border border-white/[0.08] bg-white/[0.03] text-zinc-300 text-sm font-medium hover:bg-white/[0.06] hover:text-white transition-colors duration-200"
      style={{ fontFamily: "'DM Sans', sans-serif" }}
    >
      <Icon size={16} />
      {label}
    </motion.button>
  );
}

// ─── Left Panel ───────────────────────────────────────────────────────────────
function LeftPanel() {
  return (
    <div className="relative hidden lg:flex lg:w-1/2 flex-col items-start justify-between p-12 overflow-hidden">
      {/* Deep space base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, #030712 0%, #0a0520 40%, #050b1a 100%)",
        }}
      />

      {/* Radial bloom */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(ellipse 70% 60% at 30% 40%, rgba(109,40,217,0.18) 0%, transparent 65%),
            radial-gradient(ellipse 50% 40% at 70% 70%, rgba(37,99,235,0.12) 0%, transparent 60%)
          `,
        }}
      />

      {/* Animated grid */}
      <AnimatedLeftBG />

      {/* Vertical divider */}
      <div
        className="absolute right-0 top-0 bottom-0 w-px"
        style={{
          background:
            "linear-gradient(to bottom, transparent, rgba(139,92,246,0.2) 30%, rgba(96,165,250,0.15) 70%, transparent)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 w-full">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-3"
        >
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <Zap size={18} className="text-white" />
            </div>
            <div className="absolute inset-0 rounded-xl bg-violet-500/40 blur-lg -z-10" />
          </div>
          <span
            className="text-white text-xl font-black tracking-tight"
            style={{ fontFamily: "'Syne', sans-serif" }}
          >
            API Forge
          </span>
        </motion.div>
      </div>

      {/* Center: Feature highlights */}
      <div className="relative z-10 w-full space-y-5">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <p
            className="text-zinc-500 text-xs font-semibold tracking-widest uppercase mb-6"
            style={{ fontFamily: "'DM Mono', monospace" }}
          >
            Why developers choose Forge
          </p>
          {[
            {
              icon: Sparkles,
              text: "Generate complete APIs from plain English",
            },
            {
              icon: Shield,
              text: "Auth, validation & schemas auto-configured",
            },
            { icon: Zap, text: "Live mock server in under 10 seconds" },
            {
              icon: CheckCircle2,
              text: "Export to Express, Hono, Fastify & more",
            },
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.35 + i * 0.1 }}
              className="flex items-center gap-3 mb-4"
            >
              <div className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
                <item.icon size={13} className="text-violet-400" />
              </div>
              <span
                className="text-zinc-300 text-sm"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                {item.text}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Bottom: Quote */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.8 }}
        className="relative z-10 w-full"
      >
        <div
          className="p-6 rounded-2xl border border-white/[0.06]"
          style={{
            background: "rgba(255,255,255,0.02)",
            backdropFilter: "blur(12px)",
          }}
        >
          <div
            className="text-violet-400 text-3xl font-black leading-none mb-3"
            style={{ fontFamily: "'Syne', sans-serif" }}
          >
            "
          </div>
          <p
            className="text-zinc-300 text-sm leading-relaxed italic mb-4"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            API Forge changed how our team ships. What was a two-day process is
            now a ten-second prompt. It's genuinely magic.
          </p>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold">
              JK
            </div>
            <div>
              <p
                className="text-white text-xs font-semibold"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                Jamie Kim
              </p>
              <p
                className="text-zinc-600 text-xs"
                style={{ fontFamily: "'DM Mono', monospace" }}
              >
                Lead Eng @ Stripe
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Right Panel / Form ───────────────────────────────────────────────────────
function RightPanel() {
  const [tab, setTab] = useState<Tab>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const handleTabChange = (newTab: Tab) => {
    if (newTab === tab) return;
    setTab(newTab);
    setEmail("");
    setPassword("");
    setName("");
    setDone(false);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault(); // Prevents page reload if wrapped in a <form>
    if (loading || done) return;

    setLoading(true);
    setError(""); // Clear any previous errors

    try {
      // 1. Determine which Express route to hit based on the tab
      const endpoint = tab === "signin" ? "/auth/login" : "/auth/register";

      // 2. Call your actual backend (we ignore the 'name' state because our User schema only requires email/password)
      const response = await apiClient.post(endpoint, {
        email,
        password,
      });

      // 3. Success!
      if (response.data.token) {
        setDone(true);
        login(response.data.token); // Save to Zustand and LocalStorage

        // Give the success animation 500ms to play before redirecting
        setTimeout(() => {
          navigate("/dashboard");
        }, 500);
      }
    } catch (err: any) {
      // 4. Handle actual errors thrown by your backend
      console.error("Auth Error:", err);
      setError(
        err.response?.data?.error || "Authentication failed. Please try again.",
      );
      setDone(false);
    } finally {
      setLoading(false);
    }
  };

  const isValid =
    email.includes("@") &&
    password.length >= 6 &&
    (tab === "signin" || name.length >= 2);

  return (
    <div className="relative flex w-full lg:w-1/2 flex-col items-center justify-center px-6 py-16 min-h-screen overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-zinc-950" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 30%, rgba(37,99,235,0.06) 0%, transparent 70%)",
        }}
      />

      {/* Mobile logo */}
      <div className="lg:hidden flex items-center gap-2.5 mb-10 relative z-10">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
          <Zap size={15} className="text-white" />
        </div>
        <span
          className="text-white font-black text-lg"
          style={{ fontFamily: "'Syne', sans-serif" }}
        >
          API Forge
        </span>
      </div>

      {/* Form card */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Card */}
        <div
          className="relative rounded-2xl border border-white/[0.08] overflow-hidden"
          style={{
            background: "rgba(9,9,11,0.8)",
            backdropFilter: "blur(24px)",
            boxShadow:
              "0 24px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
          }}
        >
          {/* Top accent line */}
          <div
            className="absolute top-0 inset-x-0 h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(139,92,246,0.6) 40%, rgba(96,165,250,0.6) 60%, transparent)",
            }}
          />

          <div className="p-8">
            {/* Tab switcher */}
            <div
              className="relative flex mb-8 p-1 rounded-xl"
              style={{ background: "rgba(255,255,255,0.04)" }}
            >
              {/* Slider */}
              <motion.div
                className="absolute top-1 bottom-1 rounded-lg"
                animate={{
                  left: tab === "signin" ? "4px" : "calc(50% + 2px)",
                  width: "calc(50% - 6px)",
                }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  background:
                    "linear-gradient(135deg, rgba(124,58,237,0.5), rgba(37,99,235,0.5))",
                  boxShadow: "0 0 12px rgba(124,58,237,0.2)",
                  border: "1px solid rgba(139,92,246,0.3)",
                }}
              />
              {(["signin", "register"] as Tab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => handleTabChange(t)}
                  className="relative z-10 flex-1 py-2.5 text-sm font-semibold transition-colors duration-200 rounded-lg"
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    color: tab === t ? "#ffffff" : "#52525b",
                  }}
                >
                  {t === "signin" ? "Sign In" : "Create Account"}
                </button>
              ))}
            </div>

            {/* Form content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="space-y-4"
              >
                {/* Header */}
                <div className="mb-6">
                  <h1
                    className="text-white text-2xl font-black tracking-tight mb-1"
                    style={{ fontFamily: "'Syne', sans-serif" }}
                  >
                    {tab === "signin" ? "Welcome back." : "Join the forge."}
                  </h1>
                  <p
                    className="text-zinc-500 text-sm"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    {tab === "signin"
                      ? "Sign in to your workspace."
                      : "Create your account in seconds."}
                  </p>
                </div>

                {/* Social auth */}
                <div className="flex gap-3">
                  {/* <SocialButton icon={Github} label="Github" /> */}
                  <SocialButton icon={Globe} label="Globe" />
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-white/[0.06]" />
                  <span
                    className="text-zinc-600 text-xs font-medium"
                    style={{ fontFamily: "'DM Mono', monospace" }}
                  >
                    or continue with email
                  </span>
                  <div className="flex-1 h-px bg-white/[0.06]" />
                </div>

                {/* Fields */}
                {tab === "register" && (
                  <FloatingInput
                    id="name"
                    label="Full Name"
                    icon={User}
                    value={name}
                    onChange={setName}
                    autoComplete="name"
                  />
                )}

                <FloatingInput
                  id="email"
                  type="email"
                  label="Email Address"
                  icon={Mail}
                  value={email}
                  onChange={setEmail}
                  autoComplete="email"
                />

                <div className="space-y-2">
                  <FloatingInput
                    id="password"
                    label="Password"
                    icon={Lock}
                    value={password}
                    onChange={setPassword}
                    autoComplete={
                      tab === "signin" ? "current-password" : "new-password"
                    }
                    showToggle
                  />
                  {tab === "register" && (
                    <AnimatePresence>
                      {password && <PasswordStrength password={password} />}
                    </AnimatePresence>
                  )}
                </div>

                {/* Forgot password */}
                {tab === "signin" && (
                  <div className="flex justify-end">
                    <a
                      href="#"
                      className="text-xs text-zinc-500 hover:text-blue-400 transition-colors"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      Forgot password?
                    </a>
                  </div>
                )}

                {/* Submit button */}
                <motion.button
                  onClick={handleSubmit}
                  disabled={loading || !isValid || done}
                  whileHover={
                    isValid && !loading && !done ? { scale: 1.01 } : {}
                  }
                  whileTap={isValid && !loading && !done ? { scale: 0.99 } : {}}
                  className="relative w-full py-3.5 rounded-xl font-bold text-sm overflow-hidden transition-all duration-300 disabled:cursor-not-allowed"
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    background: done
                      ? "linear-gradient(135deg, #059669, #065f46)"
                      : isValid && !loading
                        ? "linear-gradient(135deg, #7c3aed, #2563eb)"
                        : "rgba(255,255,255,0.05)",
                    color: isValid || done ? "#ffffff" : "#3f3f46",
                    boxShadow:
                      isValid && !loading && !done
                        ? "0 0 20px rgba(124,58,237,0.3), 0 4px 12px rgba(0,0,0,0.3)"
                        : "none",
                  }}
                >
                  {/* Shimmer overlay on hover */}
                  {isValid && !loading && !done && (
                    <motion.div
                      className="absolute inset-0 opacity-0 hover:opacity-100"
                      style={{
                        background:
                          "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)",
                      }}
                    />
                  )}

                  <AnimatePresence mode="wait">
                    {loading ? (
                      <motion.span
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-center gap-2.5"
                      >
                        <Loader2 size={16} className="animate-spin" />
                        <span>
                          {tab === "signin"
                            ? "Signing in..."
                            : "Creating account..."}
                        </span>
                      </motion.span>
                    ) : done ? (
                      <motion.span
                        key="done"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-center gap-2.5"
                      >
                        <CheckCircle2 size={16} />
                        <span>
                          {tab === "signin"
                            ? "Welcome back!"
                            : "Account created!"}
                        </span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="idle"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-center gap-2"
                      >
                        <span>
                          {tab === "signin" ? "Sign In" : "Create Account"}
                        </span>
                        <ArrowRight size={15} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>

                {/* Terms for register */}
                {tab === "register" && (
                  <p
                    className="text-center text-zinc-600 text-xs leading-relaxed"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    By creating an account, you agree to our{" "}
                    <a
                      href="#"
                      className="text-zinc-400 hover:text-white transition-colors underline underline-offset-2"
                    >
                      Terms
                    </a>{" "}
                    and{" "}
                    <a
                      href="#"
                      className="text-zinc-400 hover:text-white transition-colors underline underline-offset-2"
                    >
                      Privacy Policy
                    </a>
                    .
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Below card */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center text-zinc-600 text-xs mt-6"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          {tab === "signin" ? (
            <>
              Don't have an account?{" "}
              <button
                onClick={() => handleTabChange("register")}
                className="text-violet-400 hover:text-violet-300 transition-colors font-medium"
              >
                Create one free
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                onClick={() => handleTabChange("signin")}
                className="text-violet-400 hover:text-violet-300 transition-colors font-medium"
              >
                Sign in
              </button>
            </>
          )}
        </motion.p>
      </motion.div>
    </div>
  );
}

// ─── Global Styles ─────────────────────────────────────────────────────────────
function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800;900&family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
      * { box-sizing: border-box; }
      body { margin: 0; background: #09090b; }
      ::-webkit-scrollbar { width: 5px; }
      ::-webkit-scrollbar-track { background: #09090b; }
      ::-webkit-scrollbar-thumb { background: #27272a; border-radius: 3px; }
    `}</style>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function AuthPage() {
  return (
    <>
      <GlobalStyles />
      <div className="flex min-h-screen bg-zinc-950 overflow-hidden">
        <LeftPanel />
        <RightPanel />
      </div>
    </>
  );
}
