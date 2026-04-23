import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { scanApi } from '../services/api';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import {
  ShieldAlert, ShieldCheck, AlertTriangle, Flame,
  Search, ChevronRight, Crosshair, Target, Code
} from 'lucide-react';
import EmptyState from '../components/EmptyState';

ChartJS.register(ArcElement, Tooltip, Legend);

interface ScanJobSummary {
  jobId: string;
  targetUrl: string;
  status: string;
  scanTime: string | null;
  createdAt: string;
  vulnerabilityCount: number;
  technologyCount: number;
  severityCounts: { critical: number; high: number; medium: number; low: number; info: number };
  technologies: { name: string; category: string }[];
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function getSecurityGrade(critical: number, high: number, medium: number, total: number) {
  if (total === 0) return { grade: '—', color: 'text-ink-muted', label: 'No scans yet' };
  if (critical > 0) return { grade: 'F', color: 'text-red-500', label: 'Critical issues found' };
  if (high > 0) return { grade: 'D', color: 'text-orange-500', label: 'High-severity issues' };
  if (medium > 0) return { grade: 'C', color: 'text-yellow-500', label: 'Medium-severity issues' };
  return { grade: 'A', color: 'text-green-500', label: 'Looking good!' };
}

function statusConfig(status: string) {
  switch (status) {
    case 'completed': return { bg: 'bg-green-100 text-green-700', dot: 'bg-green-500' };
    case 'scanning': return { bg: 'bg-accent-100 text-accent-700', dot: 'bg-accent animate-pulse' };
    case 'queued': return { bg: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-500' };
    case 'failed': return { bg: 'bg-red-100 text-red-700', dot: 'bg-red-500' };
    default: return { bg: 'bg-cream-200 text-ink-muted', dot: 'bg-ink-muted' };
  }
}

function timeAgo(date: string) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function Dashboard() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<ScanJobSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    scanApi.list()
      .then(({ data }) => setJobs(data))
      .catch((err) => console.error('Failed to fetch scans:', err))
      .finally(() => setLoading(false));
  }, []);

  const totalScans = jobs.length;
  const totalVulns = jobs.reduce((s, j) => s + j.vulnerabilityCount, 0);
  const totalTechs = jobs.reduce((s, j) => s + (j.technologyCount || 0), 0);
  const totalCritical = jobs.reduce((s, j) => s + j.severityCounts.critical, 0);
  const totalHigh = jobs.reduce((s, j) => s + j.severityCounts.high, 0);
  const totalMedium = jobs.reduce((s, j) => s + j.severityCounts.medium, 0);
  const totalLow = jobs.reduce((s, j) => s + j.severityCounts.low, 0);
  const totalInfo = jobs.reduce((s, j) => s + j.severityCounts.info, 0);
  
  const uniqueTechs = Array.from(
    new Set(jobs.flatMap((j) => j.technologies?.map((t) => t.name) || []))
  ).map((name) => ({ name }));

  const grade = getSecurityGrade(totalCritical, totalHigh, totalMedium, totalScans);

  // Dark chart configuration for the Gilion style card
  const chartData = {
    labels: ['Critical', 'High', 'Medium', 'Low', 'Info'],
    datasets: [{
      data: [totalCritical, totalHigh, totalMedium, totalLow, totalInfo],
      backgroundColor: ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#6B6B76'],
      borderWidth: 0,
      hoverOffset: 6,
    }],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: { padding: 16, usePointStyle: true, pointStyleWidth: 8, color: '#9E9EA8', font: { size: 12, family: '"Plus Jakarta Sans"' } },
      },
    },
    cutout: '70%',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-ink tracking-tight">
            {getGreeting()}, {user?.username}
          </h1>
          <p className="text-ink-muted text-sm sm:text-lg mt-1">Here's your security overview</p>
        </div>
        <Link to="/scan" className="btn-primary text-sm">
          <Crosshair className="w-4 h-4" /> New Scan
        </Link>
      </motion.div>

      {/* Top row: Grade (Dark Card) + Stats (Light Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {/* Security Grade - Gilion style dark panel */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={1}
          className="card-dark p-5 sm:p-6 flex flex-col items-center justify-center sm:col-span-2 lg:col-span-1 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-ink-50 to-ink z-0" />
          <div className={`absolute -right-4 -bottom-4 w-24 h-24 rounded-full blur-2xl opacity-20 z-0 bg-white`} />
          
          <div className="relative z-10 text-center">
            <p className={`text-5xl sm:text-6xl font-display font-black tracking-tighter ${grade.color}`}>{grade.grade}</p>
            <p className="text-sm text-ink-faint mt-2 font-display font-medium">Security Grade</p>
            <p className="text-xs text-ink-muted mt-1">{grade.label}</p>
          </div>
        </motion.div>

        {/* Light Stat cards */}
        {[
          { label: 'Total Scans', value: totalScans, icon: Target, color: 'text-ink' },
          { label: 'Vulnerabilities', value: totalVulns, icon: ShieldAlert, color: totalVulns > 0 ? 'text-yellow-600' : 'text-ink' },
          { label: 'Technologies', value: totalTechs, icon: Code, color: totalTechs > 0 ? 'text-blue-600' : 'text-ink' },
          { label: 'Critical', value: totalCritical, icon: Flame, color: totalCritical > 0 ? 'text-red-600' : 'text-ink' },
        ].map((stat, i) => (
          <motion.div key={stat.label} variants={fadeUp} initial="hidden" animate="visible" custom={i + 2}
            className="card p-4 sm:p-6">
            <div className="flex justify-between items-start mb-3 sm:mb-4">
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-cream-50 border border-cream-200 rounded-xl flex items-center justify-center">
                <stat.icon className="w-4 h-4 sm:w-5 sm:h-5 text-ink-muted" strokeWidth={1.5} />
              </div>
            </div>
            <p className={`text-2xl sm:text-3xl font-display font-bold tracking-tight ${stat.color}`}>{stat.value}</p>
            <p className="text-xs sm:text-sm font-display font-semibold text-ink-muted mt-1">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Middle row: Chart (Dark Card) + Recent Scans (Light List) */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
        {/* Chart - Gilion style */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={4} className="card-dark p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-ink to-ink-50 z-0" />
          <h2 className="relative z-10 text-sm sm:text-base font-display font-semibold text-white mb-4 sm:mb-6">Severity Distribution</h2>
          <div className="relative z-10 h-48 sm:h-60 flex items-center justify-center">
            {totalVulns > 0 ? (
              <Doughnut data={chartData} options={chartOptions} />
            ) : (
              <div className="text-center">
                <ShieldCheck className="w-10 h-10 sm:w-12 sm:h-12 text-ink-300 mx-auto mb-3" strokeWidth={1.5} />
                <p className="text-xs sm:text-sm text-ink-muted">No vulnerabilities yet</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Scan History - Clean White */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={5}
          className="lg:col-span-2 card flex flex-col">
          <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-cream-200 flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-display font-semibold text-ink">Recent Scans</h2>
            {jobs.length > 0 && (
              <span className="text-xs text-ink-muted font-display font-medium">
                {jobs.length} total
              </span>
            )}
          </div>

          {jobs.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8 sm:py-12">
              <EmptyState
                title="No scans yet"
                description="Launch your first scan to start discovering vulnerabilities."
                icon={<Search className="w-5 h-5 sm:w-6 sm:h-6" />}
                action={<Link to="/scan" className="btn-primary text-sm">Start Scan</Link>}
              />
            </div>
          ) : (
            <div className="divide-y divide-cream-100 overflow-auto max-h-[350px]">
              {jobs.slice(0, 15).map((job, i) => {
                const sc = statusConfig(job.status);
                return (
                  <motion.div key={job.jobId} variants={fadeUp} initial="hidden" animate="visible" custom={i * 0.05}>
                    <Link
                      to={`/report/${job.jobId}`}
                      className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4 hover:bg-cream-50 transition-colors group"
                    >
                      <div className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full flex-shrink-0 ${sc.dot}`} />

                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-semibold text-ink truncate group-hover:text-accent transition-colors font-mono">
                          {job.targetUrl}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 sm:mt-1">
                          <span className="text-[10px] sm:text-xs text-ink-muted">{timeAgo(job.createdAt)}</span>
                          {job.vulnerabilityCount > 0 && (
                            <>
                              <span className="text-cream-300">·</span>
                              <span className="text-[10px] sm:text-xs font-medium text-ink-muted">
                                {job.vulnerabilityCount} finding{job.vulnerabilityCount !== 1 ? 's' : ''}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="hidden xs:flex items-center gap-1.5">
                        {job.severityCounts.critical > 0 && (
                          <span className="severity-badge severity-critical">{job.severityCounts.critical}C</span>
                        )}
                        {job.severityCounts.high > 0 && (
                          <span className="severity-badge severity-high">{job.severityCounts.high}H</span>
                        )}
                        {job.severityCounts.medium > 0 && (
                          <span className="severity-badge severity-medium">{job.severityCounts.medium}M</span>
                        )}
                      </div>

                      <span className={`text-[9px] sm:text-[10px] font-display font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full ${sc.bg}`}>
                        {job.status.toUpperCase()}
                      </span>

                      <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-ink-faint group-hover:text-accent transition-colors flex-shrink-0" />
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      {/* Bottom: Severity breakdown (Dark panels) */}
      {totalVulns > 0 && (
        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={6}
          className="card-dark p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-ink to-ink-50 z-0" />
          <h2 className="relative z-10 text-sm sm:text-base font-display font-semibold text-white mb-4 sm:mb-6">Severity Breakdown</h2>
          <div className="relative z-10 grid grid-cols-2 xs:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
            {[
              { label: 'Critical', count: totalCritical, color: 'bg-red-500', border: 'border-red-500/20' },
              { label: 'High', count: totalHigh, color: 'bg-orange-500', border: 'border-orange-500/20' },
              { label: 'Medium', count: totalMedium, color: 'bg-yellow-500', border: 'border-yellow-500/20' },
              { label: 'Low', count: totalLow, color: 'bg-green-500', border: 'border-green-500/20' },
              { label: 'Info', count: totalInfo, color: 'bg-ink-400', border: 'border-ink-200/30' },
            ].map((sev) => {
              const pct = totalVulns > 0 ? (sev.count / totalVulns) * 100 : 0;
              return (
                <div key={sev.label} className={`rounded-xl border bg-ink-50/50 p-3 sm:p-5 text-center ${sev.border}`}>
                  <p className="text-2xl sm:text-3xl font-display font-bold text-white">{sev.count}</p>
                  <p className="text-[10px] sm:text-xs font-display font-medium text-ink-faint mt-1 uppercase tracking-wider">{sev.label}</p>
                  <div className="mt-3 sm:mt-4 w-full h-1.5 bg-ink-200 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${sev.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        </motion.div>
      )}

      {/* Technology Stack Summary */}
      {totalTechs > 0 && (
        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={7}
          className="card-dark p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-900/20 to-ink z-0" />
          <h2 className="relative z-10 text-sm sm:text-base font-display font-semibold text-white mb-4 sm:mb-6">Technology Stack Detected</h2>
          <div className="relative z-10 flex flex-wrap gap-2">
            {uniqueTechs.map((tech) => (
              <span key={tech.name} className="px-3 py-1.5 bg-ink-50/50 rounded-lg border border-ink-200/20 text-sm font-medium text-white">
                {tech.name}
              </span>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}