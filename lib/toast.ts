/** Pop-up messages. <ToastHost /> in src/App.tsx shows them above everything, including open dialogs. */
export type ToastType = 'success' | 'error' | 'info';

export const TOAST_EVENT = 'wow_toast';

export function showToast(type: ToastType, message: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { type, message } }));
}
