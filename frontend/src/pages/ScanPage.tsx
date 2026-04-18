import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { scanApi } from '../services/api';
import { connectSocket, onProgress, onVulnerability, onComplete, disconnectSocket } from '../services/socket';

interface JobProgress {
  jobId: string;
  status: string;
  message: string;
}

interface Vulnerability {
  jobId: string;
  severity: string;
  type: string;
  url: string;
}

export default function ScanPage() {
  const [targetUrl, setTargetUrl] = useState('');
  const [depth, setDepth] = useState(2);
  const [threads, setThreads] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [jobId, setJobId] = useState('');
  const [progress, setProgress] = useState<JobProgress | null>(null);
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const { token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    const socket = connectSocket(token);

    const handleProgress = (data: JobProgress) => {
      setProgress(data);
    };

    const handleVulnerability = (data: Vulnerability) => {
      setVulnerabilities(prev => [...prev, data]);
    };

    const handleComplete = () => {
      setLoading(false);
      navigate(`/report/${jobId}`);
    };

    onProgress(handleProgress);
    onVulnerability(handleVulnerability);
    onComplete(handleComplete);

    return () => {
      disconnectSocket();
    };
  }, [token, navigate, jobId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setProgress(null);
    setVulnerabilities([]);

    try {
      const { data } = await scanApi.create(targetUrl, depth, threads);
      setJobId(data.jobId);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to start scan');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-gray-800 text-white p-4">
        <div className="container mx-auto flex justify-between items-center">
          <Link to="/" className="text-xl font-bold">AstraNet</Link>
          <Link to="/" className="text-gray-300 hover:text-white">
            Dashboard
          </Link>
        </div>
      </nav>

      <div className="container mx-auto p-6">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white p-6 rounded-lg shadow">
            <h1 className="text-2xl font-bold mb-6">Start New Scan</h1>

            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">Target URL</label>
                <input
                  type="url"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  disabled={loading}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-gray-700 mb-2">Crawl Depth (1-3)</label>
                  <input
                    type="number"
                    value={depth}
                    onChange={(e) => setDepth(parseInt(e.target.value))}
                    min={1}
                    max={3}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={loading}
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-2">Threads (1-10)</label>
                  <input
                    type="number"
                    value={threads}
                    onChange={(e) => setThreads(parseInt(e.target.value))}
                    min={1}
                    max={10}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Scanning...' : 'Start Scan'}
              </button>
            </form>

            {progress && (
              <div className="mt-6 p-4 bg-gray-100 rounded-lg">
                <h3 className="font-bold mb-2">Progress</h3>
                <p className="text-gray-700">{progress.message}</p>
                {progress.status === 'scanning' && (
                  <div className="w-full bg-gray-300 rounded-full h-2 mt-2">
                    <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{ width: '50%' }} />
                  </div>
                )}
              </div>
            )}

            {vulnerabilities.length > 0 && (
              <div className="mt-6">
                <h3 className="font-bold mb-2">Vulnerabilities Found</h3>
                <ul className="space-y-2">
                  {vulnerabilities.map((v, i) => (
                    <li key={i} className={`p-2 rounded ${
                      v.severity === 'critical' ? 'bg-red-100' :
                      v.severity === 'high' ? 'bg-orange-100' :
                      'bg-yellow-100'
                    }`}>
                      <span className="font-bold">{v.severity.toUpperCase()}</span>: {v.type} at {v.url}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}