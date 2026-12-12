import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  HeartHandshake,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialIntent =
    searchParams.get('intent') === 'volunteer' ? 'volunteer' : 'help';

  const [intent, setIntent] = useState<'help' | 'volunteer'>(initialIntent);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setError(null);
  }, [mode]);

  if (user) {
    const destination =
      (location.state as { from?: string } | null)?.from || '/app/dashboard';
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your name so neighbours know how to address you.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          role: intent === 'volunteer' ? 'Volunteer' : 'Citizen',
          areaName: neighbourhood.trim() || 'Oakridge Neighbourhood',
        });
      }
      const destination =
        (location.state as { from?: string } | null)?.from || '/app/dashboard';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Authentication failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9F5] flex flex-col justify-between px-4 sm:px-6 lg:px-8 py-8">
      <div className="mx-auto w-full max-w-6xl flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#252525] hover:text-[#FF671A] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to GoodNeighbour
        </Link>
        <Link to="/" aria-label="GoodNeighbour Home">
          <Logo size="sm" />
        </Link>
      </div>

      <main className="mx-auto w-full max-w-5xl my-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Context Panel */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-5 space-y-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF0E6] border border-[#FF671A]/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#FF671A]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {mode === 'login' ? 'Welcome Back' : 'Join Your Neighbourhood'}
          </span>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#171717] leading-tight">
            {mode === 'login'
              ? 'Sign in to your local community hub.'
              : 'Every connection makes your block stronger.'}
          </h1>

          <p className="text-sm sm:text-base text-[#777777] leading-relaxed">
            {mode === 'login'
              ? 'Check your active help requests, respond to neighbour messages, or update your volunteer availability.'
              : 'Create your GoodNeighbour profile to request nearby help, lend useful items, or volunteer skills on your own schedule.'}
          </p>

          <div className="space-y-3 pt-2">
            {[
              {
                icon: MapPin,
                text: 'Approximate neighbourhood radius only—exact addresses stay private.',
              },
              {
                icon: ShieldCheck,
                text: 'Transparent profiles, community guidelines, and user-controlled privacy.',
              },
              {
                icon: HeartHandshake,
                text: 'Built for people. Powered by community.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="flex items-start gap-3 text-sm text-[#252525]">
                  <Icon className="w-4 h-4 text-[#FF671A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Right Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="lg:col-span-7 rounded-[28px] border border-[#F0E5DE] bg-white p-6 sm:p-9 shadow-[0_24px_50px_-15px_rgba(23,23,23,0.1)]"
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#F0E5DE]">
              <h2 className="font-display text-xl font-bold text-[#171717]">
                {mode === 'login' ? 'Log In' : 'Get Started'}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0E6] px-2.5 py-1 text-[11px] font-semibold text-[#FF671A]">
                Secure JWT Auth
              </span>
            </div>

            {mode === 'signup' && (
              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#777777]">
                  How would you like to start?
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIntent('help')}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                      intent === 'help'
                        ? 'border-[#FF671A] bg-[#FFF0E6] text-[#FF671A]'
                        : 'border-[#F0E5DE] bg-[#FFF9F5] text-[#252525] hover:border-[#FF671A]/40'
                    }`}
                  >
                    Find Community Help
                  </button>
                  <button
                    type="button"
                    onClick={() => setIntent('volunteer')}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                      intent === 'volunteer'
                        ? 'border-[#FF671A] bg-[#FFF0E6] text-[#FF671A]'
                        : 'border-[#F0E5DE] bg-[#FFF9F5] text-[#252525] hover:border-[#FF671A]/40'
                    }`}
                  >
                    Volunteer &amp; Share
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="gn-name"
                    className="block text-xs font-semibold text-[#252525] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="gn-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-3 text-sm text-[#171717] placeholder:text-[#777777]/70 focus:border-[#FF671A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF671A]/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gn-area"
                    className="block text-xs font-semibold text-[#252525] mb-1.5"
                  >
                    Neighbourhood / Area
                  </label>
                  <input
                    id="gn-area"
                    type="text"
                    value={neighbourhood}
                    onChange={(e) => setNeighbourhood(e.target.value)}
                    placeholder="e.g. Oakridge"
                    className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-3 text-sm text-[#171717] placeholder:text-[#777777]/70 focus:border-[#FF671A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF671A]/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="gn-email"
                className="block text-xs font-semibold text-[#252525] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="gn-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-3 text-sm text-[#171717] placeholder:text-[#777777]/70 focus:border-[#FF671A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF671A]/20"
              />
            </div>

            <div>
              <label
                htmlFor="gn-password"
                className="block text-xs font-semibold text-[#252525] mb-1.5"
              >
                Password
              </label>
              <input
                id="gn-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-3 text-sm text-[#171717] placeholder:text-[#777777]/70 focus:border-[#FF671A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF671A]/20"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF671A] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#FF671A]/25 hover:bg-[#E9560D] disabled:opacity-70 transition-all cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                <>
                  {mode === 'login' ? 'Log In to GoodNeighbour' : 'Create Account'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="text-center text-xs text-[#777777]">
              {mode === 'login' ? (
                <>
                  New to GoodNeighbour?{' '}
                  <Link
                    to="/get-started"
                    className="font-semibold text-[#FF671A] hover:underline"
                  >
                    Get Started
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-[#FF671A] hover:underline"
                  >
                    Log In
                  </Link>
                </>
              )}
            </p>
          </form>
        </motion.div>
      </main>

      <footer className="mx-auto w-full max-w-6xl text-center text-xs text-[#777777]">
        Building stronger communities, one connection at a time.
      </footer>
    </div>
  );
};
