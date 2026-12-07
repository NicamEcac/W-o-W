/**
 * WHISPERS OF WAR — RULES & REGULATIONS PAGE
 * Route: /rules
 * The rule text lives in lib/tournament/rulebook.ts.
 */

import React, { useState } from 'react';
import { PageContainer, SectionTitle } from '@/components/ui';
import {
  Trophy,
  Users,
  Swords,
  Calculator,
  Clock,
  Repeat,
  Gamepad2,
  WifiOff,
  ShieldCheck,
  Camera,
  MessageSquareWarning,
  ShieldAlert,
  Megaphone,
  Scale,
  ChevronDown,
  ChevronUp,
  Search,
  Send,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { RULEBOOK, RULEBOOK_INTRO, POINTS_TABLE } from '@/lib/tournament/rulebook';
import { TELEGRAM_URL } from '@/lib/tournament';

const SECTION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  general: ShieldCheck,
  registration: Users,
  structure: Trophy,
  points: Calculator,
  scheduling: Clock,
  substitutions: Repeat,
  lobby: Gamepad2,
  technical: WifiOff,
  'fair-play': Swords,
  evidence: Camera,
  disputes: MessageSquareWarning,
  penalties: ShieldAlert,
  communication: Megaphone,
  authority: Scale,
};

export const RulesView: React.FC = () => {
  const [openSectionId, setOpenSectionId] = useState<string | null>('general');
  const [searchQuery, setSearchQuery] = useState('');

  const toggleSection = (id: string) => {
    setOpenSectionId((prev) => (prev === id ? null : id));
  };

  const expandAll = () => setOpenSectionId('ALL');
  const collapseAll = () => setOpenSectionId(null);

  const filteredRules = RULEBOOK.filter((rule) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [
      rule.title,
      rule.summary,
      rule.lead || '',
      ...(rule.closing || []),
      ...rule.blocks.flatMap((b) => [b.heading || '', b.intro || '', ...b.items]),
    ].some((text) => text.toLowerCase().includes(q));
  });

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        <SectionTitle
          badge="ORGANIZED BY INFINITY LK ESPORTS"
          title="OFFICIAL RULES & REGULATIONS"
          subtitle={RULEBOOK_INTRO}
        />

        {/* Toolbar: Search & Expand/Collapse */}
        <div className="mb-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#0E0E0E] border border-white/[0.08]">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search rules, e.g. walkover, substitute"
              className="w-full h-10 pl-10 pr-4 rounded-lg bg-[#070707] border border-white/[0.08] text-xs text-white placeholder:text-[#52525B] focus:border-[#C1121F] focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-white transition-colors"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-white transition-colors"
            >
              Collapse All
            </button>
          </div>
        </div>

        {/* Accordions List */}
        <div className="flex flex-col gap-4">
          {filteredRules.map((rule) => {
            const Icon = SECTION_ICONS[rule.id] || ShieldCheck;
            const isOpen = openSectionId === 'ALL' || openSectionId === rule.id;

            return (
              <div
                key={rule.id}
                id={`rule-accordion-${rule.id}`}
                className={cn(
                  'rounded-xl border transition-all duration-200 overflow-hidden bg-[#0B0B0B]',
                  isOpen
                    ? 'border-[#C1121F]/40 shadow-[0_4px_25px_rgba(0,0,0,0.6)]'
                    : 'border-white/[0.08] hover:border-white/[0.15]'
                )}
              >
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleSection(rule.id)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left transition-colors bg-[#0D0D0E] hover:bg-[#121214]"
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border transition-colors',
                        isOpen
                          ? 'bg-[#C1121F]/20 border-[#C1121F]/40 text-[#E63946]'
                          : 'bg-white/[0.04] border-white/[0.08] text-[#A1A1AA]'
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-display font-black text-xs text-[#E63946]">
                          SECTION {rule.number}
                        </span>
                        <span className="text-white/20">•</span>
                        <h3 className="font-display font-bold text-sm sm:text-base text-white truncate">
                          {rule.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#71717A] truncate max-w-2xl">{rule.summary}</p>
                    </div>
                  </div>

                  <div className="shrink-0 w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.08] flex items-center justify-center text-[#A1A1AA]">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {/* Accordion Content */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="overflow-hidden border-t border-white/[0.06] bg-[#070707]"
                    >
                      <div className="p-5 sm:p-6 flex flex-col gap-6 text-xs text-[#D4D4D8]">
                        {rule.lead && <p className="text-sm text-[#E4E4E7] font-medium leading-relaxed">{rule.lead}</p>}

                        {rule.blocks.map((block, bIdx) => {
                          const List = block.style === 'numbered' ? 'ol' : 'ul';
                          return (
                            <div key={bIdx} className="flex flex-col gap-3">
                              {block.heading && (
                                <h4 className="font-tech font-bold text-[13px] text-white uppercase tracking-[0.14em] border-l-2 border-[#E11D2E] pl-3">
                                  {block.heading}
                                </h4>
                              )}
                              {block.intro && <p className="text-sm text-[#B4B4BC] leading-relaxed">{block.intro}</p>}
                              <List className="flex flex-col gap-2.5">
                                {block.items.map((item, idx) => (
                                  <li key={idx} className="flex items-start gap-3 text-sm text-[#B4B4BC] leading-relaxed">
                                    {block.style === 'numbered' ? (
                                      <span className="w-6 shrink-0 text-right font-tech font-bold text-[#E63946] tabular-nums">{idx + 1}.</span>
                                    ) : (
                                      <span aria-hidden="true" className="mt-[9px] ml-3 mr-1.5 w-1.5 h-1.5 shrink-0 rotate-45 bg-[#E63946]" />
                                    )}
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </List>
                            </div>
                          );
                        })}

                        {rule.showPointsTable && (
                          <div className="flex flex-col gap-3">
                            <h4 className="font-tech font-bold text-[13px] text-white uppercase tracking-[0.14em] border-l-2 border-[#E11D2E] pl-3">
                              Official points system
                            </h4>
                            <div className="overflow-x-auto border border-white/[0.08]">
                              <table className="w-full text-left text-sm">
                                <thead>
                                  <tr className="text-[10px] text-[#8A8A93]">
                                    <th className="py-2.5 px-3">Match</th>
                                    <th className="py-2.5 px-3">Result</th>
                                    <th className="py-2.5 px-3 text-center">Winner</th>
                                    <th className="py-2.5 px-3 text-center">Loser</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-white/[0.06]">
                                  {POINTS_TABLE.map((row, idx) => (
                                    <tr key={idx}>
                                      <td className="py-2.5 px-3 text-[#B4B4BC]">{row.stage}</td>
                                      <td className="py-2.5 px-3 text-white">{row.result}</td>
                                      <td className="py-2.5 px-3 text-center font-bold text-white">{row.winner}</td>
                                      <td className="py-2.5 px-3 text-center text-[#8A8A93]">{row.loser}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {rule.closing?.map((text, idx) => (
                          <p key={idx} className="text-sm text-[#B4B4BC] leading-relaxed">{text}</p>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Questions: official Telegram group */}
        <div className="mt-12 p-6 bg-[#0B0B0B] border border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Send className="w-5 h-5 text-[#E63946] shrink-0" />
            <div>
              <h4 className="font-display font-bold text-sm text-white">Questions about the rules?</h4>
              <p className="text-xs text-[#8A8A93] mt-0.5">Ask the organizers in the official Whispers of War Telegram group.</p>
            </div>
          </div>
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="pl-5 pr-8 py-3 bg-[#E11D2E] hover:bg-[#F0283A] text-white font-tech text-xs font-bold uppercase tracking-[0.18em] transition-colors shrink-0 clip-slant"
          >
            Join the Telegram group
          </a>
        </div>
      </PageContainer>
    </div>
  );
};
