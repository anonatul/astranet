import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { scanApi } from '../services/api';
import { connectSocket, onProgress, onVulnerability, onComplete, offProgress, offVulnerability, offComplete } from '../services/socket';
import SeverityBadge from '../components/SeverityBadge';
import { Crosshair, AlertTriangle, FileText, Radar, Scan, Zap, Eye } from 'lucide-react';

interface ProgressEvent {
  jobId: string;
  status: string;
  message: string;
  percent?: number;
}

interface VulnEvent {
  jobId: string;
  type: string;
  severity: string;
  description: string;
  url: string;
  param?: string;
  cvss_score?: number;
}

export default function ScanPage() {
  const [targetUrl, setTargetUrl] = useState('');
  const [depth, setDepth] = useState(2);
  const [threads, setThreads] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [vulnerabilities, setVulnerabilities] = useState<VulnEvent[]>([]);
  const [scanComplete, setScanComplete] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [headersJson, setHeadersJson] = useState('');
  const [cookiesJson, setCookiesJson] = useState('');
  const [loginMacroJson, setLoginMacroJson] = useState('');
  const [enginesCsv, setEnginesCsv] = useState('SQLi,XSS,CSRF,Headers,LFI,SSRF');
  const { token } = useAuth();
  const navigate = useNavigate();
  
  const jobIdRef = useRef('');

  const handleProgress = useCallback((data: ProgressEvent) => {
    if (data.jobId === jobIdRef.current || !jobIdRef.current) {
      setProgress(data);
    }
  }, []);

  const handleVulnerability = useCallback((data: VulnEvent) => {
    if (data.jobId === jobIdRef.current || !jobIdRef.current) {
      setVulnerabilities(prev => [...prev, data]);
    }
  }, []);

  const handleComplete = useCallback((data: any) => {
    if (data.jobId === jobIdRef.current || !jobIdRef.current) {
      setLoading(false);
      setScanComplete(true);
      setProgress({
        jobId: data.jobId,
        status: data.status,
        message: data.status === 'completed' ? 'Scan completed successfully!' : 'Scan failed.',
        percent: 100,
      });
      
      if (data.status === 'completed' && jobIdRef.current) {
        navigate(`/report/${jobIdRef.current}`);
      }
    }
  }, [navigate]);

  useEffect(() => {
    if (!token) return;

    connectSocket(token);
    onProgress(handleProgress);
    onVulnerability(handleVulnerability);
    onComplete(handleComplete);

    return () => {
      offProgress(handleProgress);
      offVulnerability(handleVulnerability);
      offComplete(handleComplete);
    };
  }, [token, handleProgress, handleVulnerability, handleComplete]);

  const parseJsonObject = (label: string, value: string) => {
    try {
      const parsed = JSON.parse(value);
      if (parsed === null || Array.isArray(parsed) || typeof parsed !== 'object') {
        throw new Error(`${label} must be a JSON object`);
      }
      return parsed;
    } catch (err: any) {
      throw new Error(err?.message || `Invalid ${label} JSON`);
    }
  };

  const validateLoginMacro = (value: string) => {
    const parsed = parseJsonObject('Login macro', value);
    const steps = (parsed as any).steps;
    const url = (parsed as any).url;

    if (steps && Array.isArray(steps)) {
      if (!steps.length) {
        throw new Error('Login macro steps cannot be empty');
      }
      for (const step of steps) {
        if (!step?.url) {
          throw new Error('Each login macro step must include a url');
        }
      }
      return;
    }

    if (!url) {
      throw new Error('Login macro must include steps[] or a top-level url');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (headersJson.trim()) {
        parseJsonObject('Headers', headersJson);
      }
      if (cookiesJson.trim()) {
        parseJsonObject('Cookies', cookiesJson);
      }
      if (loginMacroJson.trim()) {
        validateLoginMacro(loginMacroJson);
      }
    } catch (err: any) {
      setError(err.message || 'Invalid JSON in advanced settings');
      return;
    }

    setLoading(true);
    setProgress(null);
    setVulnerabilities([]);
    setScanComplete(false);

    try {
      const { data } = await scanApi.create({
        targetUrl,
        depth,
        threads,
        headers: headersJson || undefined,
        cookies: cookiesJson || undefined,
        login_macro: loginMacroJson || undefined,
        engines: enginesCsv || undefined,
      });
      jobIdRef.current = data.jobId;
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Failed to start scan');
      setLoading(false);
    }
  };

  const percent = progress?.percent || 0;

  return (
    <div className="page-enter">
      {/* Header - Command Center Style */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 sm:mb-10 text-center"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-ink text-ink-faint text-[10px] sm:text-xs font-mono rounded-full mb-4 sm:mb-6">
          <Scan className="w-3 h-3" />
          <span className="tracking-wider">THREAT_DETECTION_SYSTEM</span>
        </div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-ink tracking-tight mb-2 sm:mb-3">
          <span className="text-accent">///</span> Initialize Scan
        </h1>
        <p className="text-ink-muted text-sm sm:text-lg max-w-xl mx-auto px-2 sm:px-0">
          Deploy automated vulnerability assessment against your target. OWASP Top 10 coverage with real-time threat intelligence.
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Main Scan Form */}
        <div className="lg:col-span-2">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card-dark p-5 sm:p-6 lg:p-8 relative overflow-hidden"
          >
            {/* Ambient effects */}
            <div className="absolute inset-0 bg-gradient-to-br from-ink to-ink-50 z-0" />
            <div className="absolute top-0 right-0 w-48 sm:w-64 lg:w-96 h-48 sm:h-64 lg:h-96 bg-accent/5 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -left-10 sm:-left-20 -bottom-10 sm:-bottom-20 w-20 sm:w-40 h-20 sm:h-40 bg-red-500/5 rounded-full blur-3xl pointer-events-none" />
            
            {/* Grid overlay */}
            <div className="absolute inset-0 hex-grid opacity-5" />

            {error && (
              <div className="alert-error mb-4 sm:mb-6 relative z-10 bg-red-900/20 border-red-500/50 text-red-200 text-sm">
                <AlertTriangle className="w-4 h-4 inline mr-2" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6 relative z-10">
              <div>
                <label htmlFor="scan-target" className="label text-ink-faint text-xs uppercase tracking-widest mb-2 flex items-center gap-2">
                  <Crosshair className="w-3 h-3" />
                  Target Endpoint
                </label>
                <div className="relative">
                  <div className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-8 sm:w-8 h-8 sm:h-8 bg-ink-100 rounded-lg flex items-center justify-center">
                    <Eye className="w-3 sm:w-4 h-3 sm:h-4 text-ink-faint" />
                  </div>
                  <input
                    id="scan-target"
                    type="url"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://target.internal"
                    className="input-field font-mono text-sm py-4 sm:py-5 pl-12 sm:pl-14 pr-4 bg-ink-50 border-ink-200/30 text-white placeholder-ink-400"
                    required
                    disabled={loading}
                    autoFocus
                  />
                </div>
                <p className="text-[10px] sm:text-xs text-ink-muted mt-2 flex items-center gap-1.5 font-mono">
                  <Zap className="w-3 h-3 text-yellow-500" />
                  AUTHORIZATION_REQUIRED — Only test systems you own or have explicit permission to audit
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="scan-depth" className="label text-ink-faint text-xs uppercase tracking-widest mb-2">
                    <Scan className="w-3 h-3 inline mr-1" />
                    Crawl Depth
                  </label>
                  <select
                    id="scan-depth"
                    value={depth}
                    onChange={(e) => setDepth(parseInt(e.target.value))}
                    className="input-field bg-ink-50 border-ink-200/30 text-white font-mono text-sm py-3 sm:py-4"
                    disabled={loading}
                  >
                    <option value={1} className="bg-ink">1 — Shallow Scan</option>
                    <option value={2} className="bg-ink">2 — Standard Scan</option>
                    <option value={3} className="bg-ink">3 — Deep Scan</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="scan-threads" className="label text-ink-faint text-xs uppercase tracking-widest mb-2">
                    <Zap className="w-3 h-3 inline mr-1" />
                    Thread Concurrency
                  </label>
                  <select
                    id="scan-threads"
                    value={threads}
                    onChange={(e) => setThreads(parseInt(e.target.value))}
                    className="input-field bg-ink-50 border-ink-200/30 text-white font-mono text-sm py-3 sm:py-4"
                    disabled={loading}
                  >
                    {[1, 2, 3, 5, 8, 10].map((t) => (
                      <option key={t} value={t} className="bg-ink">{t} Threads</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Advanced Settings */}
              <div className="pt-4 border-t border-ink-200/20">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((prev) => !prev)}
                  className="text-xs sm:text-sm font-mono text-ink-faint hover:text-white transition-colors flex items-center gap-2"
                >
                  <Radar className="w-4 h-4" />
                  {showAdvanced ? 'Hide' : 'Show'} Advanced Settings
                </button>

                <AnimatePresence>
                  {showAdvanced && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-4 space-y-4"
                    >
                      <div className="grid lg:grid-cols-2 gap-4">
                        <div>
                          <label className="label text-ink-faint text-xs uppercase tracking-widest mb-2">
                            Custom Headers (JSON)
                          </label>
                          <textarea
                            value={headersJson}
                            onChange={(e) => setHeadersJson(e.target.value)}
                            placeholder='{"Authorization": "Bearer ...", "X-Api-Key": "..."}'
                            className="input-field bg-ink-50 border-ink-200/30 text-white font-mono text-xs min-h-[120px]"
                            disabled={loading}
                          />
                        </div>
                        <div>
                          <label className="label text-ink-faint text-xs uppercase tracking-widest mb-2">
                            Cookies (JSON)
                          </label>
                          <textarea
                            value={cookiesJson}
                            onChange={(e) => setCookiesJson(e.target.value)}
                            placeholder='{"sessionid": "abc123", "csrftoken": "..."}'
                            className="input-field bg-ink-50 border-ink-200/30 text-white font-mono text-xs min-h-[120px]"
                            disabled={loading}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <label className="label text-ink-faint text-xs uppercase tracking-widest mb-2">
                            Login Macro (JSON)
                          </label>
                          <button
                            type="button"
                            onClick={() => setLoginMacroJson(
                              '{"steps":[{"method":"POST","url":"https://target.internal/login","data":{"username":"demo","password":"demo"}}]}'
                            )}
                            className="text-[10px] sm:text-xs font-mono text-accent hover:text-white transition-colors"
                          >
                            Insert Example
                          </button>
                        </div>
                        <textarea
                          value={loginMacroJson}
                          onChange={(e) => setLoginMacroJson(e.target.value)}
                          placeholder='{"steps": [{"method": "POST", "url": "https://.../login", "data": {"user": "...", "pass": "..."}}]}'
                          className="input-field bg-ink-50 border-ink-200/30 text-white font-mono text-xs min-h-[140px]"
                          disabled={loading}
                        />
                        <p className="text-[10px] text-ink-muted mt-2 font-mono">
                          Macro runs before crawling and adds the resulting cookies to the session.
                        </p>
                      </div>

                      <div>
                        <label className="label text-ink-faint text-xs uppercase tracking-widest mb-2">
                          Engines (comma separated)
                        </label>
                        <input
                          type="text"
                          value={enginesCsv}
                          onChange={(e) => setEnginesCsv(e.target.value)}
                          className="input-field bg-ink-50 border-ink-200/30 text-white font-mono text-xs"
                          placeholder="SQLi,XSS,CSRF,Headers,LFI,SSRF"
                          disabled={loading}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-accent w-full py-3 sm:py-4 mt-3 sm:mt-4 text-sm sm:text-base relative overflow-hidden group"
              >
                <span className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                {loading ? (
                  <>
                    <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span className="font-mono tracking-wider text-xs sm:text-sm">INITIALIZING_SCAN...</span>
                  </>
                ) : (
                  <>
                    <Radar className="w-4 sm:w-5 sm:h-5" />
                    <span className="font-mono tracking-wider text-xs sm:text-sm">EXECUTE_SCAN</span>
                  </>
                )}
              </button>
            </form>
          </motion.div>

          {/* Progress Card */}
          <AnimatePresence>
            {progress && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="card-dark p-4 sm:p-6 mt-4 sm:mt-6 relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink-50 to-ink z-0" />
                <div className="hex-grid opacity-10 absolute inset-0" />
                
                {/* Radar effect */}
                <div className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 w-20 sm:w-32 h-20 sm:h-32 opacity-20">
                  <div className="w-full h-full border border-accent/30 rounded-full animate-ping" />
                </div>

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 bg-accent rounded-full animate-pulse" />
                      <h3 className="text-xs sm:text-sm font-mono font-semibold text-white tracking-wider">SCAN_STATUS</h3>
                    </div>
                    <span className="text-lg sm:text-2xl font-mono font-bold text-accent">{percent.toString().padStart(2, '0')}%</span>
                  </div>
                  <div className="progress-bar scan-beam mb-3 sm:mb-4 bg-ink-300">
                    <div className="progress-fill" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="text-xs sm:text-sm text-ink-muted font-mono">{progress.message}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Live Vulnerabilities */}
          <AnimatePresence>
            {vulnerabilities.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="card-dark mt-4 sm:mt-6 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-red-900/20 to-ink z-0" />
                
                <div className="relative z-10 px-4 sm:px-6 py-4 sm:py-5 border-b border-ink-200/20 flex items-center justify-between">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <AlertTriangle className="w-4 sm:w-5 h-4 sm:h-5 text-red-400" />
                    <h3 className="text-sm sm:text-base font-display font-semibold text-white">Live Threat Detection</h3>
                  </div>
                  <span className="text-[10px] sm:text-xs font-mono font-bold text-red-400 bg-red-500/20 px-2 sm:px-3 py-1 rounded-full border border-red-500/30">
                    {vulnerabilities.length} THREATS
                  </span>
                </div>
                <div className="divide-y divide-ink-200/10 max-h-[300px] sm:max-h-[400px] overflow-auto">
                  {vulnerabilities.map((v, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="px-4 sm:px-6 py-4 sm:py-5 hover:bg-ink-50/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3 sm:gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 sm:gap-3 mb-1.5 sm:mb-2">
                            <SeverityBadge severity={v.severity} />
                            <span className="text-xs sm:text-sm font-mono font-semibold text-white">{v.type}</span>
                          </div>
                          <p className="text-xs sm:text-sm text-ink-muted mb-1.5 sm:mb-2 leading-relaxed">{v.description}</p>
                          {v.url && (
                            <p className="text-[10px] sm:text-xs text-ink-faint font-mono mt-1 truncate max-w-full">{v.url}</p>
                          )}
                        </div>
                        {v.cvss_score && (
                          <div className="text-center bg-ink-100 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg">
                            <p className="text-sm sm:text-lg font-mono font-bold text-white">{v.cvss_score.toFixed(1)}</p>
                            <p className="text-[9px] sm:text-[10px] text-ink-faint uppercase tracking-wider">CVSS</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* View Report Button */}
          {scanComplete && jobIdRef.current && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-6 sm:mt-8 text-center"
            >
              <button
                onClick={() => navigate(`/report/${jobIdRef.current}`)}
                className="btn-primary bg-accent hover:bg-accent-600 text-sm"
              >
                <FileText className="w-4 h-4" />
                Analyze Full Report
              </button>
            </motion.div>
          )}
        </div>

        {/* Sidebar - Scan Info Panel */}
        <div className="lg:col-span-1">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="card-dark p-4 sm:p-6 sticky top-20 sm:24"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-ink-50 to-ink z-0" />
            
            <div className="relative z-10">
              <h3 className="text-xs font-mono font-bold text-ink-faint uppercase tracking-widest mb-4 sm:mb-6 flex items-center gap-2">
                <Eye className="w-3 h-3" />
                Detection Coverage
              </h3>
              
              <div className="space-y-3 sm:space-y-4">
                {[
                  { name: 'SQL Injection', count: '50+', status: 'active' },
                  { name: 'Cross-Site Scripting', count: '12+', status: 'active' },
                  { name: 'CSRF Detection', count: '8+', status: 'active' },
                  { name: 'Security Headers', count: '7', status: 'active' },
                ].map((item) => (
                  <div key={item.name} className="flex items-center justify-between p-2.5 sm:p-3 bg-ink-50/50 rounded-lg border border-ink-200/20">
                    <span className="text-xs sm:text-sm text-ink-faint">{item.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] sm:text-xs font-mono text-accent">{item.count}</span>
                      <div className="w-1.5 sm:w-2 h-1.5 sm:h-2 bg-green-500 rounded-full animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-ink-200/20">
                <p className="text-[10px] sm:text-xs text-ink-muted mb-2 sm:mb-3 font-mono">DETECTION_ENGINE_STATUS</p>
                <div className="flex items-center gap-2 text-green-400">
                  <div className="w-1.5 sm:w-2 h-1.5 sm:h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-xs sm:text-sm font-mono">ALL SYSTEMS OPERATIONAL</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}