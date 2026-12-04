import React, { useState } from 'react';
import {
  ShieldAlert,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  KeyRound,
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
    // Slight authentic delay for security feeling
    setTimeout(() => {
      const result = login(email, password);
      setIsLoading(false);
      if (result.success) {
        onLoginSuccess();
      } else {
        setErrorMessage(result.error || 'Authentication rejected. Check credentials.');
      }
    }, 450);
  };

  // Demo credential autofillers for quick test review
  const handleFillDemo = (type: 'SUPER_ADMIN' | 'MATCH_ADMIN') => {
    if (type === 'SUPER_ADMIN') {
      setEmail('infinitylanka.lk@gmail.com');
      setPassword('SuperAdmin2026!');
    } else {
      setEmail('referee@whispersofwar.lk');
      setPassword('MatchAdmin2026!');
    }
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4 relative selection:bg-[#C1121F] selection:text-white overflow-hidden">
      {/* Background Ambience */}
      <div
        aria-hidden="true"
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-[#C1121F]/15 rounded-full blur-[140px] pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-20 -right-20 w-[400px] h-[300px] bg-[#780000]/20 rounded-full blur-[120px] pointer-events-none"
      />

      <div className="w-full max-w-md relative z-10">
        {/* Esports Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C1121F] to-[#780000] shadow-[0_0_30px_rgba(193,18,31,0.5)] border border-[#E63946]/40 mb-4">
            <ShieldAlert className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wider font-display text-white">
            WHISPERS OF WAR
          </h1>
          <p className="text-xs font-semibold tracking-widest text-[#E63946] uppercase mt-1">
            INFINITY LK ESPORTS • ADMINISTRATION PORTAL
          </p>
        </div>

        {/* Login Form Container */}
        <div className="bg-[#0C0C0C]/90 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative">
          {/* Subtle top crimson border line */}
          <div className="absolute top-0 left-8 right-8 h-[2px] bg-gradient-to-r from-transparent via-[#E63946] to-transparent" />

          <div className="mb-6">
            <h2 className="text-base font-bold text-white uppercase tracking-wider">
              AUTHENTICATE IDENTITY
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-1">
              Sign in with your verified tournament credentials to access role-gated operations.
            </p>
          </div>

          {/* Error Alert Box */}
          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#2D0609] border border-[#C1121F]/60 text-xs text-[#FFA4A4] flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-[#E63946] flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Administrator Email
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
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-[#52525B] text-sm focus:outline-none focus:border-[#E63946] focus:ring-1 focus:ring-[#E63946] transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">
                  Secure Password
                </label>
              </div>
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
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-[#52525B] text-sm focus:outline-none focus:border-[#E63946] focus:ring-1 focus:ring-[#E63946] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#71717A] hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              id="admin-login-submit-button"
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#C1121F] to-[#780000] hover:from-[#E63946] hover:to-[#8B0000] text-white font-extrabold uppercase tracking-widest text-xs shadow-[0_0_25px_rgba(193,18,31,0.4)] transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              {isLoading ? (
                <span>VERIFYING CREDENTIALS...</span>
              ) : (
                <>
                  <span>LOGIN TO WORKSPACE</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Credentials Panel for Testers */}
          <div className="mt-8 pt-5 border-t border-white/[0.08]">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider mb-2.5">
              <KeyRound className="w-3.5 h-3.5 text-[#E63946]" />
              <span>One-Click Test Profiles</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleFillDemo('SUPER_ADMIN')}
                className="p-2 rounded-lg bg-[#141414] hover:bg-[#1A1A1A] border border-[#C1121F]/30 hover:border-[#C1121F] text-left transition-all text-xs"
              >
                <div className="font-bold text-white text-[11px]">SUPER_ADMIN</div>
                <div className="text-[10px] text-[#A1A1AA] truncate">Full Authority</div>
              </button>

              <button
                type="button"
                onClick={() => handleFillDemo('MATCH_ADMIN')}
                className="p-2 rounded-lg bg-[#141414] hover:bg-[#1A1A1A] border border-amber-500/30 hover:border-amber-500 text-left transition-all text-xs"
              >
                <div className="font-bold text-amber-400 text-[11px]">MATCH_ADMIN</div>
                <div className="text-[10px] text-[#A1A1AA] truncate">Results & Ref</div>
              </button>
            </div>
          </div>
        </div>

        {/* Back Link */}
        <div className="text-center mt-6">
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-xs text-[#A1A1AA] hover:text-white transition-colors"
          >
            ← Return to Whispers of War Public Site
          </button>
        </div>
      </div>
    </div>
  );
};
