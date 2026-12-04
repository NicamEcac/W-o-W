import React, { useState } from 'react';
import { PageContainer, SectionTitle, GlassCard } from '@/components/ui';
import { getApprovedPublicTeams, PublicTeam } from '@/lib/tournament/teamsData';
import { useTournamentData } from '@/lib/tournament/store';
import { Users, Search, ShieldCheck, ChevronRight, Swords, Sparkles, Trophy, Flame } from 'lucide-react';

export interface TeamsViewProps {
  onSelectTeam: (teamId: string) => void;
  onNavigateHome?: () => void;
}

export const TeamsView: React.FC<TeamsViewProps> = ({ onSelectTeam }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const teams = getApprovedPublicTeams();
  const { overallStandings, matches } = useTournamentData();

  const filteredTeams = teams.filter((t) =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.tag.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        {/* Header */}
        <SectionTitle
          badge="OFFICIAL DIRECTORY"
          title="APPROVED SQUADS"
          subtitle="All verified and certified competitive rosters competing in the Whispers of War championship."
        />

        {/* Filter bar */}
        <div className="mb-8 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-[#0C0C0C] border border-white/[0.08]">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#71717A]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search approved teams..."
              className="w-full bg-[#141414] border border-white/10 rounded-lg pl-10 pr-4 py-2 text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-[#E63946] transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <ShieldCheck className="w-4 h-4 text-[#E63946]" />
            <span>
              <strong className="text-white font-mono">{filteredTeams.length}</strong> Approved Teams
            </span>
          </div>
        </div>

        {/* Teams Grid */}
        {filteredTeams.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-[#0E0E0E] border border-white/[0.08]">
            <Users className="w-12 h-12 text-[#71717A] mx-auto mb-3 opacity-50" />
            <p className="text-sm text-[#A1A1AA]">No approved squads match your search query.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredTeams.map((team, idx) => (
              <div
                key={`${team.id}-${idx}`}
                onClick={() => onSelectTeam(team.id)}
                className="group relative cursor-pointer overflow-hidden bg-[#0A0A0A] border border-white/[0.08] hover:border-[#E11D2E]/70 p-5 pt-6 transition-all duration-300 hover:shadow-[0_20px_50px_-18px_rgba(225,29,46,0.6)] hover:-translate-y-1 flex flex-col items-center text-center isolate"
              >
                {/* Glow accent */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-36 -z-10 bg-gradient-to-br from-[#E11D2E]/25 via-[#7F1D1D]/10 to-transparent opacity-60 group-hover:opacity-100 transition-opacity pointer-events-none"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 55%, 0 100%)' }}
                />
                <img
                  src="/assets/brand/wow-mark.png"
                  alt=""
                  aria-hidden="true"
                  className="absolute -right-6 -top-6 h-40 w-auto opacity-[0.06] group-hover:opacity-[0.12] transition-opacity -z-10 pointer-events-none"
                />
                <span aria-hidden="true" className="absolute top-3 left-3 font-tech text-[10px] font-bold tracking-[0.2em] text-white/30">
                  #{String(idx + 1).padStart(2, '0')}
                </span>

                {/* Team Logo */}
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 mb-5 bg-[#111] border border-white/10 group-hover:border-[#E63946] p-1.5 flex items-center justify-center overflow-hidden transition-colors shadow-[0_10px_30px_rgba(0,0,0,0.7)]" style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%)' }}>
                  {team.logoUrl ? (
                    <img
                      src={team.logoUrl}
                      alt={team.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-impact text-4xl text-white bg-gradient-to-br from-[#1C1C1E] to-[#0A0A0A]">
                      {team.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Team Name */}
                <h3 className="font-impact text-2xl sm:text-[1.7rem] uppercase leading-none text-white transition-colors line-clamp-1">
                  {team.name}
                </h3>

                {/* Tag / Clan */}
                {team.clanName ? (
                  <p className="font-tech text-[11px] text-[#E63946] mt-2 font-bold tracking-[0.2em] uppercase">{team.clanName}</p>
                ) : (
                  <p className="font-tech text-[11px] text-[#E63946] mt-2 font-bold tracking-[0.25em] uppercase">{team.tag}</p>
                )}

                {/* Quick Performance Summary */}
                {(() => {
                  const s = overallStandings.find(
                    (row) =>
                      row.teamId === team.id ||
                      row.teamName.toLowerCase().trim() === team.name.toLowerCase().trim() ||
                      (team.tag && row.teamTag.toLowerCase().trim() === team.tag.toLowerCase().trim())
                  );

                  const directMatches = matches.filter(
                    (m) =>
                      (m.status === 'COMPLETED' || m.status === 'WALKOVER') &&
                      (m.teamA?.id === team.id ||
                        m.teamB?.id === team.id ||
                        m.teamA?.name?.trim().toLowerCase() === team.name.trim().toLowerCase() ||
                        m.teamB?.name?.trim().toLowerCase() === team.name.trim().toLowerCase() ||
                        (team.tag &&
                          (m.teamA?.tag?.trim().toLowerCase() === team.tag.trim().toLowerCase() ||
                            m.teamB?.tag?.trim().toLowerCase() === team.tag.trim().toLowerCase())))
                  );

                  const directWins = directMatches.filter((m) => {
                    const isTeamA =
                      m.teamA?.id === team.id ||
                      m.teamA?.name?.trim().toLowerCase() === team.name.trim().toLowerCase();
                    const winId = m.winnerId || (m.seriesScoreA > m.seriesScoreB ? m.teamA?.id : m.teamB?.id);
                    if (winId) {
                      return winId === (isTeamA ? m.teamA?.id : m.teamB?.id);
                    }
                    return isTeamA ? m.seriesScoreA > m.seriesScoreB : m.seriesScoreB > m.seriesScoreA;
                  }).length;

                  const playedCount = Math.max(s?.matchesPlayed ?? 0, s?.played ?? 0, directMatches.length);
                  const winsCount = Math.max(s?.wins ?? 0, directWins);
                  const pointsCount = s?.points ?? (winsCount * 3);

                  return (
                    <div className="mt-4 w-full grid grid-cols-3 divide-x divide-white/[0.07] border-y border-white/[0.07] py-2.5 font-tech text-[#A1A1AA]">
                      <div>
                        <span className="text-[#71717A] block text-[9px] font-bold tracking-[0.2em]">PLAYED</span>
                        <strong className="font-impact text-2xl font-normal text-white leading-none">{playedCount}</strong>
                      </div>
                      <div>
                        <span className="text-[#71717A] block text-[9px] font-bold tracking-[0.2em]">WINS</span>
                        <strong className="font-impact text-2xl font-normal text-white leading-none">{winsCount}</strong>
                      </div>
                      <div>
                        <span className="text-[#71717A] block text-[9px] font-bold tracking-[0.2em]">POINTS</span>
                        <strong className="font-impact text-2xl font-normal text-[#FF4D5A] leading-none">{pointsCount}</strong>
                      </div>
                    </div>
                  );
                })()}

                {/* View Details Action */}
                <div className="mt-4 w-full flex items-center justify-between text-xs text-[#A1A1AA] group-hover:text-white transition-colors">
                  <span className="font-tech font-bold uppercase tracking-[0.2em] text-[10px] text-[#A1A1AA] group-hover:text-white">
                    View Stats & Roster
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#71717A] group-hover:text-[#E63946] group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            ))}
          </div>
        )}
      </PageContainer>
    </div>
  );
};
