import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PopupDialogProps {
  title: string;
  text: string;
  imageUrl: string;
  onClose: () => void;
}

/**
 * One pop-up: an image, text, or both. The image always keeps its own shape and is
 * shrunk to fit the screen, so any resolution works. Nothing shows until it has loaded.
 */
export const PopupDialog: React.FC<PopupDialogProps> = ({ title, text, imageUrl, onClose }) => {
  const hasText = Boolean(title.trim() || text.trim());
  const [image, setImage] = useState<'LOADING' | 'READY' | 'FAILED'>(imageUrl ? 'LOADING' : 'FAILED');
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!imageUrl) {
      setImage('FAILED');
      return;
    }
    setImage('LOADING');
    const loader = new Image();
    loader.referrerPolicy = 'no-referrer';
    loader.onload = () => setImage('READY');
    loader.onerror = () => setImage('FAILED');
    loader.src = imageUrl;
    return () => {
      loader.onload = null;
      loader.onerror = null;
    };
  }, [imageUrl]);

  const isOpen = image === 'READY' || (image === 'FAILED' && hasText);

  useEffect(() => {
    // An image-only pop-up whose image can't load has nothing to show
    if (image === 'FAILED' && imageUrl && !hasText) onCloseRef.current();
  }, [image, imageUrl, hasText]);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      // The close button is the only control, so keep keyboard focus on it
      if (e.key === 'Tab') {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      previousFocus?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;
  const showImage = image === 'READY';

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="site-popup"
        role="dialog"
        aria-modal="true"
        aria-label={title.trim() || 'Announcement'}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'relative flex flex-col max-w-full max-h-[calc(100dvh-2rem)] bg-[#0B0B0B] border border-white/15 border-t-2 border-t-[#E11D2E] shadow-[0_30px_90px_rgba(0,0,0,0.9)]',
          hasText ? 'w-[560px]' : 'min-w-[160px] min-h-[96px] items-center justify-center'
        )}
      >
        <button
          ref={closeRef}
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute top-2 right-2 z-10 w-11 h-11 flex items-center justify-center bg-black/80 border border-white/30 text-white hover:bg-[#E11D2E] hover:border-[#E11D2E] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {showImage && (
          <img
            src={imageUrl}
            alt={title.trim() || 'Announcement'}
            referrerPolicy="no-referrer"
            className={cn(
              'block object-contain',
              hasText
                ? 'w-full min-h-0 max-h-[60dvh] bg-black'
                : 'w-auto h-auto max-w-[min(calc(100vw-2rem-2px),1100px)] max-h-[calc(100dvh-2rem-4px)]'
            )}
          />
        )}

        {hasText && (
          <div className={cn('p-6 overflow-y-auto min-h-[5rem]', showImage ? 'shrink' : 'pr-16')}>
            {title.trim() && (
              <h2 className="font-impact text-3xl sm:text-4xl uppercase leading-none text-white break-words">{title}</h2>
            )}
            {text.trim() && (
              <p className={cn('font-tech text-[15px] leading-relaxed text-[#D4D4D8] whitespace-pre-line break-words', title.trim() && 'mt-3')}>
                {text}
              </p>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
