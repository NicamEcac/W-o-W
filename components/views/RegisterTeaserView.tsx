import React from 'react';
import { PageContainer, SectionTitle, GlassCard, Badge, StatusBadge } from '@/components/ui';
import { Users, FileText, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';

export const RegisterTeaserView: React.FC = () => {
  return (
    <div className="w-full py-10">
      <PageContainer>
        <SectionTitle
          badge="SQUAD REGISTRATION"
          title="REGISTRATION PORTAL"
          subtitle="Prepare your Mobile Legends competitive lineup for Whispers of War."
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Info Card */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <GlassCard variant="glow" className="p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4 mb-4">
                <StatusBadge status="open" />
                <Badge variant="outline">MAX 64 SQUADS</Badge>
              </div>

              <h3 className="text-2xl font-bold uppercase tracking-tight text-white font-display">
                PHASE 1 ARCHITECTURE READY
              </h3>
              <p className="mt-3 text-sm text-[#A1A1AA] leading-relaxed">
                The persistent architecture and design system for Whispers of War is locked.
                As requested in Part 1 specifications, the dynamic squad registration system,
                validation engine, and Google integration will be deployed in Part 2.
              </p>

              <div className="mt-6 pt-6 border-t border-white/[0.08]">
                <h4 className="text-xs font-bold uppercase tracking-widest text-[#FFFFFF] font-display mb-3">
                  PRE-REGISTRATION CHECKLIST FOR CAPTAINS
                </h4>

                <div className="space-y-3">
                  {[
                    'Confirm your team name, tag (3-5 characters), and squad logo.',
                    'Collect all 5 starting player MLBB In-Game Names (IGN), numeric IDs, and 4-digit Zone IDs.',
                    'Optional: designate 1 substitute player with verified account credentials.',
                    'Ensure team captain is active on Telegram for tournament announcements and check-in.',
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-sm text-[#A1A1AA]">
                      <CheckCircle2 className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Sidebar Status Card */}
          <div className="flex flex-col gap-6">
            <GlassCard variant="surface" className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-lg bg-[#7F1D1D]/20 border border-[#C1121F]/40 flex items-center justify-center text-[#E63946]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold uppercase text-white font-display">
                    PART 2 LAUNCHPAD
                  </h4>
                  <span className="text-xs text-[#A1A1AA]">Infinity LK Esports</span>
                </div>
              </div>

              <p className="text-xs text-[#A1A1AA] leading-relaxed mb-4">
                The full multi-step registration workflow with player credential validation,
                captain authentication, and automated confirmation will be introduced in Part 2.
              </p>

              <div className="p-3.5 rounded-lg bg-[#050505] border border-white/10 text-xs text-[#71717A]">
                <span className="text-[#E63946] font-semibold block mb-1">STRICT PROTOCOL</span>
                No unrequested fake submissions are mounted. Real persistent storage pipelines will be hooked directly in sequential parts.
              </div>
            </GlassCard>
          </div>
        </div>
      </PageContainer>
    </div>
  );
};
