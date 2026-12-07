import React, { useState } from 'react';
import {
  Settings,
  Edit3,
  Save,
  CheckCircle2,
  AlertTriangle,
  Users,
  Calendar,
  Mail,
  Clock,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Flame,
  Layout,
  Globe,
  Power,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { TournamentSettings, HomepageContent } from '@/types/admin';
import { deadlineToInputValue, inputValueToDeadline } from '@/lib/tournament/registrationWindow';

export const AdminSettingsView: React.FC = () => {
  const { settings, homepage, updateSettings, updateHomepageContent, role } = useAdminStore();

  const isSuperAdmin = role === 'SUPER_ADMIN';

  // Form States for Settings (Requirement 19 & 20)
  const [tournamentName, setTournamentName] = useState(settings?.tournamentName || '');
  const [tournamentDate, setTournamentDate] = useState(
    settings?.tournamentDate ? settings.tournamentDate.substring(0, 16) : '2026-10-20T18:00'
  );
  const [registrationOpen, setRegistrationOpen] = useState(Boolean(settings?.registrationOpen));
  const [registrationDeadline, setRegistrationDeadline] = useState(deadlineToInputValue(settings?.registrationDeadline));
  const [teamLimit, setTeamLimit] = useState(settings?.teamLimit || 16);
  const [homepageAnnouncement, setHomepageAnnouncement] = useState(settings?.homepageAnnouncement || '');
  const [contactEmail, setContactEmail] = useState(settings?.contactEmail || '');
  const [defaultMatchDuration, setDefaultMatchDuration] = useState(settings?.defaultMatchDuration || '18:00');
  const [requirePlayerPhotos, setRequirePlayerPhotos] = useState(Boolean(settings?.requirePlayerPhotos));

  // Form States for Homepage CMS (Requirement 21)
  const [heroTitle, setHeroTitle] = useState(homepage?.heroTitle || '');
  const [heroSubtitle, setHeroSubtitle] = useState(homepage?.heroSubtitle || '');
  const [announcement, setAnnouncement] = useState(homepage?.announcement || '');
  const [countdownDate, setCountdownDate] = useState(
    homepage?.countdownDate ? homepage.countdownDate.substring(0, 16) : '2026-10-20T18:00'
  );
  const [registrationStatusText, setRegistrationStatusText] = useState(homepage?.registrationStatusText || '');
  const [featuredMessage, setFeaturedMessage] = useState(homepage?.featuredMessage || '');

  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  // Handle Save Tournament Settings
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;

    const res = updateSettings({
      tournamentName,
      tournamentDate,
      registrationOpen,
      registrationDeadline: inputValueToDeadline(registrationDeadline),
      teamLimit: Number(teamLimit) || 16,
      homepageAnnouncement,
      contactEmail,
      defaultMatchDuration,
      requirePlayerPhotos,
    });

    if (res.success) {
      setFeedbackNotice('Tournament configuration updated successfully and broadcasted live.');
      setTimeout(() => setFeedbackNotice(null), 5000);
    }
  };

  // Website on/off: saved straight away, without the rest of the form
  const siteShutdown = settings?.siteShutdown === true;
  const handleToggleShutdown = () => {
    const next = !siteShutdown;
    if (next && !window.confirm('Shut down the website?\n\nVisitors will only see the intro, and nobody can register. You can still log in at /admin/dashboard.')) return;
    const res = updateSettings({ siteShutdown: next });
    setFeedbackNotice(
      !res.success
        ? `Not changed: ${res.error}`
        : next
        ? 'Website shut down. Visitors see only the intro within about 30 seconds.'
        : 'Website is back online. Visitors see it again within about 30 seconds.'
    );
    setTimeout(() => setFeedbackNotice(null), 6000);
  };

  // Handle Save Homepage CMS
  const handleSaveHomepage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;

    const res = updateHomepageContent({
      heroTitle,
      heroSubtitle,
      announcement,
      countdownDate,
      registrationStatusText,
      featuredMessage,
    });

    if (res.success) {
      setFeedbackNotice('Homepage content & headlines updated successfully.');
      setTimeout(() => setFeedbackNotice(null), 5000);
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="p-8 rounded-2xl bg-[#0F0F0F] border border-red-500/30 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-red-400 mx-auto" />
        <h2 className="font-impact text-2xl text-white uppercase leading-none">
          ACCESS RESTRICTED: SUPER ADMIN ONLY
        </h2>
        <p className="text-xs text-[#A1A1AA] max-w-md mx-auto">
          Tournament settings and dynamic CMS modification are strictly restricted to
          SUPER_ADMIN credentials. Match Admins cannot alter these properties.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-tech text-[10px] uppercase font-bold tracking-[0.26em] text-white bg-[#E11D2E] pl-2.5 pr-4 py-1 clip-slant">
              SUPER ADMIN CAPABILITY
            </span>
          </div>
          <h1 className="font-impact text-4xl sm:text-5xl uppercase leading-[0.95] text-white mt-1">
            Tournament Settings & Homepage Editor
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Configure dynamic team capacity, tournament schedules, registration toggles, and hero banners.
          </p>
        </div>
      </div>

      {/* Success Notification */}
      {feedbackNotice && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-200 text-xs flex items-start gap-3 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">{feedbackNotice}</div>
        </div>
      )}

      {/* WEBSITE ON / OFF */}
      <div
        className={`p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          siteShutdown ? 'bg-[#1A0608] border-[#E11D2E]' : 'bg-[#0C0C0C] border-white/[0.08]'
        }`}
      >
        <div className="flex items-start gap-3">
          <Power className={`w-5 h-5 mt-0.5 shrink-0 ${siteShutdown ? 'text-[#E63946]' : 'text-emerald-400'}`} />
          <div>
            <h2 className="font-tech text-[13px] font-bold uppercase tracking-[0.18em] text-white">
              {siteShutdown ? 'Website is shut down' : 'Website is online'}
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-1 max-w-xl">
              {siteShutdown
                ? 'Visitors only see the intro on a loop. Every other page goes to the admin login. Admins who are logged in still see the full site.'
                : 'Shut it down to hide every page from visitors. They will only see the intro playing on a loop.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          id="site-shutdown-button"
          onClick={handleToggleShutdown}
          className={`shrink-0 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white clip-slant pr-6 transition-colors cursor-pointer ${
            siteShutdown ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-[#E11D2E] hover:bg-[#F0283A]'
          }`}
        >
          {siteShutdown ? 'Bring website back' : 'Shut down website'}
        </button>
      </div>

      {/* SECTION 1: CORE TOURNAMENT SETTINGS (Requirement 19 & 20) */}
      <div className="rounded-2xl bg-[#0C0C0C] border border-white/[0.08] p-6 space-y-6">
        <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
          <div className="w-9 h-9 rounded-xl bg-[#C1121F]/20 border border-[#C1121F]/40 flex items-center justify-center text-[#E63946]">
            <Settings className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-tech text-[13px] font-bold uppercase tracking-[0.18em] text-white">
              1. TOURNAMENT ENGINE PARAMETERS
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Controls global registration status, capacity limits, and kickoff dates.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tournament Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Tournament Name
              </label>
              <input
                type="text"
                value={tournamentName}
                onChange={(e) => setTournamentName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946]"
                required
              />
            </div>

            {/* Tournament Kickoff Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Tournament Kickoff Date & Time
              </label>
              <input
                type="datetime-local"
                value={tournamentDate}
                onChange={(e) => setTournamentDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946] font-mono"
                required
              />
            </div>

            {/* Registration deadline */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="registration-deadline-input" className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">
                  Registration Closes At (Sri Lanka time)
                </label>
                {registrationDeadline && (
                  <button
                    type="button"
                    onClick={() => setRegistrationDeadline('')}
                    className="text-[10px] text-[#A1A1AA] hover:text-white uppercase tracking-wider"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="registration-deadline-input"
                type="datetime-local"
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946] font-mono"
              />
              <p className="text-[10px] text-[#71717A] mt-1">
                The homepage counts down to this time. When it passes, registration closes automatically on the website.
                Leave empty for no deadline.
              </p>
            </div>

            {/* Team Limit (Requirement 20) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">
                  Approved Team Limit
                </label>
                <span className="text-[10px] text-[#E63946] font-mono font-bold">
                  Enforced when approving
                </span>
              </div>
              <input
                type="number"
                min="4"
                max="64"
                value={teamLimit}
                onChange={(e) => setTeamLimit(parseInt(e.target.value) || 16)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white font-mono font-bold text-sm focus:outline-none focus:border-[#E63946]"
                required
              />
              <p className="text-[10px] text-[#71717A] mt-1">
                Any number of teams can register. You can approve up to this many. Registration closes once they are all approved.
              </p>
            </div>

            {/* Default Match Duration */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Default Match Duration
              </label>
              <input
                type="text"
                value={defaultMatchDuration}
                onChange={(e) => setDefaultMatchDuration(e.target.value)}
                placeholder="18:00"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946] font-mono"
              />
            </div>

            {/* Contact Email */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Official Contact & Dispatch Email
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946] font-mono"
                required
              />
            </div>

            {/* Registration Open Toggle */}
            <div className="flex flex-col justify-center p-3.5 rounded-xl bg-[#141414] border border-white/[0.04]">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white uppercase tracking-wider block">
                    Public Registration Status
                  </span>
                  <span className="text-[11px] text-[#A1A1AA]">
                    {registrationOpen
                      ? 'Squads can register on the public portal'
                      : 'Registration closed to public'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setRegistrationOpen(!registrationOpen)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all ${
                    registrationOpen
                      ? 'bg-emerald-500 text-black shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                      : 'bg-red-500 text-white shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                  }`}
                >
                  {registrationOpen ? 'OPEN' : 'CLOSED'}
                </button>
              </div>
            </div>

            {/* Player Photo Requirement Toggle (Requirement 8) */}
            <div className="flex flex-col justify-center p-3.5 rounded-xl bg-[#141414] border border-white/[0.04]">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white uppercase tracking-wider block">
                    Player Photo Requirement
                  </span>
                  <span className="text-[11px] text-[#A1A1AA]">
                    {requirePlayerPhotos
                      ? 'Player photo upload is MANDATORY for team registration'
                      : 'Player photo upload is OPTIONAL (Default)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setRequirePlayerPhotos(!requirePlayerPhotos)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all cursor-pointer ${
                    requirePlayerPhotos
                      ? 'bg-amber-500 text-black shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                      : 'bg-white/10 text-[#D4D4D8] hover:bg-white/20'
                  }`}
                >
                  {requirePlayerPhotos ? 'MANDATORY' : 'OPTIONAL'}
                </button>
              </div>
            </div>
          </div>

          {/* Homepage Announcement */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
              Top Announcement Ticker
            </label>
            <textarea
              rows={2}
              value={homepageAnnouncement}
              onChange={(e) => setHomepageAnnouncement(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946] resize-none"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#E11D2E] hover:bg-[#F0283A] clip-slant pr-6 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(193,18,31,0.3)] transition-all"
            >
              <Save className="w-4 h-4" />
              <span>Save Tournament Parameters</span>
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 2: SIMPLE HOMEPAGE EDITOR (Requirement 21) */}
      <div className="rounded-2xl bg-[#0C0C0C] border border-white/[0.08] p-6 space-y-6">
        <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
          <div className="w-9 h-9 rounded-xl bg-[#C1121F]/20 border border-[#C1121F]/40 flex items-center justify-center text-[#E63946]">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-tech text-[13px] font-bold uppercase tracking-[0.18em] text-white">
              2. HOMEPAGE CONTENT EDITOR
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Simple, clean headline & hero text editor reflecting immediately on the homepage.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveHomepage} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Hero Title */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Hero Title
              </label>
              <input
                type="text"
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946]"
                required
              />
            </div>

            {/* Countdown Target Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Countdown Clock Target Date
              </label>
              <input
                type="datetime-local"
                value={countdownDate}
                onChange={(e) => setCountdownDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946] font-mono"
                required
              />
            </div>
          </div>

          {/* Hero Subtitle */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
              Hero Subtitle
            </label>
            <input
              type="text"
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946]"
              required
            />
          </div>

          {/* Announcement Banner */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
              Organizer Announcement Tag
            </label>
            <input
              type="text"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946]"
              required
            />
          </div>

          {/* Featured Message */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
              Featured Tournament Overview Message
            </label>
            <textarea
              rows={3}
              value={featuredMessage}
              onChange={(e) => setFeaturedMessage(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#141414] border border-white/10 text-white focus:outline-none focus:border-[#E63946] resize-none"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#E11D2E] hover:bg-[#F0283A] clip-slant pr-6 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(193,18,31,0.3)] transition-all"
            >
              <Save className="w-4 h-4" />
              <span>Update Homepage Headlines</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
