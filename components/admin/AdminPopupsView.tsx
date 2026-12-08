import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, Edit3, Eye, ImagePlus, Plus, Save, Trash2, X } from 'lucide-react';
import { NavigationItemKey } from '@/types';
import { useAdminStore } from '@/lib/admin/adminStore';
import { backendSupportsPopups, uploadPopupImage } from '@/lib/sync';
import {
  getPopups,
  POPUP_FREQUENCIES,
  POPUP_PAGES,
  preparePopupImage,
  savePopups,
  SitePopup,
  usePopups,
} from '@/lib/popups';
import { PopupDialog } from '@/components/popups/PopupDialog';
import { showToast } from '@/lib/toast';
import { cn } from '@/lib/utils';

type PreparedImage = Awaited<ReturnType<typeof preparePopupImage>>;

const newPopup = (): SitePopup => ({
  id: `popup-${Date.now().toString(36)}`,
  enabled: true,
  title: '',
  text: '',
  imageUrl: '',
  pages: ['HOME'],
  frequency: 'SESSION',
  revision: 0,
});

const describePages = (pages: NavigationItemKey[]) =>
  pages.length === POPUP_PAGES.length
    ? 'All pages'
    : POPUP_PAGES.filter((p) => pages.includes(p.key)).map((p) => p.label).join(', ');

const LABEL = 'font-tech text-xs font-bold uppercase tracking-[0.14em] text-white block mb-2';
const INPUT = 'w-full px-3 py-2.5 bg-[#141414] border border-white/15 text-white text-sm focus:outline-none focus:border-[#E63946]';
const SMALL_BUTTON =
  'inline-flex items-center justify-center gap-1.5 h-10 px-3 border border-white/15 font-tech text-xs font-bold uppercase tracking-wide text-white hover:border-white/50 disabled:opacity-30 disabled:hover:border-white/15 transition-colors';
const MAIN_BUTTON =
  'inline-flex items-center justify-center gap-2 h-11 px-5 bg-[#E11D2E] hover:bg-[#F0283A] font-tech text-xs font-bold uppercase tracking-[0.14em] text-white disabled:opacity-50 transition-colors';

export const AdminPopupsView: React.FC = () => {
  const { role } = useAdminStore();
  const isSuperAdmin = role === 'SUPER_ADMIN';
  const popups = usePopups();

  const [draft, setDraft] = useState<SitePopup | null>(null);
  const [newImage, setNewImage] = useState<PreparedImage | null>(null);
  const [preview, setPreview] = useState<Pick<SitePopup, 'title' | 'text' | 'imageUrl'> | null>(null);
  const [busy, setBusy] = useState<'IMAGE' | 'SAVING' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsBackendUpdate, setNeedsBackendUpdate] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const pendingMessage = useRef<string | null>(null);

  useEffect(() => {
    if (!isSuperAdmin) return;
    backendSupportsPopups()
      .then((ok) => setNeedsBackendUpdate(!ok))
      .catch(() => {
        // Offline: saving reports its own problem
      });
  }, [isSuperAdmin]);

  // Confirm only once the change is really online
  useEffect(() => {
    const onSaved = (e: Event) => {
      const keys = (e as CustomEvent<{ keys: string[] }>).detail?.keys || [];
      if (!pendingMessage.current || !keys.includes('wow_popups_v1')) return;
      showToast('success', pendingMessage.current);
      pendingMessage.current = null;
    };
    window.addEventListener('wow_sync_saved', onSaved);
    return () => window.removeEventListener('wow_sync_saved', onSaved);
  }, []);

  if (!isSuperAdmin) {
    return <p className="p-8 border border-white/10 text-center text-sm text-[#A1A1AA]">Only a Super Admin can manage pop-ups.</p>;
  }

  const commit = (next: SitePopup[], message: string) => {
    pendingMessage.current = message;
    savePopups(next);
    showToast('info', 'Saving online...');
  };

  const openEditor = (popup: SitePopup) => {
    setDraft({ ...popup });
    setNewImage(null);
    setError(null);
  };

  const closeEditor = () => {
    setDraft(null);
    setNewImage(null);
    setError(null);
  };

  const change = (patch: Partial<SitePopup>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
    setError(null);
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    setBusy('IMAGE');
    setError(null);
    try {
      setNewImage(await preparePopupImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "This image can't be used.");
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const draftImage = newImage?.base64 || draft?.imageUrl || '';
  const draftHasContent = Boolean(draft && (draftImage || draft.title.trim() || draft.text.trim()));

  const handleSave = async () => {
    if (!draft) return;
    if (!draftHasContent) return setError('Add an image or some text first.');
    if (draft.pages.length === 0) return setError('Choose at least one page.');
    setBusy('SAVING');
    setError(null);
    try {
      const imageUrl = newImage ? await uploadPopupImage(newImage) : draft.imageUrl;
      const saved: SitePopup = {
        ...draft,
        title: draft.title.trim(),
        text: draft.text.trim(),
        imageUrl,
        revision: Date.now(),
      };
      const current = getPopups();
      const exists = current.some((p) => p.id === saved.id);
      commit(
        exists ? current.map((p) => (p.id === saved.id ? saved : p)) : [...current, saved],
        saved.enabled
          ? `Pop-up saved. Visitors see it on: ${describePages(saved.pages)}.`
          : 'Pop-up saved. It is off, so visitors do not see it.'
      );
      closeEditor();
    } catch (e) {
      const message = `Not saved: ${e instanceof Error ? e.message : 'the image could not be uploaded.'}`;
      setError(message);
      showToast('error', message);
    } finally {
      setBusy(null);
    }
  };

  const handleToggle = (popup: SitePopup) =>
    commit(
      getPopups().map((p) => (p.id === popup.id ? { ...p, enabled: !popup.enabled } : p)),
      popup.enabled ? 'Pop-up turned off.' : `Pop-up turned on for: ${describePages(popup.pages)}.`
    );

  const handleMove = (index: number, step: -1 | 1) => {
    const next = getPopups();
    if (!next[index] || !next[index + step]) return;
    [next[index], next[index + step]] = [next[index + step], next[index]];
    commit(next, 'Order saved.');
  };

  const handleDelete = (popup: SitePopup) => {
    if (!window.confirm(`Delete the pop-up "${popup.title || 'Image only'}"?\n\nThis can't be undone.`)) return;
    commit(getPopups().filter((p) => p.id !== popup.id), 'Pop-up deleted.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h1 className="font-impact text-4xl sm:text-5xl uppercase leading-[0.95] text-white">Pop-ups</h1>
          <p className="mt-2 text-sm text-[#A1A1AA] max-w-xl">
            Messages that open over the pages you choose. If a page has more than one, they show one after the other in this order.
          </p>
        </div>
        {!draft && (
          <button type="button" id="new-popup-btn" onClick={() => openEditor(newPopup())} disabled={needsBackendUpdate} className={MAIN_BUTTON}>
            <Plus className="w-4 h-4" /> New pop-up
          </button>
        )}
      </div>

      {needsBackendUpdate && (
        <div role="alert" className="p-4 border border-amber-500/50 bg-amber-950/30 text-sm text-amber-200 flex gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>Update the Apps Script first (Code.gs and Sync.gs, then a new deployment version). Until then pop-ups can't be saved.</span>
        </div>
      )}

      {draft ? (
        <div id="popup-editor" className="p-5 sm:p-6 bg-[#0B0B0B] border border-white/10 space-y-6">
          <div>
            <span className={LABEL}>Image (optional)</span>
            <div className="flex flex-wrap items-center gap-4">
              {draftImage && (
                <img
                  src={draftImage}
                  alt="Pop-up image"
                  referrerPolicy="no-referrer"
                  className="max-w-[240px] max-h-[180px] object-contain bg-black border border-white/10"
                />
              )}
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => fileInput.current?.click()} disabled={busy !== null} className={SMALL_BUTTON}>
                  <ImagePlus className="w-4 h-4" />
                  {busy === 'IMAGE' ? 'Opening...' : draftImage ? 'Change image' : 'Choose image'}
                </button>
                {draftImage && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => {
                      setNewImage(null);
                      change({ imageUrl: '' });
                    }}
                    className={SMALL_BUTTON}
                  >
                    <X className="w-4 h-4" /> Remove
                  </button>
                )}
              </div>
              <input
                ref={fileInput}
                id="popup-image-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>
            <p className="mt-2 text-xs text-[#A1A1AA]">Any size or shape works. It is never cropped. Animated GIFs show as a still image.</p>
          </div>

          <div>
            <label htmlFor="popup-title" className={LABEL}>Title (optional)</label>
            <input id="popup-title" type="text" maxLength={80} value={draft.title} onChange={(e) => change({ title: e.target.value })} className={INPUT} />
          </div>

          <div>
            <label htmlFor="popup-text" className={LABEL}>Text (optional)</label>
            <textarea id="popup-text" rows={4} maxLength={1500} value={draft.text} onChange={(e) => change({ text: e.target.value })} className={INPUT} />
          </div>

          <fieldset>
            <legend className={LABEL}>Show on these pages</legend>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => change({ pages: draft.pages.length === POPUP_PAGES.length ? [] : POPUP_PAGES.map((p) => p.key) })}
                aria-pressed={draft.pages.length === POPUP_PAGES.length}
                className={cn(SMALL_BUTTON, draft.pages.length === POPUP_PAGES.length && 'bg-white text-black border-white')}
              >
                All pages
              </button>
              {POPUP_PAGES.map((page) => {
                const isOn = draft.pages.includes(page.key);
                return (
                  <button
                    key={page.key}
                    type="button"
                    data-page={page.key}
                    aria-pressed={isOn}
                    onClick={() => change({ pages: isOn ? draft.pages.filter((k) => k !== page.key) : [...draft.pages, page.key] })}
                    className={cn(SMALL_BUTTON, isOn && 'bg-[#E11D2E] border-[#E11D2E]')}
                  >
                    {page.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="popup-frequency" className={LABEL}>How often each visitor sees it</label>
              <select
                id="popup-frequency"
                value={draft.frequency}
                onChange={(e) => change({ frequency: e.target.value as SitePopup['frequency'] })}
                className={INPUT}
              >
                {POPUP_FREQUENCIES.map((f) => (
                  <option key={f.key} value={f.key}>{f.label}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-3 sm:mt-7 text-sm font-semibold text-white cursor-pointer">
              <input id="popup-enabled" type="checkbox" checked={draft.enabled} onChange={(e) => change({ enabled: e.target.checked })} className="w-5 h-5 accent-[#E11D2E]" />
              Visible to visitors
            </label>
          </div>

          {error && (
            <div id="popup-error" role="alert" className="p-3 border border-[#E63946] bg-red-950/40 text-sm text-red-200">{error}</div>
          )}

          <div className="flex flex-wrap gap-3 pt-2 border-t border-white/10">
            <button type="button" id="save-popup-btn" onClick={handleSave} disabled={busy !== null} className={cn(MAIN_BUTTON, 'mt-4')}>
              <Save className="w-4 h-4" />
              {busy === 'SAVING' ? (newImage ? 'Uploading image...' : 'Saving...') : 'Save pop-up'}
            </button>
            <button
              type="button"
              onClick={() => setPreview({ title: draft.title, text: draft.text, imageUrl: draftImage })}
              disabled={busy !== null || !draftHasContent}
              className={cn(SMALL_BUTTON, 'h-11 mt-4')}
            >
              <Eye className="w-4 h-4" /> Preview
            </button>
            <button type="button" onClick={closeEditor} disabled={busy !== null} className={cn(SMALL_BUTTON, 'h-11 mt-4')}>
              Cancel
            </button>
          </div>
        </div>
      ) : popups.length === 0 ? (
        <p className="p-10 border border-dashed border-white/15 text-center text-sm text-[#A1A1AA]">No pop-ups yet.</p>
      ) : (
        <ul className="space-y-3">
          {popups.map((popup, i) => (
            <li key={popup.id} data-popup={popup.id} className="p-4 bg-[#0B0B0B] border border-white/10 flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-20 h-16 shrink-0 bg-black border border-white/10 flex items-center justify-center overflow-hidden">
                  {popup.imageUrl ? (
                    <img src={popup.imageUrl} alt="" referrerPolicy="no-referrer" className="max-w-full max-h-full object-contain" />
                  ) : (
                    <span className="text-xs text-[#A1A1AA]">Text</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-tech font-bold text-white truncate">{popup.title || popup.text || 'Image only'}</p>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    {describePages(popup.pages)} · {POPUP_FREQUENCIES.find((f) => f.key === popup.frequency)?.label}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={popup.enabled}
                  aria-label="Visible to visitors"
                  onClick={() => handleToggle(popup)}
                  className={cn(SMALL_BUTTON, 'w-16', popup.enabled ? 'bg-emerald-600 border-emerald-600' : 'text-[#A1A1AA]')}
                >
                  {popup.enabled ? 'On' : 'Off'}
                </button>
                <button type="button" onClick={() => setPreview(popup)} className={SMALL_BUTTON}><Eye className="w-4 h-4" /> Preview</button>
                <button type="button" onClick={() => openEditor(popup)} className={SMALL_BUTTON}><Edit3 className="w-4 h-4" /> Edit</button>
                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => handleMove(i, -1)} className={SMALL_BUTTON}><ArrowUp className="w-4 h-4" /></button>
                <button type="button" aria-label="Move down" disabled={i === popups.length - 1} onClick={() => handleMove(i, 1)} className={SMALL_BUTTON}><ArrowDown className="w-4 h-4" /></button>
                <button type="button" aria-label="Delete" onClick={() => handleDelete(popup)} className={cn(SMALL_BUTTON, 'text-red-400')}><Trash2 className="w-4 h-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {preview && (
        <PopupDialog title={preview.title} text={preview.text} imageUrl={preview.imageUrl} onClose={() => setPreview(null)} />
      )}
    </div>
  );
};
