/**
 * Pop-ups shown to visitors. Created in Admin → Pop-ups and shared through the backend (lib/sync).
 */
import { useEffect, useState } from 'react';
import { NavigationItemKey } from '@/types';
import { safeGetItem, safeSetItem } from '@/lib/storage/quotaManager';

const POPUPS_KEY = 'wow_popups_v1';
const SEEN_KEY = 'wow_popups_seen';
const UPDATE_EVENT = 'wow_popups_updated';

export type PopupFrequency = 'ALWAYS' | 'SESSION' | 'DAILY' | 'ONCE';

export interface SitePopup {
  id: string;
  enabled: boolean;
  title: string;
  text: string;
  imageUrl: string;
  pages: NavigationItemKey[];
  frequency: PopupFrequency;
  /** Changes when the pop-up is edited, so people who closed the old version see the new one */
  revision: number;
}

export const POPUP_PAGES: Array<{ key: NavigationItemKey; label: string }> = [
  { key: 'HOME', label: 'Home' },
  { key: 'TEAMS', label: 'Teams' },
  { key: 'MATCHES', label: 'Matches' },
  { key: 'BRACKETS', label: 'Brackets' },
  { key: 'STANDINGS', label: 'Standings' },
  { key: 'RULES', label: 'Rules' },
  { key: 'REGISTER', label: 'Register' },
];

export const POPUP_FREQUENCIES: Array<{ key: PopupFrequency; label: string }> = [
  { key: 'SESSION', label: 'Once per visit' },
  { key: 'ALWAYS', label: 'Every time the page is opened' },
  { key: 'DAILY', label: 'Once a day' },
  { key: 'ONCE', label: 'Only once per person' },
];

export function getPopups(): SitePopup[] {
  try {
    const parsed = JSON.parse(safeGetItem(POPUPS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((p) => p && p.id && Array.isArray(p.pages)) : [];
  } catch {
    return [];
  }
}

/** Saves on this device; lib/sync sends it online within a few seconds. */
export function savePopups(popups: SitePopup[]): void {
  safeSetItem(POPUPS_KEY, JSON.stringify(popups));
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
}

export function usePopups(): SitePopup[] {
  const [popups, setPopups] = useState<SitePopup[]>(getPopups);
  useEffect(() => {
    const refresh = () => setPopups(getPopups());
    const onStorage = (e: StorageEvent) => {
      if (e.key === POPUPS_KEY) refresh();
    };
    window.addEventListener(UPDATE_EVENT, refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(UPDATE_EVENT, refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return popups;
}

/* ---------------- who has already seen what ---------------- */

export const popupKey = (p: SitePopup): string => `${p.id}:${p.revision}`;

function readSeen(storage: () => Storage): Record<string, number> {
  try {
    return JSON.parse(storage().getItem(SEEN_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

const storageFor = (p: SitePopup) => () => (p.frequency === 'SESSION' ? window.sessionStorage : window.localStorage);

export function hasSeenPopup(p: SitePopup): boolean {
  if (p.frequency === 'ALWAYS') return false;
  const seenAt = readSeen(storageFor(p))[popupKey(p)];
  if (!seenAt) return false;
  return p.frequency !== 'DAILY' || new Date(seenAt).toDateString() === new Date().toDateString();
}

export function markPopupSeen(p: SitePopup): void {
  if (p.frequency === 'ALWAYS') return;
  try {
    const seen = readSeen(storageFor(p));
    // Only the latest version of each pop-up is worth remembering
    Object.keys(seen).forEach((k) => k.startsWith(`${p.id}:`) && delete seen[k]);
    seen[popupKey(p)] = Date.now();
    storageFor(p)().setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    // Storage blocked: the pop-up simply shows again next time
  }
}

/* ---------------- images ---------------- */

const MAX_SIDE = 1920;

/** Prepares an image of any size or shape for upload. The shape is never changed or cropped. */
export async function preparePopupImage(file: File): Promise<{ base64: string; mimeType: string; fileName: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = objectUrl;
    try {
      await img.decode();
    } catch {
      throw new Error("This file can't be opened as an image. Use a PNG, JPG or WebP.");
    }
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("This browser can't prepare the image.");
    const isJpeg = file.type === 'image/jpeg';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // WebP keeps transparency and is small. Browsers that can't make it return a PNG instead.
    let base64 = canvas.toDataURL(isJpeg ? 'image/jpeg' : 'image/webp', 0.9);
    if (base64.length > 6 * 1024 * 1024) {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#0B0B0B';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      base64 = canvas.toDataURL('image/jpeg', 0.85);
    }
    const mimeType = base64.slice(5, base64.indexOf(';'));
    const name = file.name.replace(/\.[^.]+$/, '') || 'popup';
    return { base64, mimeType, fileName: `${name}.${mimeType.split('/')[1]}` };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
