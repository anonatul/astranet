import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import { Shield, UserPlus, Lock, User, Mail, Scan } from 'lucide-react';

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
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
      const { data } = await authApi.register(username, email, password);
      login(data.user, data.token);
      navigate('/');
    } catch (err: any) {
      const msg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Registration failed';
      setError(msg);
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
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-green-500/[0.03] rounded-full blur-3xl" />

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
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-full text-xs font-mono text-green-600 mb-4">
            <Scan className="w-3 h-3" />
            <span>new_user_v1.0</span>
          </div>
          <h1 className="text-3xl font-display font-bold text-ink tracking-tight">
            Create account
          </h1>
          <p className="text-ink-muted mt-2">Start scanning with AstraNet</p>
        </div>

        <div className="card p-8">
          {error && (
            <div className="alert-error mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="reg-username" className="label">Username</label>
              <div className="relative group">
                <div className="absolute left-0 top-0 bottom-0 w-12 bg-cream-100 border border-cream-200 rounded-l-xl flex items-center justify-center group-focus-within:border-green-500/30 group-focus-within:ring-2 group-focus-within:ring-green-500/10 transition-all duration-200">
                  <User className="w-4 h-4 text-ink-faint group-focus-within:text-green-600 transition-colors" />
                </div>
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-field pl-14 pr-4"
                  placeholder="choose_username"
                  required
                  minLength={3}
                  maxLength={30}
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="label">Email</label>
              <div className="relative group">
                <div className="absolute left-0 top-0 bottom-0 w-12 bg-cream-100 border border-cream-200 rounded-l-xl flex items-center justify-center group-focus-within:border-green-500/30 group-focus-within:ring-2 group-focus-within:ring-green-500/10 transition-all duration-200">
                  <Mail className="w-4 h-4 text-ink-faint group-focus-within:text-green-600 transition-colors" />
                </div>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-14 pr-4"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="label">Password</label>
              <div className="relative group">
                <div className="absolute left-0 top-0 bottom-0 w-12 bg-cream-100 border border-cream-200 rounded-l-xl flex items-center justify-center group-focus-within:border-green-500/30 group-focus-within:ring-2 group-focus-within:ring-green-500/10 transition-all duration-200">
                  <Lock className="w-4 h-4 text-ink-faint group-focus-within:text-green-600 transition-colors" />
                </div>
                <input
                  id="reg-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-14 pr-4"
                  placeholder="••••••••"
                  required
                  minLength={6}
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
                  <UserPlus className="w-4 h-4" />
                  Create account
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-8 text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <Link to="/login" className="text-accent font-semibold hover:text-accent-600 transition-colors">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}