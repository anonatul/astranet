import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

interface Vulnerability {
  id: string;
  severity: string;
}

interface ScanJob {
  job_id: string;
  scan_time: string | null;
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<ScanJob[]>([]);
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [, forceUpdate] = useState({});

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const chartData = {
    labels: ['Critical', 'High', 'Medium', 'Low', 'Info'],
    datasets: [
      {
        data: [
          vulnerabilities.filter(v => v.severity === 'critical').length,
          vulnerabilities.filter(v => v.severity === 'high').length,
          vulnerabilities.filter(v => v.severity === 'medium').length,
          vulnerabilities.filter(v => v.severity === 'low').length,
          vulnerabilities.filter(v => v.severity === 'info').length,
        ],
        backgroundColor: ['#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#6b7280'],
        borderWidth: 0,
      },
    ],
  };

  const totalVulns = vulnerabilities.length;
  const critical = vulnerabilities.filter(v => v.severity === 'critical').length;
  const high = vulnerabilities.filter(v => v.severity === 'high').length;

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-gray-800 text-white p-4">
        <div className="container mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold">AstraNet</h1>
          <div className="flex items-center gap-4">
            <span>Welcome, {user?.username}</span>
            <button
              onClick={logout}
              className="bg-red-600 px-4 py-2 rounded hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto p-6">
        <div className="flex gap-4 mb-6">
          <Link
            to="/scan"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
          >
            + New Scan
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-gray-500 text-sm">Total Vulnerabilities</h3>
            <p className="text-3xl font-bold">{totalVulns}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-gray-500 text-sm">Critical</h3>
            <p className="text-3xl font-bold text-red-600">{critical}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-gray-500 text-sm">High</h3>
            <p className="text-3xl font-bold text-orange-600">{high}</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-lg font-bold mb-4">Vulnerability Distribution</h2>
            <div className="h-64">
              <Pie data={chartData} />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-lg font-bold mb-4">Recent Scans</h2>
            {jobs.length === 0 ? (
              <p className="text-gray-500">No scans yet. Start your first scan!</p>
            ) : (
              <ul className="space-y-2">
                {jobs.map(job => (
                  <li key={job.job_id} className="border-b pb-2">
                    <Link to={`/report/${job.job_id}`} className="text-blue-600 hover:underline">
                      {job.job_id}
                    </Link>
                    <span className="text-gray-500 text-sm ml-2">
                      {job.scan_time ? new Date(job.scan_time).toLocaleDateString() : 'Pending'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}