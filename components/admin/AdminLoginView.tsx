import React, { useState } from 'react';
import {
  ShieldAlert,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';

interface AdminLoginViewProps {
  onLoginSuccess: () => void;
  onNavigateHome: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  onLoginSuccess,
  onNavigateHome,
}) => {
  const { login } = useAdminStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both administrative email and password.');
      return;
    }

    setIsLoading(true);
    login(email, password)
      .then((result) => {
        if (result.success) {
          onLoginSuccess();
        } else {
          setErrorMessage(result.error || 'Authentication rejected. Check credentials.');
        }
      })
      .finally(() => setIsLoading(false));
  };

  const inputCls =
    'w-full pl-10 pr-4 h-12 bg-black/60 border border-white/10 text-white placeholder-[#52525B] text-sm tracking-wide focus:outline-none focus:border-[#E63946] transition-all';

  return (
    <div className="min-h-screen bg-[#050505] grid lg:grid-cols-[1.1fr_1fr] selection:bg-[#C1121F] selection:text-white overflow-hidden">
      {/* Brand side */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 overflow-hidden isolate border-r border-white/[0.06]">
        <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-60 -z-10" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-br from-[#F0283A] via-[#C1121F] to-[#4A070D]"
          style={{ clipPath: 'polygon(38% 0, 100% 0, 100% 100%, 6% 100%)' }}
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/30" style={{ clipPath: 'polygon(74% 0, 84% 0, 50% 100%, 40% 100%)' }} />
        <div aria-hidden="true" className="absolute left-[35%] top-[15%] w-[55%] h-[70%] rounded-full bg-black/50 blur-[70px] -z-10" />
        <img
          src="/assets/brand/wow-mark.png"
          alt=""
          aria-hidden="true"
          className="absolute right-[10%] top-1/2 -translate-y-1/2 h-[68%] w-auto animate-wow-mark [filter:drop-shadow(0_35px_45px_rgba(0,0,0,0.9))] -z-10"
        />
        <div className="flex items-center gap-3">
          <img src="/assets/brand/wow-mark.png" alt="" className="h-10 w-auto" />
          <span className="font-tech text-sm font-bold tracking-[0.2em] uppercase text-white">Whispers of War</span>
        </div>
        <div>
          <p className="flex items-center gap-3 font-tech text-sm font-bold tracking-[0.25em] uppercase text-[#E63946]">
            Restricted access <span className="h-[2px] w-14 bg-[#E63946]" />
          </p>
          <h1 className="mt-3 font-impact uppercase text-white text-8xl xl:text-9xl leading-[0.86]">
            COMMAND
            <br />
            CENTER
          </h1>
          <p className="mt-6 max-w-sm font-tech text-sm uppercase tracking-[0.14em] leading-relaxed text-[#A1A1AA]">
            Infinity LK Esports tournament operations. Registrations, results, brackets and broadcasts.
          </p>
        </div>
        <p className="font-tech text-[10px] tracking-[0.24em] uppercase text-[#52525B]">© 2026 Infinity LK Esports</p>
      </div>

      {/* Form side */}
      <div className="relative flex flex-col items-center justify-center p-5 sm:p-10">
        <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-40 lg:hidden" />
        <div className="relative w-full max-w-md">
          {/* Mobile brand */}
          <div className="lg:hidden text-center mb-8">
            <img src="/assets/brand/wow-mark.png" alt="" className="h-20 w-auto mx-auto mb-4 drop-shadow-[0_0_24px_rgba(225,29,46,0.5)]" />
            <h1 className="font-impact text-5xl uppercase text-white leading-none">COMMAND CENTER</h1>
            <p className="font-tech text-[11px] font-bold tracking-[0.24em] text-[#E63946] uppercase mt-2">Whispers of War · Admin</p>
          </div>

          <div className="relative bg-[#0A0A0A] border border-white/[0.08] p-6 sm:p-8">
            <span aria-hidden="true" className="absolute top-0 left-0 h-[3px] w-1/3 bg-[#E11D2E]" />
            <span aria-hidden="true" className="absolute bottom-3 right-3 w-3 h-3 border-b border-r border-white/25" />

            <div className="mb-7">
              <p className="font-tech text-[11px] font-bold tracking-[0.26em] uppercase text-[#E63946]">Sign in</p>
              <h2 className="mt-1 font-impact text-4xl uppercase text-white leading-none">Authenticate</h2>
              <p className="font-tech text-xs text-[#A1A1AA] mt-2 tracking-wide">
                Use your tournament admin email and password.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-5 p-3.5 bg-[#2D0609] border border-[#C1121F]/60 border-l-2 border-l-[#E11D2E] text-xs text-[#FFA4A4] flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-[#E63946] flex-shrink-0 mt-0.5" />
                <div className="leading-relaxed">{errorMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="admin-login-email" className="block font-tech text-[10px] font-bold uppercase tracking-[0.24em] text-[#A1A1AA] mb-2">
                  Administrator email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#71717A]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="admin-login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@whispersofwar.lk"
                    required
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-login-password" className="block font-tech text-[10px] font-bold uppercase tracking-[0.24em] text-[#A1A1AA] mb-2">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#71717A]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    className={inputCls + ' pr-10'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#71717A] hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                id="admin-login-submit-button"
                type="submit"
                disabled={isLoading}
                className="wow-sweep w-full mt-2 h-13 py-4 px-4 bg-[#E11D2E] hover:bg-[#F0283A] text-white font-tech font-bold uppercase tracking-[0.22em] text-xs shadow-[0_12px_40px_-12px_rgba(225,29,46,0.8)] transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 16px) 100%, 0 100%)' }}
              >
                {isLoading ? (
                  <span>Verifying…</span>
                ) : (
                  <>
                    <span>Enter workspace</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="text-center mt-6">
            <button
              type="button"
              onClick={onNavigateHome}
              className="font-tech text-[11px] font-bold uppercase tracking-[0.2em] text-[#71717A] hover:text-white transition-colors"
            >
              ← Back to public site
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
