import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import { Shield, LogIn, User, Lock, Scan } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await authApi.login(username, password);
      login(data.user, data.token);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 relative overflow-hidden">
      {/* Subtle diagonal background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-cream" />
        <div className="absolute inset-0" style={{
          backgroundImage: `repeating-linear-gradient(
            45deg,
            transparent,
            transparent 35px,
            rgba(99, 102, 241, 0.02) 35px,
            rgba(99, 102, 241, 0.02) 70px
          )`
        }} />
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent/[0.03] rounded-full blur-3xl" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-block">
            <div className="w-14 h-14 bg-ink rounded-xl flex items-center justify-center mx-auto mb-6 shadow-card-dark transition-transform hover:scale-105">
              <Shield className="w-7 h-7 text-white" strokeWidth={2} />
            </div>
          </Link>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-accent/10 border border-accent/20 rounded-full text-xs font-mono text-accent mb-4">
            <Scan className="w-3 h-3" />
            <span>auth_system_v1.0</span>
          </div>
          <h1 className="text-3xl font-display font-bold text-ink tracking-tight">
            Welcome back
          </h1>
          <p className="text-ink-muted mt-2">Sign in to continue</p>
        </div>

        <div className="card p-8">
          {error && (
            <div className="alert-error mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-username" className="label">Username or Email</label>
              <div className="relative group">
                <div className="absolute left-0 top-0 bottom-0 w-12 bg-cream-100 border border-cream-200 rounded-l-xl flex items-center justify-center group-focus-within:border-accent/30 group-focus-within:ring-2 group-focus-within:ring-accent/10 transition-all duration-200">
                  <User className="w-4 h-4 text-ink-faint group-focus-within:text-accent transition-colors" />
                </div>
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-field pl-14 pr-4"
                  placeholder="username"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="label">Password</label>
              <div className="relative group">
                <div className="absolute left-0 top-0 bottom-0 w-12 bg-cream-100 border border-cream-200 rounded-l-xl flex items-center justify-center group-focus-within:border-accent/30 group-focus-within:ring-2 group-focus-within:ring-accent/10 transition-all duration-200">
                  <Lock className="w-4 h-4 text-ink-faint group-focus-within:text-accent transition-colors" />
                </div>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-14 pr-4"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  Sign in
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-8 text-center text-sm text-ink-muted">
          Don't have an account?{' '}
          <Link to="/register" className="text-accent font-semibold hover:text-accent-600 transition-colors">
            Create one
          </Link>
        </p>
      </motion.div>
    </div>
  );
}