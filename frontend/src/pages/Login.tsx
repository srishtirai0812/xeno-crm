import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const [email, setEmail] = useState('admin@xeno.com');
  const [password, setPassword] = useState('admin123');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/');
    } catch {
      toast.error('Invalid credentials. Try admin@xeno.com / admin123');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950 flex items-center justify-center px-4 py-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(99,102,241,0.22),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(139,92,246,0.18),_transparent_30%)] pointer-events-none bg-motion" />
      <div className="absolute left-[-6rem] top-16 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl opacity-80 pointer-events-none bg-motion" />
      <div className="absolute right-[-5rem] bottom-8 h-64 w-64 rounded-full bg-cyan-500/20 blur-3xl opacity-80 pointer-events-none bg-motion" />
      <div className="absolute inset-x-0 top-14 h-40 bg-white/10 blur-3xl opacity-60 dark:bg-slate-700/20 bg-motion" />

      <div className="relative w-full max-w-5xl grid gap-8 lg:grid-cols-[1.2fr_0.8fr] items-center">
        <div className="rounded-[2rem] border border-white/10 bg-white/10 backdrop-blur-xl p-8 text-white shadow-2xl shadow-black/20 ring-1 ring-white/10 hover-lift">
          <div className="mb-8 inline-flex items-center gap-3">
            <div className="w-14 h-14 rounded-3xl bg-gradient-to-br from-xeno-500 to-violet-500 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <Sparkles size={26} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Welcome to Xeno CRM</h1>
              <p className="text-sm text-slate-200/80 mt-1">AI-powered customer engagement with next-gen campaign intelligence.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-white/10 p-5 shadow-inner shadow-white/5">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-300">Fast setup</p>
              <p className="mt-3 text-sm text-slate-100">Sign in instantly and start managing customers, campaigns, and segments.</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/10 p-5 shadow-inner shadow-white/5">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-300">Smart AI</p>
              <p className="mt-3 text-sm text-slate-100">Get churn insights, campaign suggestions, and intelligent engagement ideas.</p>
            </div>
          </div>

          <div className="mt-8 rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-lg shadow-black/40">
            <h2 className="text-lg font-semibold text-white">Ready to grow your brand?</h2>
            <p className="mt-2 text-sm text-slate-300">Sign in to take full control of your CRM workflows and customer journeys.</p>
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/10 bg-white/95 shadow-2xl shadow-black/10 p-8 dark:bg-slate-900 dark:border-slate-700 hover-lift transition-transform">
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">Sign in</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Use the demo credentials below to explore Xeno CRM today.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Email address</label>
              <input
                type="email"
                className="input w-full bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@xeno.com"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input w-full pr-10 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-300 dark:hover:text-slate-100"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-3 text-sm font-semibold"
            >
              {loading ? 'Signing in…' : 'Sign in to Xeno'}
            </button>
          </form>

          <div className="mt-6 rounded-3xl border border-slate-200/70 bg-slate-50 px-4 py-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
            <p className="font-medium text-slate-900 dark:text-slate-100">Demo credentials</p>
            <p className="mt-1 font-mono">admin@xeno.com / admin123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
