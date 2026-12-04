import { useEffect, useState } from 'react';
import type { TournamentSettings } from '@/types/admin';

/** Sri Lanka time offset used for all tournament times. */
export const SLST_OFFSET = '+05:30';

/** Parses a stored deadline (ISO with offset, or a bare "YYYY-MM-DDTHH:mm" in Sri Lanka time). */
export function parseDeadline(value?: string | null): Date | null {
  if (!value || !String(value).trim()) return null;
  const v = String(value).trim();
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(v);
  const withSeconds = /T\d{2}:\d{2}$/.test(v) ? `${v}:00` : v;
  const d = new Date(hasZone ? v : `${withSeconds}${SLST_OFFSET}`);
  return isNaN(d.getTime()) ? null : d;
}

/** Converts a stored deadline into the value a <input type="datetime-local"> expects (Sri Lanka time). */
export function deadlineToInputValue(value?: string | null): string {
  const d = parseDeadline(value);
  if (!d) return '';
  const slst = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
  return slst.toISOString().slice(0, 16);
}

/** Converts a datetime-local value (entered in Sri Lanka time) to the stored ISO string. */
export function inputValueToDeadline(value: string): string {
  if (!value) return '';
  return `${value.length === 16 ? `${value}:00` : value}${SLST_OFFSET}`;
}

export interface RegistrationWindow {
  deadline: Date | null;
  /** Admin switch is on (missing setting counts as on) */
  manuallyOpen: boolean;
  /** The deadline has passed */
  deadlinePassed: boolean;
  /** Registration is accepting teams right now */
  isOpen: boolean;
}

export function getRegistrationWindow(settings?: Partial<TournamentSettings> | null, now = Date.now()): RegistrationWindow {
  const deadline = parseDeadline(settings?.registrationDeadline);
  const manuallyOpen = settings?.registrationOpen ?? true;
  const deadlinePassed = !!deadline && now >= deadline.getTime();
  return { deadline, manuallyOpen, deadlinePassed, isOpen: manuallyOpen && !deadlinePassed };
}

/**
 * Same as getRegistrationWindow, but re-evaluates when the deadline is reached,
 * so pages switch to "closed" without a reload.
 */
export function useRegistrationWindow(settings?: Partial<TournamentSettings> | null): RegistrationWindow {
  const [now, setNow] = useState(() => Date.now());
  const win = getRegistrationWindow(settings, now);
  const deadlineMs = win.deadline?.getTime() ?? null;

  useEffect(() => {
    if (deadlineMs === null || Date.now() >= deadlineMs) return;
    const wait = Math.min(deadlineMs - Date.now() + 500, 2 ** 31 - 1);
    const t = setTimeout(() => setNow(Date.now()), wait);
    return () => clearTimeout(t);
  }, [deadlineMs, now]);

  return win;
}
