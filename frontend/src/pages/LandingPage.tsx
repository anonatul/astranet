import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { useRef, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Shield, Database, Bug, Zap, Activity,
  Target, Crosshair, Eye, FileSearch,
  ChevronRight, Play
} from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.7, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 50 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function TerminalScan() {
  const [lines, setLines] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    let i = 0;
    const timer = setInterval(() => {
      i++;
      setLines(i);
      if (i >= 18) clearInterval(timer);
    }, 120);
    return () => clearInterval(timer);
  }, [inView]);

  const terminalLines = [
    { text: '$ astranet scan https://target.internal', className: 'text-accent' },
    { text: '▲ Initializing scanner...', className: 'text-ink-faint' },
    { text: '▲ Target: https://target.internal', className: 'text-ink-faint' },
    { text: '▲ Depth: 2 | Threads: 5', className: 'text-ink-faint' },
    { text: '', className: '' },
    { text: '[▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓] 18%', className: 'text-accent' },
    { text: '→ Crawling: /login', className: 'text-ink-muted' },
    { text: '→ Crawling: /dashboard', className: 'text-ink-muted' },
    { text: '→ Crawling: /api/users', className: 'text-ink-muted' },
    { text: '', className: '' },
    { text: '[▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓] 42%', className: 'text-accent' },
    { text: '⚠ SQL Injection detected', className: 'text-red-400' },
    { text: '   /login - param: user', className: 'text-ink-faint' },
    { text: '   Confidence: 94%', className: 'text-ink-faint' },
    { text: '', className: '' },
    { text: '[▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓] 67%', className: 'text-accent' },
    { text: '⚠ XSS Reflected detected', className: 'text-orange-400' },
    { text: '   /search - param: q', className: 'text-ink-faint' },
    { text: '', className: '' },
    { text: 'Scan complete: 4 vulns found', className: 'text-green-400 font-bold' },
  ];

  return (
    <div ref={ref} className="font-mono text-[11px] leading-6 text-left">
      {terminalLines.slice(0, Math.min(lines, terminalLines.length)).map((line, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.15 }}
          className={line.className}
        >
          {line.text}
        </motion.div>
      ))}
      {lines < terminalLines.length && (
        <span className="inline-block w-2 h-3 bg-accent animate-pulse ml-0.5 align-middle" />
      )}
    </div>
  );
}

const SCAN_EFFECTS = [
  { icon: Database, label: 'SQLi', color: 'bg-red-500', count: '47' },
  { icon: Bug, label: 'XSS', color: 'bg-orange-500', count: '23' },
  { icon: Lock, label: 'CSRF', color: 'bg-yellow-500', count: '12' },
  { icon: Eye, label: 'Headers', color: 'bg-green-500', count: '8' },
];

const FEATURES = [
  {
    icon: Crosshair,
    title: 'Smart Crawling',
    desc: 'Multi-threaded JavaScript-aware crawler that maps your entire application structure.',
    stat: '24K+', statLabel: 'pages/hour'
  },
  {
    icon: Bug,
    title: 'Payload Engine',
    desc: 'Customizable test vectors with encoding-aware detection logic.',
    stat: '500+', statLabel: 'vectors'
  },
  {
    icon: Activity,
    title: 'Live Intel',
    desc: 'Real-time WebSocket stream shows findings as they happen.',
    stat: '0ms', statLabel: 'delay'
  },
  {
    icon: FileSearch,
    title: 'Auto Reports',
    desc: 'PDF/HTML export with CVSS scoring and remediation guides.',
    stat: 'GDPR', statLabel: 'compliant'
  },
];

const COMPLIANCE = [
  'OWASP Top 10', 'CWE-100', 'CVSS v3.1', 'SOC 2'
];

export default function LandingPage() {
  const { token } = useAuth();

  return (
    <div className="min-h-screen bg-cream overflow-x-hidden font-sans">

      {/* ═══════════ NAV ═══════════ */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-0 left-0 right-0 z-50 bg-cream/85 backdrop-blur-xl border-b border-cream-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 sm:gap-3 group">
            <div className="w-8 sm:w-9 h-8 sm:h-9 bg-ink rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform duration-300 shadow-pill">
              <Shield className="w-4 sm:w-4.5 h-4 sm:h-4.5 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-lg sm:text-xl font-display font-bold text-ink tracking-tight">AstraNet</span>
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm font-display font-medium text-ink-muted">
            <a href="#features" className="hover:text-ink transition-colors">Platform</a>
            <a href="#scanner" className="hover:text-ink transition-colors">Scanner</a>
            <a href="#pricing" className="hover:text-ink transition-colors">Pricing</a>
          </div>

          <div className="flex items-center gap-3">
            {token ? (
              <Link to="/dashboard" className="btn-primary text-sm">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost hidden sm:inline-flex text-sm">Log in</Link>
                <Link to="/register" className="btn-primary text-sm">Get started</Link>
              </>
            )}
          </div>
        </div>
      </motion.nav>

      {/* ═══════════ HERO ═══════════ */}
      <section className="relative pt-28 sm:pt-32 pb-16 sm:pb-24 overflow-hidden">

        {/* Hero Background */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-cream" />

          {/* Main glow top-right */}
          <div className="absolute -top-20 -right-20 w-[500px] sm:w-[700px] h-[500px] sm:h-[700px] from-indigo-500/25 via-accent/15 to-transparent rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.25) 0%, rgba(99,102,241,0.1) 40%, transparent 70%)' }} />

          {/* Secondary glow bottom-left */}
          <div className="absolute -bottom-40 -left-40 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] from-violet-500/20 via-purple-400/10 to-transparent rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.2) 0%, rgba(139,92,246,0.08) 40%, transparent 70%)' }} />

          {/* Grid overlay */}
          <div className="absolute inset-0" style={{
            backgroundImage: `
              linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px),
              linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px'
          }} />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 sm:gap-16 items-center">

          {/* Hero Text */}
          <div>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-ink text-white text-xs font-mono font-medium rounded-full mb-6 sm:mb-8"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              SCANNER_READY_v1.0
            </motion.div>

            <motion.h1 variants={fadeUp} initial="hidden" animate="visible" custom={0}
              className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold text-ink leading-[0.95] tracking-tight mb-6 sm:mb-8">
              <span className="block">Find vulnerabilities</span>
              <span className="block text-ink-muted">before they find you.</span>
            </motion.h1>

            <motion.p variants={fadeUp} initial="hidden" animate="visible" custom={1}
              className="text-base sm:text-lg text-ink-muted max-w-md mb-8 sm:mb-10 leading-relaxed">
              Industrial-grade vulnerability scanning for modern development teams.
              Real-time detection with zero noise.
            </motion.p>

            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={2}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
              <Link to="/register" className="btn-primary px-6 sm:px-8 py-3 sm:py-3.5 text-sm sm:text-base">
                <Play className="w-4 h-4" />
                Start Scanning
              </Link>
              <a href="#scanner" className="btn-secondary px-6 sm:px-8 py-3 sm:py-3.5 text-sm sm:text-base">
                View Demo
              </a>
            </motion.div>

            {/* Trust Badges */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={3}
              className="flex items-center gap-4 sm:gap-6 mt-8 sm:mt-10 pt-6 border-t border-cream-200">
              {COMPLIANCE.map((item) => (
                <span key={item} className="text-[10px] sm:text-xs font-mono font-medium text-ink-faint uppercase tracking-wider">
                  {item}
                </span>
              ))}
            </motion.div>
          </div>

          {/* Hero Visual - Terminal */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={1} className="relative group">

            {/* Main Terminal Card */}
            <div className="relative rounded-2xl overflow-hidden bg-ink shadow-card-dark border border-ink-200/30">
              {/* Terminal Header */}
              <div className="h-10 sm:h-12 border-b border-white/10 flex items-center px-3 sm:px-4 bg-ink-50">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-red-400/80" />
                  <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-yellow-400/80" />
                  <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-green-400/80" />
                </div>
                <div className="ml-auto text-[10px] sm:text-xs font-mono text-white/30 flex items-center gap-2">
                  <span className="text-accent">●</span>
                  <span>astranet CLI</span>
                </div>
              </div>

              {/* Terminal Content */}
              <div className="p-4 sm:p-6 bg-ink min-h-[280px] sm:min-h-[340px] relative overflow-hidden">
                {/* Glow effects inside terminal */}
                <div className="absolute top-0 right-0 w-48 sm:w-64 h-48 sm:h-64 bg-accent/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 w-32 h-32 from-red-500/10 to-transparent rounded-full blur-2xl" style={{ background: 'radial-gradient(circle, rgba(239,68,68,0.15) 0%, transparent 70%)' }} />
                
                {/* Scan line effect */}
                <div className="absolute inset-0 overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-accent/30 to-transparent animate-pulse" />
                </div>
                
                {/* Terminal content */}
                <div className="relative z-10">
                  <TerminalScan />
                </div>
              </div>
            </div>

            {/* Floating Stats Card - Premium dark glass */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="absolute -bottom-5 sm:-bottom-6 -right-3 sm:-right-8 bg-ink/90 backdrop-blur-xl border border-white/10 rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-2xl w-44 sm:w-56"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] font-mono font-medium text-green-400 uppercase tracking-wider">Live Scan</span>
                </div>
              </div>
              <div className="flex items-baseline gap-1.5 mb-3">
                <span className="text-3xl sm:text-4xl font-display font-bold text-white">4</span>
                <span className="text-xs sm:text-sm text-white/50">vulns</span>
              </div>
              <div className="space-y-1.5">
                {SCAN_EFFECTS.slice(0, 3).map((item) => (
                  <div key={item.label} className="flex items-center justify-between text-[10px]">
                    <span className="font-mono text-white/50">{item.label}</span>
                    <span className={`font-mono font-bold ${
                      item.color === 'bg-red-500' ? 'text-red-400' :
                      item.color === 'bg-orange-500' ? 'text-orange-400' :
                      'text-yellow-400'
                    }`}>{item.count}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Radar/Activity Badge */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 1, duration: 0.8 }}
              className="absolute -top-4 sm:top-6 -left-4 sm:-left-6 w-18 sm:w-22 h-18 sm:h-22 rounded-xl sm:rounded-2xl bg-ink border border-white/10 flex items-center justify-center shadow-2xl"
            >
              <div className="relative">
                <div className="absolute inset-0 border border-accent/30 rounded-full animate-ping" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Zap className="w-6 sm:w-7 h-6 sm:h-7 text-accent" strokeWidth={2} />
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════ STATS STRIP ═══════════ */}
      <section className="py-16 sm:py-20 overflow-hidden">
        <div className="relative">
          {/* Left fade */}
          <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-24 bg-cream z-10" style={{ background: 'linear-gradient(to right, #FAFAF8 0%, transparent 100%)' }} />
          {/* Right fade */}
          <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-24 bg-cream z-10" style={{ background: 'linear-gradient(to left, #FAFAF8 0%, transparent 100%)' }} />

          <motion.div
            className="flex gap-12 sm:gap-20 justify-center items-center"
            initial={{ x: 0 }}
            animate={{ x: '-50%' }}
            transition={{
              duration: 12,
              ease: "linear",
              repeat: Infinity,
              repeatType: "loop"
            }}
          >
            {[1, 2, 3, 4].map((loop) => (
              <div key={loop} className="flex items-center gap-10 sm:gap-16 flex-shrink-0 px-6">
                {[
                  { label: 'Vulnerabilities Found', value: '12.4K', color: 'text-red-500' },
                  { label: 'Signature Library', value: '500+', color: 'text-orange-500' },
                  { label: 'Scan Velocity', value: '3.2s', color: 'text-accent' },
                  { label: 'Precision Rate', value: '98%', color: 'text-green-500' },
                  { label: 'Active Scans', value: '260+', color: 'text-indigo-500' },
                  { label: 'Clients', value: '975+', color: 'text-purple-500' },
                ].map((stat, i) => (
                  <motion.div
                    key={`${loop}-${stat.label}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5, delay: (i + (loop - 1) * 6) * 0.1 }}
                    className="flex items-center gap-2 sm:gap-3 whitespace-nowrap"
                  >
                    <div className={`text-lg sm:text-xl lg:text-2xl font-display font-bold ${stat.color}`}>
                      {stat.value}
                    </div>
                    <div className="text-[10px] sm:text-xs font-display font-medium text-ink-faint uppercase tracking-wider">
                      {stat.label}
                    </div>
                  </motion.div>
                ))}
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════ FEATURES ═══════════ */}
      <section id="features" className="py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <Reveal className="mb-12 sm:mb-16 max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-ink tracking-tight mb-4 sm:mb-6">
              Engineered for <span className="text-accent">precision</span>.
            </h2>
            <p className="text-base sm:text-lg text-ink-muted">
              Every detector is tuned for maximum signal-to-noise ratio.
              No overwhelming reports. Just actionable findings.
            </p>
          </Reveal>

          {/* Bento Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.08}>
                <motion.div
                  whileHover={{ y: -6, scale: 1.02 }}
                  className="card p-5 sm:p-6 h-full group"
                >
                  <div className="w-10 sm:w-12 h-10 sm:h-12 bg-ink rounded-xl flex items-center justify-center mb-4 sm:mb-5 group-hover:bg-accent transition-colors duration-300">
                    <f.icon className="w-5 sm:w-6 h-5 sm:h-6 text-white" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-base sm:text-lg font-display font-bold text-ink mb-2 sm:mb-3">{f.title}</h3>
                  <p className="text-xs sm:text-sm text-ink-muted leading-relaxed mb-4">{f.desc}</p>
                  <div className="pt-3 sm:pt-4 border-t border-cream-100 flex items-baseline gap-2">
                    <span className="text-xl sm:text-2xl font-display font-bold text-accent">{f.stat}</span>
                    <span className="text-[10px] sm:text-xs text-ink-faint">{f.statLabel}</span>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ SCANNER DEMO ═══════════ */}
      <section id="scanner" className="py-16 sm:py-24 bg-ink relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 20% 50%, rgba(99,102,241,0.1) 0%, transparent 50%)`,
          }} />
          <div className="absolute inset-0" style={{
            backgroundImage: `
              linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px),
              linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px)
            `,
            backgroundSize: '30px 30px'
          }} />
          <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-accent/[0.05] rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <Reveal className="text-center mb-12 sm:mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-accent/20 border border-accent/30 rounded-full text-xs font-mono font-medium text-accent mb-4 sm:mb-6">
              <Zap className="w-3 h-3" />
              LIVE_DEMO
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-white mb-4 sm:mb-6">
              See it in action.
            </h2>
            <p className="text-base sm:text-lg text-ink-faint max-w-xl mx-auto">
              Watch as AstraNet discovers vulnerabilities in real-time.
              No setup required — just enter a URL.
            </p>
          </Reveal>

          {/* Demo Card */}
          <Reveal delay={0.2}>
            <div className="max-w-3xl mx-auto">
              <div className="rounded-2xl bg-ink-50 border border-ink-200/30 overflow-hidden shadow-card-dark">
                {/* Input Bar */}
                <div className="p-4 sm:p-6 border-b border-ink-200/20">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 bg-ink-100 rounded-md flex items-center justify-center">
                        <Target className="w-3 h-3 text-ink-faint" />
                      </div>
                      <input
                        type="url"
                        placeholder="https://your-target.internal"
                        className="w-full pl-12 pr-4 py-3 bg-ink border border-ink-200/30 rounded-xl text-white placeholder-ink-faint font-mono text-sm"
                      />
                    </div>
                    <button className="btn-accent px-6 sm:px-8 py-3">
                      <Crosshair className="w-4 h-4" />
                      <span className="hidden sm:inline">Scan</span>
                    </button>
                  </div>
                </div>

                {/* Results Preview */}
                <div className="p-4 sm:p-6 grid sm:grid-cols-2 gap-4">
                  {[
                    { severity: 'CRITICAL', vuln: 'SQL Injection', param: '/login — user', confidence: '94%', color: 'bg-red-500' },
                    { severity: 'HIGH', vuln: 'Reflected XSS', param: '/search — q', confidence: '87%', color: 'bg-orange-500' },
                    { severity: 'MEDIUM', vuln: 'CSRF Missing', param: '/profile/edit', confidence: '78%', color: 'bg-yellow-500' },
                    { severity: 'LOW', vuln: 'Header Missing', param: 'X-Content-Type', confidence: '65%', color: 'bg-green-500' },
                  ].map((r, i) => (
                    <motion.div
                      key={r.vuln}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 + i * 0.1 }}
                      className="p-3 sm:p-4 bg-ink rounded-xl border border-ink-200/20"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${r.color} text-white`}>{r.severity}</span>
                        <span className="text-[10px] font-mono text-ink-faint">{r.confidence} conf.</span>
                      </div>
                      <div className="text-sm font-display font-semibold text-white mb-1">{r.vuln}</div>
                      <div className="text-[10px] sm:text-xs font-mono text-ink-faint">{r.param}</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ═══════════ CTA ═══════════ */}
      <section id="pricing" className="py-16 sm:py-24 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-white to-cream" />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] sm:w-[800px] h-[300px] sm:h-[400px] bg-accent/[0.03] rounded-full blur-3xl" />
        </div>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <Reveal>
            <div className="w-14 sm:w-16 h-14 sm:h-16 bg-ink rounded-2xl flex items-center justify-center mx-auto mb-6 sm:mb-8 shadow-card-dark">
              <Shield className="w-7 sm:w-8 h-7 sm:h-8 text-white" strokeWidth={2} />
            </div>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-ink mb-4 sm:mb-6">
              Ready to scan?
            </h2>
            <p className="text-base sm:text-lg text-ink-muted mb-8 sm:mb-10">
              Join thousands of security-conscious teams. Start scanning for free.
            </p>
            <Link
              to="/register"
              className="btn-primary text-base px-10 sm:px-12 py-3.5 sm:py-4 shadow-card-hover hover:-translate-y-1 transition-transform"
            >
              Get Started Free
              <ChevronRight className="w-4 h-4" />
            </Link>
            <p className="text-xs text-ink-faint mt-4">
              No credit card required • 5 scans/day on free plan
            </p>
          </Reveal>
        </div>
      </section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="border-t border-cream-200 bg-white py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-2">
            <Shield className="w-4 sm:w-5 h-4 sm:h-5 text-ink" />
            <span className="text-sm font-display font-bold text-ink">AstraNet</span>
          </div>
          <div className="text-xs sm:text-sm text-ink-muted">
            © {new Date().getFullYear()} AstraNet Security. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}