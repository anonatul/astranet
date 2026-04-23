import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { scanApi, reportApi } from '../services/api';
import {
  ShieldAlert, ShieldCheck, Clock, Download,
  ExternalLink, ArrowLeft, Target, Server, FileText,
  AlertTriangle, Bug, Eye, Crown
} from 'lucide-react';
import EmptyState from '../components/EmptyState';
import { TechStackCard } from '../components/TechStackCard';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

function severityConfig(sev: string) {
  const configs: Record<string, { bg: string; border: string; text: string; label: string }> = {
    critical: { bg: 'bg-red-500', border: 'border-red-500', text: 'text-red-400', label: 'CRITICAL' },
    high: { bg: 'bg-orange-500', border: 'border-orange-500', text: 'text-orange-400', label: 'HIGH' },
    medium: { bg: 'bg-yellow-500', border: 'border-yellow-500', text: 'text-yellow-400', label: 'MEDIUM' },
    low: { bg: 'bg-green-500', border: 'border-green-500', text: 'text-green-400', label: 'LOW' },
    info: { bg: 'bg-ink-300', border: 'border-ink-300', text: 'text-ink-faint', label: 'INFO' },
  };
  return configs[sev.toLowerCase()] || configs.info;
}

export default function ReportPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (jobId) {
      scanApi.get(jobId)
        .then(({ data }: any) => setReport(data))
        .catch(() => setError('Failed to load report'))
        .finally(() => setLoading(false));
    }
  }, [jobId]);

  const downloadReport = async (format: 'pdf' | 'json') => {
    try {
      if (format === 'json') {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(report, null, 2));
        const link = document.createElement('a');
        link.href = dataStr;
        link.setAttribute('download', `astranet-report-${jobId}.json`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        return;
      }

      const { data } = await reportApi.get(jobId!, 'pdf');
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `astranet-report-${jobId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err: any) {
      console.error(err);
      alert('Failed to download report');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <EmptyState
        title="Report not found"
        description="The scan report you're looking for doesn't exist or you don't have access to it."
        icon={<ShieldAlert className="w-8 h-8 text-red-500" />}
        action={
          <button onClick={() => navigate('/dashboard')} className="btn-secondary">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </button>
        }
      />
    );
  }

  const { targetUrl, status, createdAt, scanTime, vulnerabilities = [], technologies = [] } = report;

  const severityCounts = {
    critical: vulnerabilities.filter((v: any) => v.severity === 'critical').length,
    high: vulnerabilities.filter((v: any) => v.severity === 'high').length,
    medium: vulnerabilities.filter((v: any) => v.severity === 'medium').length,
    low: vulnerabilities.filter((v: any) => v.severity === 'low').length,
    info: vulnerabilities.filter((v: any) => v.severity === 'info').length,
  };
  const vulnerabilityCount = vulnerabilities.length;
  const hasVulns = vulnerabilityCount > 0;

  return (
    <div className="page-enter">
      {/* Navigation - Dark Command Style */}
      <motion.button
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={0}
        onClick={() => navigate(-1)}
        className="group flex items-center gap-2 text-sm font-mono text-ink-muted hover:text-ink mb-8 transition-colors"
      >
        <div className="w-8 h-8 bg-ink-50 border border-ink-200/30 rounded-lg flex items-center justify-center group-hover:bg-ink group-hover:text-white transition-all">
          <ArrowLeft className="w-4 h-4" />
        </div>
        <span>RETURN_TO_BASE</span>
      </motion.button>

      {/* Header */}
      <motion.div 
        variants={fadeUp} 
        initial="hidden" 
        animate="visible" 
        custom={1} 
        className="card-dark p-8 mb-6 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-ink to-ink-50 z-0" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-40 h-40 bg-red-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="hex-grid opacity-5 absolute inset-0" />

        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-accent/20 border border-accent/30 rounded-xl flex items-center justify-center">
                  {hasVulns ? (
                    <AlertTriangle className="w-6 h-6 text-red-400" />
                  ) : (
                    <ShieldCheck className="w-6 h-6 text-green-400" />
                  )}
                </div>
                <div>
                  <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
                    Security Assessment Report
                  </h1>
                  <p className="text-xs font-mono text-ink-faint mt-1">SCAN_ID: {jobId?.slice(0, 8).toUpperCase()}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 mb-4">
                <span className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg ${
                  status === 'completed' 
                    ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                    : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                }`}>
                  STATUS: {status.toUpperCase()}
                </span>
                {hasVulns && (
                  <span className="px-3 py-1.5 text-xs font-mono font-bold bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg flex items-center gap-1">
                    <Bug className="w-3 h-3" />
                    {vulnerabilityCount} THREATS_DETECTED
                  </span>
                )}
              </div>

              <p className="text-ink-muted flex items-center gap-2 font-mono text-sm">
                <Target className="w-4 h-4 text-ink-faint" />
                <a href={targetUrl} target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors underline-offset-2 hover:underline">
                  {targetUrl}
                </a>
                <ExternalLink className="w-3 h-3" />
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button 
                onClick={() => downloadReport('json')} 
                className="btn-secondary bg-transparent border-ink-200/30 text-ink-faint hover:text-white hover:bg-ink-50"
              >
                <FileText className="w-4 h-4" />
                <span className="font-mono text-xs">JSON</span>
              </button>
              <button 
                onClick={() => downloadReport('pdf')} 
                className="btn-accent"
              >
                <Download className="w-4 h-4" />
                <span className="font-mono">EXPORT_PDF</span>
              </button>
            </div>
          </div>

          {/* Scan Meta - Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-ink-200/20">
            <div className="flex items-center gap-3 p-3 bg-ink-50/50 rounded-lg border border-ink-200/20">
              <div className="w-10 h-10 bg-ink-100 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-ink-faint" />
              </div>
              <div>
                <p className="text-xs text-ink-muted font-mono">SCAN_DATE</p>
                <p className="text-sm font-medium text-white">{new Date(createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-ink-50/50 rounded-lg border border-ink-200/20">
              <div className="w-10 h-10 bg-ink-100 rounded-lg flex items-center justify-center">
                <Server className="w-5 h-5 text-ink-faint" />
              </div>
              <div>
                <p className="text-xs text-ink-muted font-mono">DURATION</p>
                <p className="text-sm font-medium text-white">{scanTime ? `${Number(scanTime).toFixed(2)}s` : '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-ink-50/50 rounded-lg border border-ink-200/20">
              <div className="w-10 h-10 bg-ink-100 rounded-lg flex items-center justify-center">
                <Bug className="w-5 h-5 text-ink-faint" />
              </div>
              <div>
                <p className="text-xs text-ink-muted font-mono">FINDINGS</p>
                <p className="text-sm font-bold text-white">{vulnerabilityCount}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-ink-50/50 rounded-lg border border-ink-200/20">
              <div className="w-10 h-10 bg-ink-100 rounded-lg flex items-center justify-center">
                <Eye className="w-5 h-5 text-ink-faint" />
              </div>
              <div>
                <p className="text-xs text-ink-muted font-mono">COVERAGE</p>
                <p className="text-sm font-medium text-white">OWASP Top 10</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <TechStackCard technologies={technologies} />

      {/* Severity Breakdown */}
      <motion.div 
        variants={fadeUp} 
        initial="hidden" 
        animate="visible" 
        custom={2}
        className="card-dark p-6 mb-6 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink-50 to-ink z-0" />
        <div className="hex-grid opacity-10 absolute inset-0" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-6">
            <Crown className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-mono font-bold text-white tracking-wider">SEVERITY_BREAKDOWN</h2>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: 'Critical', count: severityCounts.critical, color: 'bg-red-500', border: 'border-red-500/30', text: 'text-red-400' },
              { label: 'High', count: severityCounts.high, color: 'bg-orange-500', border: 'border-orange-500/30', text: 'text-orange-400' },
              { label: 'Medium', count: severityCounts.medium, color: 'bg-yellow-500', border: 'border-yellow-500/30', text: 'text-yellow-400' },
              { label: 'Low', count: severityCounts.low, color: 'bg-green-500', border: 'border-green-500/30', text: 'text-green-400' },
              { label: 'Info', count: severityCounts.info, color: 'bg-ink-300', border: 'border-ink-300/30', text: 'text-ink-faint' },
            ].map((sev) => {
              const pct = hasVulns ? (sev.count / vulnerabilityCount) * 100 : 0;
              return (
                <div key={sev.label} className={`rounded-xl border ${sev.border} bg-ink-50/30 p-4 text-center`}>
                  <div className="flex items-center justify-between mb-2">
                    <p className={`text-xs font-mono font-bold tracking-widest uppercase ${sev.text}`}>{sev.label}</p>
                    {sev.count > 0 && (
                      <div className={`w-2 h-2 rounded-full ${sev.color} animate-pulse`} />
                    )}
                  </div>
                  <p className="text-4xl font-display font-bold text-white mb-2">{sev.count}</p>
                  {hasVulns && (
                    <div className="w-full h-1 bg-ink-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${sev.color}`} 
                        style={{ width: `${pct}%`, transition: 'width 0.5s ease-out' }} 
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Findings List */}
      <div>
        <div className="flex items-center gap-2 mb-6">
          <Bug className="w-5 h-5 text-ink-muted" />
          <h2 className="text-xl font-display font-bold text-ink">Detailed Findings</h2>
        </div>
        
        {vulnerabilities.length === 0 ? (
          <motion.div 
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={3}
            className="card-dark p-12 text-center relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-green-900/20 to-ink z-0" />
            <div className="relative z-10">
              <div className="w-20 h-20 bg-green-500/20 border border-green-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <ShieldCheck className="w-10 h-10 text-green-400" />
              </div>
              <h3 className="text-2xl font-display font-bold text-white mb-2">No Vulnerabilities Found</h3>
              <p className="text-ink-muted max-w-md mx-auto">The scan completed successfully. Your target appears to be secure against the tested OWASP Top 10 vulnerabilities.</p>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {vulnerabilities.map((vuln: any, index: number) => {
                const sev = severityConfig(vuln.severity);

                return (
                  <motion.div 
                    key={index}
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    exit={{ opacity: 0, y: -20 }}
                    custom={3 + (index * 0.1)}
                    className="card-dark overflow-hidden relative"
                  >
                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${sev.bg}`} />
                    <div className="absolute inset-0 bg-gradient-to-r from-ink to-ink-50 z-0" />
                    <div className="hex-grid opacity-[0.02] absolute inset-0" />

                    <div className="relative z-10 p-6 pl-8">
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-4">
                        <div>
                          <div className="flex items-center gap-3 mb-3">
                            <span className={`px-3 py-1 text-xs font-mono font-bold uppercase tracking-widest ${sev.text} bg-ink-50/50 border ${sev.border} rounded-lg`}>
                              {sev.label}
                            </span>
                            {vuln.cvss_score && (
                              <span className="px-3 py-1 rounded-lg text-xs font-mono font-bold bg-accent/20 text-accent border border-accent/30">
                                CVSS {vuln.cvss_score.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg font-display font-semibold text-white">{vuln.type}</h3>
                        </div>
                        
                        <div className="flex items-center gap-2 text-ink-faint">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                          <span className="text-xs font-mono">DETECTED</span>
                        </div>
                      </div>

                      <p className="text-ink-muted text-sm leading-relaxed mb-6">
                        {vuln.description}
                      </p>

                      <div className="grid sm:grid-cols-2 gap-4 bg-ink-50/30 p-4 rounded-xl border border-ink-200/20">
                        {vuln.url && (
                          <div>
                            <p className="text-xs font-mono text-ink-faint uppercase tracking-wider mb-2 flex items-center gap-2">
                              <Target className="w-3 h-3" />
                              Target URL
                            </p>
                            <a href={vuln.url} target="_blank" rel="noopener noreferrer" 
                               className="text-sm font-mono text-accent hover:text-accent-300 break-all flex items-center gap-2 group transition-colors">
                              {vuln.url}
                              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </a>
                          </div>
                        )}
                        
                        {vuln.param && (
                          <div>
                            <p className="text-xs font-mono text-ink-faint uppercase tracking-wider mb-2 flex items-center gap-2">
                              <Bug className="w-3 h-3" />
                              Vulnerable Parameter
                            </p>
                            <code className="px-3 py-2 bg-accent/10 border border-accent/30 rounded-lg text-sm font-mono text-accent">
                              {vuln.param}
                            </code>
                          </div>
                        )}

                        {vuln.evidence && (
                          <div className="sm:col-span-2">
                            <p className="text-xs font-mono text-ink-faint uppercase tracking-wider mb-2 flex items-center gap-2">
                              <Eye className="w-3 h-3" />
                              Evidence
                            </p>
                            <pre className="p-4 bg-ink text-ink-faint rounded-lg text-xs font-mono overflow-x-auto border border-ink-200/30">
                              {vuln.evidence}
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}