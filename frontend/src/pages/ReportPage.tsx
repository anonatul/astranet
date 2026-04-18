import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { scanApi, reportApi } from '../services/api';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

interface Vulnerability {
  id: string;
  severity: string;
  description?: string;
  url?: string;
}

interface JobData {
  jobId: string;
  status: string;
  scanTime?: string;
  vulnerabilities: Vulnerability[];
}

export default function ReportPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState<JobData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportHtml, setReportHtml] = useState('');

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchJob = async () => {
      try {
        const { data } = await scanApi.get(jobId!);
        setJob(data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load report');
      } finally {
        setLoading(false);
      }
    };

    if (jobId) {
      fetchJob();
    }
  }, [jobId, token, navigate]);

  const downloadReport = async (format: 'pdf' | 'html') => {
    try {
      const { data } = await reportApi.get(jobId!, format);
      
      if (format === 'pdf') {
        const url = window.URL.createObjectURL(new Blob([data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `report-${jobId}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        const newWindow = window.open('', '_blank');
        newWindow?.document.write(data);
        newWindow?.document.close();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to download report');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-600">Loading report...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow">
          <p className="text-red-600">{error}</p>
          <Link to="/" className="text-blue-600 hover:underline mt-4 block">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const vulns = job?.vulnerabilities || [];
  const chartData = {
    labels: ['Critical', 'High', 'Medium', 'Low', 'Info'],
    datasets: [
      {
        data: [
          vulns.filter(v => v.severity === 'critical').length,
          vulns.filter(v => v.severity === 'high').length,
          vulns.filter(v => v.severity === 'medium').length,
          vulns.filter(v => v.severity === 'low').length,
          vulns.filter(v => v.severity === 'info').length,
        ],
        backgroundColor: ['#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#6b7280'],
        borderWidth: 0,
      },
    ],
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
        <div className="bg-white p-6 rounded-lg shadow">
          <h1 className="text-2xl font-bold mb-6">Scan Report: {jobId}</h1>

          <div className="flex gap-4 mb-6">
            <button
              onClick={() => downloadReport('pdf')}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              Download PDF
            </button>
            <button
              onClick={() => downloadReport('html')}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              View HTML
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-lg font-bold mb-4">Vulnerability Distribution</h2>
              <div className="h-64">
                <Pie data={chartData} />
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold mb-4">Findings</h2>
              {vulns.length === 0 ? (
                <p className="text-gray-500">No vulnerabilities found.</p>
              ) : (
                <ul className="space-y-2">
                  {vulns.map(v => (
                    <li
                      key={v.id}
                      className={`p-3 rounded ${
                        v.severity === 'critical' ? 'bg-red-100 border-l-4 border-red-500' :
                        v.severity === 'high' ? 'bg-orange-100 border-l-4 border-orange-500' :
                        v.severity === 'medium' ? 'bg-yellow-100 border-l-4 border-yellow-500' :
                        'bg-green-100 border-l-4 border-green-500'
                      }`}
                    >
                      <span className="font-bold uppercase">{v.severity}</span>
                      <p className="text-sm text-gray-600">{v.description}</p>
                      {v.url && <p className="text-sm text-gray-500">{v.url}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}