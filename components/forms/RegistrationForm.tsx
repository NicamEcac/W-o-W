import React, { useState, useEffect } from 'react';
import {
  Upload,
  User,
  Users,
  Shield,
  ShieldAlert,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  FileCheck,
  ImageIcon,
  X,
  Lock,
  Flame,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { SecondaryButton } from '@/components/ui/SecondaryButton';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  RegistrationFormData,
  RegistrationPlayerInput,
  RegistrationResult,
  TournamentCapacity,
  MLBBLaneRole,
} from '@/types';
import {
  processAndCompressImage,
  submitTeamRegistration,
  filledRoster,
  getTournamentCapacity,
} from '@/lib/api/registration';
import { LaneIcon } from '@/components/common/LaneIcon';
import { RegistrationSuccess } from './RegistrationSuccess';
import { TELEGRAM_URL } from '@/lib/tournament';

/** Quiet note under the photo uploads: photos are public, and how to get one hidden. */
const PhotoPrivacyNote: React.FC = () => (
  <p className="text-[11px] leading-relaxed text-[#8A8A93]">
    Player photos are shown publicly on your team's page. Don't want yours shown? Upload it as normal, then{' '}
    <a
      href={TELEGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2 hover:text-white transition-colors"
    >
      message the organizers
    </a>{' '}
    and we'll hide it.
  </p>
);

export interface RegistrationFormProps {
  onCancel?: () => void;
  onSuccessReturnHome?: () => void;
  className?: string;
}

const INITIAL_PLAYERS: RegistrationPlayerInput[] = [
  { realName: '', ign: '', mlbbId: '', lane: 'Gold Lane' }, // 0: Player 1 (Captain)
  { realName: '', ign: '', mlbbId: '', lane: 'EXP Lane' }, // 1: Player 2
  { realName: '', ign: '', mlbbId: '', lane: 'Mid Lane' }, // 2: Player 3
  { realName: '', ign: '', mlbbId: '', lane: 'Roamer' }, // 3: Player 4
  { realName: '', ign: '', mlbbId: '', lane: 'Jungler' }, // 4: Player 5
  { realName: '', ign: '', mlbbId: '', lane: 'Substitute' }, // 5: Substitute 1
  { realName: '', ign: '', mlbbId: '', lane: 'Substitute' }, // 6: Substitute 2
];

export const RegistrationForm: React.FC<RegistrationFormProps> = ({
  onCancel,
  onSuccessReturnHome,
  className,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<RegistrationResult | null>(null);
  const [capacity, setCapacity] = useState<TournamentCapacity | null>(null);
  const [isCheckingCapacity, setIsCheckingCapacity] = useState<boolean>(true);
  const [agreedToRules, setAgreedToRules] = useState<boolean>(false);

  // Form State
  const [formData, setFormData] = useState<RegistrationFormData>({
    teamName: '',
    clanName: '',
    captainName: '',
    captainEmail: '',
    captainPhone: '',
    captainAltPhone: '',
    players: INITIAL_PLAYERS,
  });

  // Step validation errors
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});

  // Check tournament capacity on mount
  useEffect(() => {
    let isMounted = true;
    async function checkCap() {
      try {
        const cap = await getTournamentCapacity();
        if (isMounted) {
          setCapacity(cap);
          setIsCheckingCapacity(false);
        }
      } catch {
        if (isMounted) setIsCheckingCapacity(false);
      }
    }
    checkCap();
    return () => {
      isMounted = false;
    };
  }, []);

  // Synchronize Captain's real name with Player 1's real name
  const handleCaptainNameChange = (val: string) => {
    setFormData((prev) => {
      const updatedPlayers = [...prev.players];
      updatedPlayers[0] = { ...updatedPlayers[0], realName: val };
      return { ...prev, captainName: val, players: updatedPlayers };
    });
  };

  // Handle Logo Upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setStepErrors((prev) => ({
        ...prev,
        teamLogo: 'Please select a valid image file (PNG, JPG, JPEG, or WEBP).',
      }));
      return;
    }

    try {
      const compressed = await processAndCompressImage(file, 800, 0.85);
      setFormData((prev) => ({
        ...prev,
        teamLogoBase64: compressed.base64,
        teamLogoFileName: compressed.fileName,
        teamLogoMimeType: compressed.mimeType,
        teamLogoPreviewUrl: compressed.previewUrl,
      }));
      setStepErrors((prev) => {
        const next = { ...prev };
        delete next.teamLogo;
        return next;
      });
    } catch (err) {
      setStepErrors((prev) => ({
        ...prev,
        teamLogo: 'Failed to process team logo. Please try another image.',
      }));
    }
  };

  // Handle Player Photo Upload
  const handlePlayerPhotoUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await processAndCompressImage(file, 600, 0.8);
      setFormData((prev) => {
        const updatedPlayers = [...prev.players];
        updatedPlayers[index] = {
          ...updatedPlayers[index],
          photoBase64: compressed.base64,
          photoFileName: compressed.fileName,
          photoMimeType: compressed.mimeType,
          photoPreviewUrl: compressed.previewUrl,
        };
        return { ...prev, players: updatedPlayers };
      });
    } catch {
      // Photo is optional, silently alert or ignore
    }
  };

  // Remove Player Photo
  const handleRemovePlayerPhoto = (index: number) => {
    setFormData((prev) => {
      const updatedPlayers = [...prev.players];
      updatedPlayers[index] = {
        ...updatedPlayers[index],
        photoBase64: undefined,
        photoFileName: undefined,
        photoMimeType: undefined,
        photoPreviewUrl: undefined,
      };
      return { ...prev, players: updatedPlayers };
    });
  };

  // Update a player record
  const updatePlayer = (index: number, field: keyof RegistrationPlayerInput, value: string) => {
    setFormData((prev) => {
      const updated = [...prev.players];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, players: updated };
    });
    // Clear specific player error when modified
    setStepErrors((prev) => {
      const next = { ...prev };
      delete next[`p_${index}_${field}`];
      delete next.duplicate_mlbb;
      return next;
    });
  };

  // Step 1 Validation
  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.teamName.trim()) {
      errors.teamName = 'Team Name is required.';
    }
    if (!formData.teamLogoBase64) {
      errors.teamLogo = 'Team Logo is required for tournament broadcast graphics.';
    }
    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Step 2 Validation
  const validateStep2 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.captainName.trim()) {
      errors.captainName = 'Captain Real Name is required.';
    }
    if (!formData.captainEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.captainEmail.trim())) {
      errors.captainEmail = 'A valid email address is required for official tournament notices.';
    }
    if (!formData.captainPhone.trim()) {
      errors.captainPhone = 'WhatsApp phone number is required for lobby check-in.';
    }
    if (!formData.captainAltPhone.trim()) {
      errors.captainAltPhone = 'Alternate emergency contact phone is required.';
    }
    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Check if Super Admin requires player photos
  const [requirePlayerPhotos] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('wow_tournament_settings_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          return Boolean(parsed.requirePlayerPhotos);
        }
      } catch {}
    }
    return false;
  });

  // Step 3 Validation (5 Main Players - MANDATORY)
  const validateStep3 = (): boolean => {
    const errors: Record<string, string> = {};
    for (let i = 0; i < 5; i++) {
      const p = formData.players[i];
      if (!p.realName.trim()) errors[`p_${i}_realName`] = 'Real Name is required.';
      if (!p.ign.trim()) errors[`p_${i}_ign`] = 'In-Game Name (IGN) is required.';
      if (!p.mlbbId.trim()) errors[`p_${i}_mlbbId`] = 'Mobile Legends ID is required.';
      if (!p.lane) errors[`p_${i}_lane`] = 'Lane / Role is required.';
      if (requirePlayerPhotos && !p.photoBase64 && !p.photoPreviewUrl) {
        errors[`p_${i}_photo`] = 'Player photo is required by tournament admin.';
      }
    }

    // Check duplicate MLBB IDs among first 5
    const ids = new Set<string>();
    for (let i = 0; i < 5; i++) {
      const id = formData.players[i].mlbbId.trim();
      if (id) {
        if (ids.has(id)) {
          errors.duplicate_mlbb = `Duplicate MLBB ID "${id}" detected among main starters. Each player must use their own verified account.`;
        }
        ids.add(id);
      }
    }

    // Section D Validation Rules:
    // All 5 main roles must be assigned
    // No duplicate roles among the 5 main starters
    const assignedRoles = new Set<string>();
    const requiredRoles = ['Gold Lane', 'EXP Lane', 'Mid Lane', 'Roamer', 'Jungler'];
    for (let i = 0; i < 5; i++) {
      const lane = formData.players[i].lane;
      if (lane) {
        if (assignedRoles.has(lane)) {
          errors[`p_${i}_lane`] = `Duplicate role "${lane}".`;
          errors.duplicate_lane = `Duplicate role "${lane}" detected. All 5 starters must have unique roles (Gold, EXP, Mid, Roamer, Jungler).`;
        }
        assignedRoles.add(lane);
      }
    }
    for (const reqRole of requiredRoles) {
      if (!assignedRoles.has(reqRole)) {
        errors.missing_lane = `Role "${reqRole}" is not assigned. All 5 starting roles (Gold Lane, EXP Lane, Mid Lane, Roamer, Jungler) are mandatory.`;
      }
    }

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Step 4 Validation (Substitutes are OPTIONAL)
  const validateStep4 = (): boolean => {
    const errors: Record<string, string> = {};
    // Substitutes are at index 5 and 6 - only validate if user enters data for that substitute
    for (let i = 5; i <= 6; i++) {
      const p = formData.players[i];
      const hasAnyField = Boolean(p.realName.trim() || p.ign.trim() || p.mlbbId.trim() || p.photoBase64);
      if (hasAnyField) {
        if (!p.realName.trim()) errors[`p_${i}_realName`] = 'Real Name is required if adding substitute.';
        if (!p.ign.trim()) errors[`p_${i}_ign`] = 'In-Game Name (IGN) is required if adding substitute.';
        if (!p.mlbbId.trim()) errors[`p_${i}_mlbbId`] = 'Mobile Legends ID is required if adding substitute.';
        if (requirePlayerPhotos && !p.photoBase64 && !p.photoPreviewUrl) {
          errors[`p_${i}_photo`] = 'Player photo is required if adding substitute.';
        }
      }
    }

    // Check duplicate MLBB IDs across all players that provided an ID
    const allIds = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const id = formData.players[i].mlbbId.trim();
      if (id) {
        if (allIds.has(id)) {
          errors.duplicate_mlbb = `Duplicate MLBB ID "${id}" detected in roster. All player accounts must be unique.`;
        }
        allIds.add(id);
      }
    }

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Navigation handlers
  const handleNextStep = () => {
    setSubmissionError(null);
    if (currentStep === 1 && !validateStep1()) return;
    if (currentStep === 2 && !validateStep2()) return;
    if (currentStep === 3 && !validateStep3()) return;
    if (currentStep === 4 && !validateStep4()) return;

    setCurrentStep((prev) => Math.min(prev + 1, 5));
    window.scrollTo({ top: 100, behavior: 'smooth' });
  };

  const handlePrevStep = () => {
    setSubmissionError(null);
    setStepErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    window.scrollTo({ top: 100, behavior: 'smooth' });
  };

  // Final Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    // Validate entire form defensively
    if (!validateStep1() || !validateStep2() || !validateStep3() || !validateStep4()) {
      setSubmissionError('Please resolve all highlighted validation errors before submitting.');
      return;
    }

    if (!agreedToRules) {
      setSubmissionError('You must agree to the Whispers of War official fair-play rules and anti-cheat regulations.');
      return;
    }

    setIsSubmitting(true);
    setSubmissionError(null);

    try {
      const result = await submitTeamRegistration(formData);
      if (result.success) {
        setSubmissionResult(result);
        window.scrollTo({ top: 50, behavior: 'smooth' });
      } else {
        setSubmissionError(result.message || 'Registration failed. Please check your submission and try again.');
      }
    } catch (err: unknown) {
      const error = err as Error;
      setSubmissionError(error.message || 'An unexpected error occurred during submission. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // If tournament is full, show graceful closed banner
  if (capacity && capacity.isFull) {
    return (
      <div
        id="registration-closed-card"
        className="w-full max-w-3xl mx-auto p-8 sm:p-12 rounded-2xl bg-[#0E0708] border border-[#C1121F]/60 text-center shadow-[0_10px_40px_rgba(193,18,31,0.25)]"
      >
        <div className="w-16 h-16 rounded-full bg-[#C1121F]/20 border border-[#E63946] flex items-center justify-center text-[#E63946] mx-auto mb-5">
          <Lock className="w-8 h-8" />
        </div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#E63946]">
          TOURNAMENT CAPACITY REACHED
        </span>
        <h2 className="text-2xl sm:text-3xl font-black font-display uppercase tracking-tight text-white mt-1 mb-2">
          Registration Closed
        </h2>
        <p className="text-base text-white/90 font-medium mb-6">
          All {capacity.limit} tournament slots have been filled.
        </p>

        {/* Dynamic Approved Count & Remaining Slots (Requirement 4) */}
        <div className="max-w-md mx-auto grid grid-cols-2 gap-3 mb-6 p-4 rounded-xl bg-[#140608] border border-[#C1121F]/30">
          <div className="p-3 rounded-lg bg-black/50 border border-white/5">
            <span className="text-[11px] text-[#A1A1AA] uppercase font-mono block">
              Approved Teams
            </span>
            <span className="text-lg font-black text-white font-display">
              {capacity.approvedCount} / {capacity.limit}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-black/50 border border-white/5">
            <span className="text-[11px] text-[#A1A1AA] uppercase font-mono block">
              Remaining Slots
            </span>
            <span className="text-lg font-black text-[#E63946] font-display">
              {capacity.remainingSlots}
            </span>
          </div>
        </div>

        <p className="text-xs text-[#A1A1AA] max-w-lg mx-auto leading-relaxed">
          The official Whispers of War team limit has been fulfilled. Teams will now advance into the Group Stage draw.
        </p>
        <div className="mt-8 flex justify-center">
          {onCancel && (
            <SecondaryButton onClick={onCancel}>
              RETURN TO TOURNAMENT HOME
            </SecondaryButton>
          )}
        </div>
      </div>
    );
  }

  // If submitted successfully, render success view
  if (submissionResult && submissionResult.success) {
    return (
      <RegistrationSuccess
        result={submissionResult}
        formData={formData}
        onHomeClick={onSuccessReturnHome || onCancel || (() => {})}
        onNewRegistration={() => {
          setSubmissionResult(null);
          setCurrentStep(1);
          setFormData({
            teamName: '',
            clanName: '',
            captainName: '',
            captainEmail: '',
            captainPhone: '',
            captainAltPhone: '',
            players: INITIAL_PLAYERS,
          });
        }}
      />
    );
  }

  const steps = [
    { num: 1, label: 'Team Info' },
    { num: 2, label: 'Captain' },
    { num: 3, label: 'Main Roster (5)' },
    { num: 4, label: 'Substitutes (2)' },
    { num: 5, label: 'Verification' },
  ];

  return (
    <div
      id="registration-form-container"
      className={cn(
        'w-full max-w-4xl mx-auto rounded-2xl bg-[#090909] border border-white/[0.08] shadow-[0_15px_45px_rgba(0,0,0,0.7)] p-5 sm:p-8 md:p-10 relative overflow-hidden',
        className
      )}
    >
      {/* Top subtle crimson ambient hairline */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#E63946] to-transparent" />

      {/* Form Stepper Bar */}
      <div className="mb-8 sm:mb-10">
        <div className="flex items-center justify-between relative">
          {/* Connecting line */}
          <div className="absolute top-4 left-6 right-6 h-[2px] bg-white/[0.08] -z-0" />

          {steps.map((s) => {
            const isCompleted = currentStep > s.num;
            const isCurrent = currentStep === s.num;

            return (
              <div key={s.num} className="relative z-10 flex flex-col items-center">
                <div
                  className={cn(
                    'w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center font-display text-xs font-bold transition-all duration-200',
                    isCurrent
                      ? 'bg-[#C1121F] text-white border border-[#E63946] shadow-[0_0_15px_rgba(230,57,70,0.5)]'
                      : isCompleted
                      ? 'bg-[#181818] border border-white/20 text-emerald-400'
                      : 'bg-[#121212] border border-white/[0.08] text-[#71717A]'
                  )}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : s.num}
                </div>
                <span
                  className={cn(
                    'mt-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider hidden sm:block',
                    isCurrent ? 'text-white' : isCompleted ? 'text-white/70' : 'text-[#71717A]'
                  )}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Global Form Error Banner */}
      {submissionError && (
        <div className="mb-6 p-4 rounded-xl bg-[#170608] border border-[#C1121F]/60 flex items-start gap-3 text-xs text-[#E63946]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#E63946]" />
          <div className="flex-1">
            <strong className="block font-bold uppercase tracking-wide">Submission Notice</strong>
            <span>{submissionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setSubmissionError(null)}
            className="text-[#A1A1AA] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Capacity tracker pill & notice (Requirements 1, 2, 3, 5) */}
      {capacity && (
        <div className="mb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between p-3.5 rounded-xl bg-[#121212] border border-white/[0.08] text-xs gap-3">
            <div className="flex items-center gap-2.5 text-[#A1A1AA]">
              <Users className="w-4 h-4 text-[#E63946]" />
              <span>Approved Teams:</span>
              <strong className="text-white font-mono text-sm">
                {capacity.approvedCount} / {capacity.limit}
              </strong>
            </div>
            <div className="flex items-center gap-2 text-[#A1A1AA]">
              <span>Remaining Slots:</span>
              <span className="px-2.5 py-0.5 rounded-[2px] bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30 text-xs font-black font-mono">
                {capacity.remainingSlots}
              </span>
            </div>
          </div>

          {/* Requirement 1: Only show notice when registrations exceed 16 teams */}
          {capacity.registeredCount > capacity.limit && !capacity.isFull && (
            <div className="p-4 rounded-xl bg-[#17090B] border border-amber-500/40 text-xs flex items-start gap-3 shadow-md">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-amber-300 uppercase tracking-wider block">
                  Tournament Capacity Reached
                </span>
                <p className="text-[#D4D4D8] leading-relaxed">
                  More than {capacity.limit} teams have registered ({capacity.registeredCount} teams submitted). Registration submissions are still being accepted, but only {capacity.limit} teams will be selected for participation in the tournament.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {/* ==================================================
            STEP 1: TEAM INFORMATION
            ================================================== */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#E63946]">
                STEP 1 OF 5
              </span>
              <h3 className="text-xl sm:text-2xl font-bold font-display uppercase tracking-wide text-white">
                TEAM INFORMATION
              </h3>
              <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                Enter your official squad name, optional clan tag, and upload your team logo for tournament broadcasts.
              </p>
            </div>

            {/* Team Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-white mb-2">
                Team Name <span className="text-[#E63946]">*</span>
              </label>
              <input
                type="text"
                value={formData.teamName || ''}
                onChange={(e) => {
                  setFormData({ ...formData, teamName: e.target.value });
                  setStepErrors((prev) => ({ ...prev, teamName: '' }));
                }}
                placeholder="e.g. Apex Predators"
                className={cn(
                  'w-full px-4 py-3 rounded-xl bg-[#121212] border text-white text-sm focus:outline-none focus:ring-1 focus:ring-[#E63946] transition-colors',
                  stepErrors.teamName ? 'border-[#E63946]' : 'border-white/10 hover:border-white/20'
                )}
              />
              {stepErrors.teamName && (
                <p className="mt-1.5 text-xs text-[#E63946]">{stepErrors.teamName}</p>
              )}
            </div>

            {/* Clan Name (Optional) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-white mb-2">
                Clan / Organization Name <span className="text-[#A1A1AA] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={formData.clanName || ''}
                onChange={(e) => setFormData({ ...formData, clanName: e.target.value })}
                placeholder="e.g. Apex Gaming Club"
                className="w-full px-4 py-3 rounded-xl bg-[#121212] border border-white/10 text-white text-sm focus:outline-none focus:ring-1 focus:ring-[#E63946] hover:border-white/20 transition-colors"
              />
            </div>

            {/* Team Logo Upload (Required) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-white mb-2">
                Team Logo <span className="text-[#E63946]">*</span>{' '}
                <span className="text-[11px] text-[#A1A1AA] font-normal">
                  (PNG, JPG, JPEG, WEBP • Max 3MB)
                </span>
              </label>

              <div
                className={cn(
                  'relative rounded-xl border-2 border-dashed p-6 text-center transition-all',
                  formData.teamLogoPreviewUrl
                    ? 'border-[#C1121F]/60 bg-[#120608]'
                    : stepErrors.teamLogo
                    ? 'border-[#E63946] bg-[#140608]'
                    : 'border-white/15 bg-[#121212] hover:border-white/30'
                )}
              >
                {formData.teamLogoPreviewUrl ? (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <div className="w-20 h-20 rounded-xl bg-[#0A0A0A] border border-white/20 p-1.5 flex items-center justify-center shadow-md">
                      <img
                        src={formData.teamLogoPreviewUrl}
                        alt="Team Logo Preview"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </div>
                    <div className="text-center sm:text-left">
                      <span className="text-xs font-bold text-white block">
                        {formData.teamLogoFileName || 'Team Logo'}
                      </span>
                      <span className="text-[11px] text-emerald-400 block mt-0.5">
                        ✓ Image processed & ready for upload
                      </span>
                      <label className="mt-2.5 inline-block text-xs font-bold text-[#E63946] hover:underline cursor-pointer">
                        Change Logo
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/jpg,image/webp"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center cursor-pointer">
                    <div className="w-12 h-12 rounded-xl bg-[#1A1A1A] border border-white/10 flex items-center justify-center text-[#E63946] mb-3">
                      <Upload className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-white">Click or drag team logo here</span>
                    <span className="text-xs text-[#A1A1AA] mt-1">
                      High-resolution PNG with transparent background recommended
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {stepErrors.teamLogo && (
                <p className="mt-1.5 text-xs text-[#E63946]">{stepErrors.teamLogo}</p>
              )}
            </div>
          </div>
        )}

        {/* ==================================================
            STEP 2: CAPTAIN INFORMATION
            ================================================== */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#E63946]">
                STEP 2 OF 5
              </span>
              <h3 className="text-xl sm:text-2xl font-bold font-display uppercase tracking-wide text-white">
                CAPTAIN INFORMATION
              </h3>
              <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                The captain represents the team in all communication with the organizers. The captain is automatically designated as Player 1.
              </p>
            </div>

            {/* Captain Real Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-white mb-2">
                Captain Real Name <span className="text-[#E63946]">*</span>
              </label>
              <input
                type="text"
                value={formData.captainName || ''}
                onChange={(e) => handleCaptainNameChange(e.target.value)}
                placeholder="e.g. Kasun Perera"
                className={cn(
                  'w-full px-4 py-3 rounded-xl bg-[#121212] border text-white text-sm focus:outline-none focus:ring-1 focus:ring-[#E63946] transition-colors',
                  stepErrors.captainName ? 'border-[#E63946]' : 'border-white/10 hover:border-white/20'
                )}
              />
              {stepErrors.captainName && (
                <p className="mt-1.5 text-xs text-[#E63946]">{stepErrors.captainName}</p>
              )}
            </div>

            {/* Captain Email */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-white mb-2">
                Captain Email Address <span className="text-[#E63946]">*</span>
              </label>
              <input
                type="email"
                value={formData.captainEmail || ''}
                onChange={(e) => {
                  setFormData({ ...formData, captainEmail: e.target.value });
                  setStepErrors((prev) => ({ ...prev, captainEmail: '' }));
                }}
                placeholder="captain@example.com"
                className={cn(
                  'w-full px-4 py-3 rounded-xl bg-[#121212] border text-white text-sm focus:outline-none focus:ring-1 focus:ring-[#E63946] transition-colors',
                  stepErrors.captainEmail ? 'border-[#E63946]' : 'border-white/10 hover:border-white/20'
                )}
              />
              <span className="text-[11px] text-[#A1A1AA] block mt-1">
                Registration receipts and review status will be dispatched to this address.
              </span>
              {stepErrors.captainEmail && (
                <p className="mt-1.5 text-xs text-[#E63946]">{stepErrors.captainEmail}</p>
              )}
            </div>

            {/* Phone numbers grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* WhatsApp Phone */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-white mb-2">
                  WhatsApp Phone <span className="text-[#E63946]">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.captainPhone || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, captainPhone: e.target.value });
                    setStepErrors((prev) => ({ ...prev, captainPhone: '' }));
                  }}
                  placeholder="+94 77 123 4567"
                  className={cn(
                    'w-full px-4 py-3 rounded-xl bg-[#121212] border text-white text-sm focus:outline-none focus:ring-1 focus:ring-[#E63946] transition-colors',
                    stepErrors.captainPhone ? 'border-[#E63946]' : 'border-white/10 hover:border-white/20'
                  )}
                />
                {stepErrors.captainPhone && (
                  <p className="mt-1.5 text-xs text-[#E63946]">{stepErrors.captainPhone}</p>
                )}
              </div>

              {/* Alternate Phone */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-white mb-2">
                  Alternate Contact Phone <span className="text-[#E63946]">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.captainAltPhone || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, captainAltPhone: e.target.value });
                    setStepErrors((prev) => ({ ...prev, captainAltPhone: '' }));
                  }}
                  placeholder="+94 71 987 6543"
                  className={cn(
                    'w-full px-4 py-3 rounded-xl bg-[#121212] border text-white text-sm focus:outline-none focus:ring-1 focus:ring-[#E63946] transition-colors',
                    stepErrors.captainAltPhone ? 'border-[#E63946]' : 'border-white/10 hover:border-white/20'
                  )}
                />
                {stepErrors.captainAltPhone && (
                  <p className="mt-1.5 text-xs text-[#E63946]">{stepErrors.captainAltPhone}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================
            STEP 3: FIVE MAIN PLAYERS
            ================================================== */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#E63946]">
                STEP 3 OF 5
              </span>
              <h3 className="text-xl sm:text-2xl font-bold font-display uppercase tracking-wide text-white">
                FIVE MAIN PLAYERS (STARTING LINEUP)
              </h3>
              <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                Player 1 is the Captain. All 5 starting players are mandatory. Each player must submit Real Name, In-Game Name (IGN), and official Mobile Legends ID.{requirePlayerPhotos ? ' A photo is required for each player.' : ' Player photos are optional.'}
              </p>
            </div>

            {stepErrors.duplicate_mlbb && (
              <div className="p-3 rounded-lg bg-[#140608] border border-[#E63946] text-xs text-[#E63946]">
                {stepErrors.duplicate_mlbb}
              </div>
            )}

            {stepErrors.duplicate_lane && (
              <div className="p-3 rounded-lg bg-[#140608] border border-[#E63946] text-xs text-[#E63946]">
                {stepErrors.duplicate_lane}
              </div>
            )}

            {stepErrors.missing_lane && (
              <div className="p-3 rounded-lg bg-[#140608] border border-[#E63946] text-xs text-[#E63946]">
                {stepErrors.missing_lane}
              </div>
            )}

            <div className="space-y-4">
              {[0, 1, 2, 3, 4].map((idx) => {
                const isCaptain = idx === 0;
                const player = formData.players[idx];

                return (
                  <div
                    key={idx}
                    className="p-4 sm:p-5 rounded-xl bg-[#121212] border border-white/[0.08] hover:border-white/20 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/[0.06]">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded bg-[#1C1C1C] text-xs font-mono font-bold flex items-center justify-center text-white">
                          #{idx + 1}
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-white font-display">
                          {isCaptain ? 'PLAYER 1 — CAPTAIN' : `PLAYER ${idx + 1}`}
                        </span>
                        <div className="ml-2 hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/40 border border-white/10">
                          <LaneIcon lane={player.lane || 'Gold Lane'} size="xs" showLabel />
                        </div>
                      </div>
                      {isCaptain && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/40">
                          TEAM CAPTAIN
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      {/* Lane / Role */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] uppercase mb-1">
                          Lane / Role <span className="text-[#E63946]">*</span>
                        </label>
                        <select
                          value={player.lane || 'Gold Lane'}
                          onChange={(e) => updatePlayer(idx, 'lane', e.target.value as MLBBLaneRole)}
                          className={cn(
                            'w-full px-3 py-2 rounded-lg bg-[#0A0A0A] border text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#E63946]',
                            stepErrors[`p_${idx}_lane`] ? 'border-[#E63946]' : 'border-white/10'
                          )}
                        >
                          <option value="Gold Lane">Gold Lane</option>
                          <option value="EXP Lane">EXP Lane</option>
                          <option value="Mid Lane">Mid Lane</option>
                          <option value="Roamer">Roamer</option>
                          <option value="Jungler">Jungler</option>
                        </select>
                        {stepErrors[`p_${idx}_lane`] && (
                          <span className="text-[10px] text-[#E63946] mt-0.5 block">
                            {stepErrors[`p_${idx}_lane`]}
                          </span>
                        )}
                      </div>

                      {/* Real Name */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] uppercase mb-1">
                          Real Name <span className="text-[#E63946]">*</span>
                        </label>
                        <input
                          type="text"
                          value={player.realName || ''}
                          onChange={(e) => updatePlayer(idx, 'realName', e.target.value)}
                          placeholder="Real Name"
                          disabled={isCaptain}
                          className={cn(
                            'w-full px-3 py-2 rounded-lg bg-[#0A0A0A] border text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#E63946]',
                            stepErrors[`p_${idx}_realName`] ? 'border-[#E63946]' : 'border-white/10'
                          )}
                        />
                        {isCaptain && (
                          <span className="text-[10px] text-[#71717A] mt-0.5 block">
                            (Synced with Captain Name)
                          </span>
                        )}
                      </div>

                      {/* IGN */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] uppercase mb-1">
                          In-Game Name (IGN) <span className="text-[#E63946]">*</span>
                        </label>
                        <input
                          type="text"
                          value={player.ign || ''}
                          onChange={(e) => updatePlayer(idx, 'ign', e.target.value)}
                          placeholder="IGN (Exact spelling)"
                          className={cn(
                            'w-full px-3 py-2 rounded-lg bg-[#0A0A0A] border text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#E63946]',
                            stepErrors[`p_${idx}_ign`] ? 'border-[#E63946]' : 'border-white/10'
                          )}
                        />
                      </div>

                      {/* MLBB ID */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] uppercase mb-1">
                          Mobile Legends ID <span className="text-[#E63946]">*</span>
                        </label>
                        <input
                          type="text"
                          value={player.mlbbId || ''}
                          onChange={(e) => updatePlayer(idx, 'mlbbId', e.target.value)}
                          placeholder="e.g. 12345678 (1234)"
                          className={cn(
                            'w-full px-3 py-2 rounded-lg bg-[#0A0A0A] border text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#E63946]',
                            stepErrors[`p_${idx}_mlbbId`] ? 'border-[#E63946]' : 'border-white/10'
                          )}
                        />
                      </div>
                    </div>

                    {/* Optional Player Photo */}
                    <div className="mt-3 pt-3 border-t border-white/[0.04] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {player.photoPreviewUrl ? (
                          <div className="flex items-center gap-2">
                            <img
                              src={player.photoPreviewUrl}
                              alt="Player Photo"
                              className="w-7 h-7 rounded-full object-cover border border-[#E63946]"
                            />
                            <span className="text-[11px] text-emerald-400">Photo Attached</span>
                            <button
                              type="button"
                              onClick={() => handleRemovePlayerPhoto(idx)}
                              className="text-[10px] text-[#A1A1AA] hover:text-white underline ml-2"
                            >
                              Remove
                            </button>
                          </div>
                        ) : (
                          <label className="flex items-center gap-1.5 text-[11px] text-[#A1A1AA] hover:text-white cursor-pointer">
                            <ImageIcon className="w-3.5 h-3.5 text-[#E63946]" />
                            <span>Add Photo {requirePlayerPhotos ? <strong className="text-[#E63946] font-bold">(Required)</strong> : '(Optional)'}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/jpg,image/webp"
                              onChange={(e) => handlePlayerPhotoUpload(idx, e)}
                              className="hidden"
                            />
                          </label>
                        )}
                        {stepErrors[`p_${idx}_photo`] && (
                          <span className="text-[10px] text-[#E63946] block ml-2">
                            {stepErrors[`p_${idx}_photo`]}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-[#71717A]">Role: Starting Roster</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <PhotoPrivacyNote />
          </div>
        )}

        {/* ==================================================
            STEP 4: SUBSTITUTE ROSTER
            ================================================== */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#E63946]">
                STEP 4 OF 5
              </span>
              <h3 className="text-xl sm:text-2xl font-bold font-display uppercase tracking-wide text-white">
                SUBSTITUTE PLAYERS (OPTIONAL)
              </h3>
              <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                The 5 starting main players are mandatory. Substitute players (up to 2) are completely optional for roster backup. If you do not have substitutes, click Next to proceed to Review.
              </p>
            </div>

            {stepErrors.duplicate_mlbb && (
              <div className="p-3 rounded-lg bg-[#140608] border border-[#E63946] text-xs text-[#E63946]">
                {stepErrors.duplicate_mlbb}
              </div>
            )}

            <div className="space-y-4">
              {[5, 6].map((idx) => {
                const subNum = idx - 4;
                const player = formData.players[idx];

                return (
                  <div
                    key={idx}
                    className="p-4 sm:p-5 rounded-xl bg-[#121212] border border-white/[0.08] hover:border-white/20 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/[0.06]">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded bg-[#1C1C1C] text-xs font-mono font-bold flex items-center justify-center text-white">
                          #{idx + 1}
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-white font-display">
                          SUBSTITUTE {subNum} (OPTIONAL)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/[0.04] text-[#A1A1AA] border border-white/10">
                          OPTIONAL RESERVE
                        </span>
                        <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/40 border border-white/10">
                          <LaneIcon lane={player.lane || 'Substitute'} size="xs" showLabel />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      {/* Role / Lane */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] uppercase mb-1">
                          Role
                        </label>
                        <select
                          value={player.lane || 'Substitute'}
                          onChange={(e) => updatePlayer(idx, 'lane', e.target.value as MLBBLaneRole)}
                          className="w-full px-3 py-2 rounded-lg bg-[#0A0A0A] border border-white/10 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#E63946]"
                        >
                          <option value="Substitute">Substitute (Flex)</option>
                          <option value="Gold Lane">Gold Lane</option>
                          <option value="EXP Lane">EXP Lane</option>
                          <option value="Mid Lane">Mid Lane</option>
                          <option value="Roamer">Roamer</option>
                          <option value="Jungler">Jungler</option>
                        </select>
                      </div>

                      {/* Real Name */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] uppercase mb-1">
                          Real Name <span className="text-[#71717A] text-[10px] lowercase font-normal">(optional)</span>
                        </label>
                        <input
                          type="text"
                          value={player.realName || ''}
                          onChange={(e) => updatePlayer(idx, 'realName', e.target.value)}
                          placeholder="Real Name (Optional)"
                          className={cn(
                            'w-full px-3 py-2 rounded-lg bg-[#0A0A0A] border text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#E63946]',
                            stepErrors[`p_${idx}_realName`] ? 'border-[#E63946]' : 'border-white/10'
                          )}
                        />
                      </div>

                      {/* IGN */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] uppercase mb-1">
                          In-Game Name (IGN) <span className="text-[#71717A] text-[10px] lowercase font-normal">(optional)</span>
                        </label>
                        <input
                          type="text"
                          value={player.ign || ''}
                          onChange={(e) => updatePlayer(idx, 'ign', e.target.value)}
                          placeholder="IGN (Optional)"
                          className={cn(
                            'w-full px-3 py-2 rounded-lg bg-[#0A0A0A] border text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#E63946]',
                            stepErrors[`p_${idx}_ign`] ? 'border-[#E63946]' : 'border-white/10'
                          )}
                        />
                      </div>

                      {/* MLBB ID */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] uppercase mb-1">
                          Mobile Legends ID <span className="text-[#71717A] text-[10px] lowercase font-normal">(optional)</span>
                        </label>
                        <input
                          type="text"
                          value={player.mlbbId || ''}
                          onChange={(e) => updatePlayer(idx, 'mlbbId', e.target.value)}
                          placeholder="e.g. 98765432 (5678)"
                          className={cn(
                            'w-full px-3 py-2 rounded-lg bg-[#0A0A0A] border text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#E63946]',
                            stepErrors[`p_${idx}_mlbbId`] ? 'border-[#E63946]' : 'border-white/10'
                          )}
                        />
                      </div>
                    </div>

                    {/* Optional Player Photo */}
                    <div className="mt-3 pt-3 border-t border-white/[0.04] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {player.photoPreviewUrl ? (
                          <div className="flex items-center gap-2">
                            <img
                              src={player.photoPreviewUrl}
                              alt="Substitute Photo"
                              className="w-7 h-7 rounded-full object-cover border border-[#E63946]"
                            />
                            <span className="text-[11px] text-emerald-400">Photo Attached</span>
                            <button
                              type="button"
                              onClick={() => handleRemovePlayerPhoto(idx)}
                              className="text-[10px] text-[#A1A1AA] hover:text-white underline ml-2"
                            >
                              Remove
                            </button>
                          </div>
                        ) : (
                          <label className="flex items-center gap-1.5 text-[11px] text-[#A1A1AA] hover:text-white cursor-pointer">
                            <ImageIcon className="w-3.5 h-3.5 text-[#E63946]" />
                            <span>Add Photo {requirePlayerPhotos ? <strong className="text-[#E63946] font-bold">(Required)</strong> : '(Optional)'}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/jpg,image/webp"
                              onChange={(e) => handlePlayerPhotoUpload(idx, e)}
                              className="hidden"
                            />
                          </label>
                        )}
                        {stepErrors[`p_${idx}_photo`] && (
                          <span className="text-[10px] text-[#E63946] block ml-2">
                            {stepErrors[`p_${idx}_photo`]}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-[#71717A]">Role: Official Substitute</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <PhotoPrivacyNote />
          </div>
        )}

        {/* ==================================================
            STEP 5: REVIEW & VERIFICATION
            ================================================== */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#E63946]">
                STEP 5 OF 5
              </span>
              <h3 className="text-xl sm:text-2xl font-bold font-display uppercase tracking-wide text-white">
                ROSTER REVIEW & SUBMISSION
              </h3>
              <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                Inspect your team credentials. Once submitted, your registration will transition to UNDER REVIEW status and our referee panel will verify account authenticity.
              </p>
            </div>

            {/* Summary Overview */}
            <div className="p-5 rounded-xl bg-[#121212] border border-white/[0.08] space-y-4">
              {/* Team & Captain Header */}
              <div className="flex items-center gap-4 pb-4 border-b border-white/[0.06]">
                <div className="w-14 h-14 rounded-xl bg-[#080808] border border-[#C1121F]/40 p-1 flex items-center justify-center shrink-0">
                  {formData.teamLogoPreviewUrl ? (
                    <img
                      src={formData.teamLogoPreviewUrl}
                      alt="Logo"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : (
                    <Users className="w-6 h-6 text-[#A1A1AA]" />
                  )}
                </div>

                <div>
                  <h4 className="text-lg font-bold font-display uppercase text-white">
                    {formData.teamName}
                  </h4>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#A1A1AA] mt-0.5">
                    {formData.clanName && <span>Clan: {formData.clanName}</span>}
                    <span>Captain: {formData.captainName}</span>
                    <span>Email: {formData.captainEmail}</span>
                  </div>
                </div>
              </div>

              {/* Roster Table */}
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-white block mb-2">
                  Complete Roster
                </span>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/[0.06] text-[#A1A1AA] uppercase text-[10px]">
                        <th className="py-2 px-3">Role</th>
                        <th className="py-2 px-3">Real Name</th>
                        <th className="py-2 px-3">In-Game Name (IGN)</th>
                        <th className="py-2 px-3">MLBB ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {filledRoster(formData.players).map((p, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.02]">
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  'text-[10px] font-bold uppercase px-1.5 py-0.5 rounded',
                                  idx === 0
                                    ? 'bg-[#C1121F]/20 text-[#E63946]'
                                    : idx < 5
                                    ? 'bg-white/[0.04] text-white'
                                    : 'bg-white/[0.02] text-[#A1A1AA]'
                                )}
                              >
                                {idx === 0 ? 'Captain' : idx < 5 ? `Starter ${idx + 1}` : `Sub ${idx - 4}`}
                              </span>
                              {p.lane && (
                                <LaneIcon lane={p.lane} size="xs" showLabel />
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-3 font-medium text-white">{p.realName}</td>
                          <td className="py-2 px-3 text-[#A1A1AA]">{p.ign}</td>
                          <td className="py-2 px-3 font-mono text-white/80">{p.mlbbId}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Fair-Play Agreement Checkbox */}
            <div className="p-4 rounded-xl bg-[#0E0E0E] border border-white/[0.08]">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreedToRules}
                  onChange={(e) => setAgreedToRules(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-white/20 text-[#C1121F] focus:ring-[#E63946]"
                />
                <span className="text-xs text-[#A1A1AA] leading-relaxed">
                  I hereby confirm that all registered player IGNs and Server IDs are authentic. Our squad agrees to abide by the <strong className="text-white">Whispers of War Official Fair Play Regulations</strong>, zero-tolerance anti-cheat policies, and Infinity LK Esports committee rulings.
                </span>
              </label>
            </div>
          </div>
        )}

        {/* ==================================================
            BOTTOM ACTION BUTTONS
            ================================================== */}
        <div className="mt-8 pt-6 border-t border-white/[0.08] flex items-center justify-between gap-4">
          <div>
            {currentStep > 1 ? (
              <SecondaryButton
                type="button"
                size="md"
                onClick={handlePrevStep}
                disabled={isSubmitting}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
              >
                PREVIOUS
              </SecondaryButton>
            ) : onCancel ? (
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                CANCEL
              </Button>
            ) : null}
          </div>

          <div>
            {currentStep < 5 ? (
              <PrimaryButton
                type="button"
                size="md"
                onClick={handleNextStep}
                rightIcon={<ChevronRight className="w-4 h-4" />}
              >
                NEXT: {steps[currentStep]?.label || 'CONTINUE'}
              </PrimaryButton>
            ) : (
              <PrimaryButton
                type="submit"
                size="lg"
                disabled={isSubmitting || !agreedToRules}
                isLoading={isSubmitting}
                rightIcon={<FileCheck className="w-4 h-4" />}
                className="shadow-[0_0_25px_rgba(230,57,70,0.4)]"
              >
                {isSubmitting ? 'SUBMITTING REGISTRATION...' : 'SUBMIT REGISTRATION'}
              </PrimaryButton>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};
