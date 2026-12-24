import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { isApiConfigured } from '@/config/env';
import { getErrorMessage } from '@/utils/format';
import { Button } from '@/components/shared/Button';
import { Field, inputClass } from '@/components/forms/Field';
import { NoticeBanner } from '@/components/shared/NoticeBanner';

export const LoginPage: React.FC = () => {
  const { isAuthenticated, isDemoMode, login, loginAsDemo } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || password.length < 8) {
      setError('Enter a valid staff email and password (minimum 8 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      toast.success('Welcome back', 'Authenticated to private staff console.');
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials or inactive account.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = (role: 'OWNER' | 'TRAINER') => {
    loginAsDemo(role);
    toast.info(`Signed in as Demo ${role}`, 'Using isolated sample data for UI preview.');
    navigate(from, { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row relative overflow-hidden">
      {/* Subtle monochrome lighting backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_55%_at_25%_20%,rgba(255,255,255,0.07),transparent_60%),radial-gradient(ellipse_60%_45%_at_80%_80%,rgba(255,255,255,0.035),transparent_65%)]"
      />

      {/* Left architectural brand panel */}
      <div className="hidden lg:flex lg:w-[52%] flex-col justify-between p-12 xl:p-16 border-r border-white/8 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-black flex items-center justify-center font-display text-2xl leading-none">
            IL
          </div>
          <div>
            <p className="font-display text-2xl text-white leading-none">Iron Ledger</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mt-1">
              Gym Management System
            </p>
          </div>
        </div>

        <div className="max-w-xl space-y-6">
          <p className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">
            Private Staff Workspace
          </p>
          <h1 className="font-display text-5xl xl:text-6xl text-white leading-[1.06]">
            Precision coaching,{' '}
            <span className="font-display-italic text-zinc-300">structured progress</span>, and
            calm operational control.
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
            Dedicated exclusively to the Gym Owner and Authorised Trainers. Gym members interact
            separately through two-way WhatsApp Business — zero member web logins exist.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs text-zinc-500">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-zinc-400" />
            Owner &amp; Trainer RBAC
          </span>
          <span className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-zinc-400" />
            Private Media &amp; Signed URLs
          </span>
        </div>
      </div>

      {/* Right login card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 relative z-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white text-black flex items-center justify-center font-display text-2xl leading-none">
              IL
            </div>
            <div>
              <p className="font-display text-2xl text-white leading-none">Iron Ledger</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500 mt-0.5">
                Private Staff Console
              </p>
            </div>
          </div>

          <div className="liquid-glass rounded-3xl p-7 sm:p-8">
            <div className="relative z-10 space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-3xl text-white leading-tight">Staff Sign In</h2>
                <p className="text-xs text-zinc-400">
                  Authorised Owner and Trainer accounts only.
                </p>
              </div>

              {!isDemoMode && !isApiConfigured() && (
                <NoticeBanner variant="dependency" title="Backend URL not configured">
                  Set <code className="text-zinc-200">VITE_API_BASE_URL</code> in{' '}
                  <code className="text-zinc-200">.env</code> to connect to the live API, or set{' '}
                  <code className="text-zinc-200">VITE_DEMO_MODE=true</code> for UI preview.
                </NoticeBanner>
              )}

              {isDemoMode && (
                <NoticeBanner variant="info" title="Demo Mode Enabled">
                  Sample data preview is active. No backend API calls will be made.
                </NoticeBanner>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Field label="Staff Email" htmlFor="login-email" required>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="owner@gym.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    required
                  />
                </Field>

                <Field label="Password" htmlFor="login-password" required>
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                    required
                  />
                </Field>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-white/25 bg-zinc-900/90 px-3.5 py-2.5 text-xs text-zinc-100"
                  >
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  isLoading={submitting}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Sign In to Console
                </Button>
              </form>

              {isDemoMode && (
                <div className="pt-5 border-t border-white/10 space-y-2.5">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500 text-center">
                    Quick Demo Preview Access
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button variant="outline" size="sm" onClick={() => handleDemoSignIn('OWNER')}>
                      Demo Owner
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDemoSignIn('TRAINER')}>
                      Demo Trainer
                    </Button>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-zinc-500 text-center leading-relaxed pt-1">
                Gym members do not have website accounts. Workouts, weight logs, holiday requests,
                and progress photos are handled exclusively via WhatsApp Business.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
