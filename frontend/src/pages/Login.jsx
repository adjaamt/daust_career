import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Mail, Lock, Eye, EyeOff
} from 'lucide-react';

const Login = ({ onLoginSuccess }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Point to backend server
      const res = await axios.post('http://localhost:5000/api/auth/login', { email, password });
      const { token, user } = res.data;

      // Persist in local storage
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      // Setup axios default authorization header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      // Notify App.jsx
      onLoginSuccess(user);

      // Redirect based on role
      if (user.role === 'STUDENT') {
        navigate('/student/profile');
      } else if (user.role === 'ORG_REP') {
        navigate('/org/jobs');
      } else if (user.role === 'PROF_SUPERVISOR') {
        navigate('/supervisor/verify');
      } else if (user.role === 'ACAD_SUPERVISOR') {
        navigate('/professor/acknowledge');
      } else if (user.role === 'CAREER_STAFF') {
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      console.error('[Login.jsx] error:', err);
      const errMsg = err.response?.data?.message || 'Login failed. Please check credentials.';
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 relative overflow-hidden">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-sm relative overflow-hidden">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-8 relative z-10">
          <h2 className="text-3.5xl font-black font-sans tracking-tight text-slate-800 flex flex-col items-center select-none leading-none gap-0.5">
            DAUST 
            <span className="text-indigo-600 transform -skew-x-12 inline-block italic font-black text-2xl tracking-wide uppercase mt-1">Career</span>
          </h2>
          <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase mt-2">Placement & Tracking Portal</p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Corporate or University Email</label>
            <div className="relative flex items-center">
              <Mail className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@mydaust.org or partner.com"
                className="w-full pl-12 pr-4 py-3.5 glass-input rounded-2xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Security Password</label>
            <div className="relative flex items-center">
              <Lock className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-12 pr-12 py-3.5 glass-input rounded-2xl text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 text-slate-400 hover:text-slate-600 cursor-pointer animate-none flex items-center justify-center"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl font-semibold glass-btn-primary cursor-pointer text-sm tracking-wide mt-6 flex items-center justify-center disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;

