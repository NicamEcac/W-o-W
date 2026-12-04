/**
 * WHISPERS OF WAR — PLAYER CARD CAROUSEL
 * Cover-flow style roster: the focused card is large and white, neighbours are
 * smaller red cards stacked behind it. Swipe / drag, arrow keys, the arrow
 * buttons, the dots, or clicking a side card all move the focus.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PlayerCardData {
  ign: string;
  lane: string;
  photoUrl?: string;
  isCaptain?: boolean;
  isSubstitute?: boolean;
}

export interface PlayerCardCarouselProps {
  players: PlayerCardData[];
  teamName: string;
  className?: string;
}

/** Ask Google Drive for a larger thumbnail than the stored 512px one. */
function sharpen(url?: string): string | undefined {
  if (!url) return url;
  return url.replace(/([?&]sz=)w\d+/, '$1w900');
}

const CARD_CLIP =
  'polygon(22px 0, calc(100% - 22px) 0, 100% 22px, 100% calc(100% - 22px), calc(100% - 22px) 100%, 22px 100%, 0 calc(100% - 22px), 0 22px)';
const BAR_CLIP = 'polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)';

const PlayerPhoto: React.FC<{ player: PlayerCardData; active: boolean }> = ({ player, active }) => {
  const [failed, setFailed] = useState(false);
  const src = sharpen(player.photoUrl);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={player.ign}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setFailed(true)}
        className="absolute inset-0 w-full h-full object-cover object-top select-none"
      />
    );
  }
  // No photo: emblem + initials so the card still looks finished
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <img
        src="/assets/brand/wow-mark.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className={cn('h-[85%] w-auto select-none', active ? 'opacity-25' : 'opacity-20 [filter:brightness(0.2)]')}
      />
      <span
        className={cn(
          'absolute font-impact text-7xl uppercase',
          active ? 'text-black/80' : 'text-white/85'
        )}
      >
        {player.ign.replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || '?'}
      </span>
    </div>
  );
};

export const PlayerCardCarousel: React.FC<PlayerCardCarouselProps> = ({ players, teamName, className }) => {
  const count = players.length;
  const [active, setActive] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [cardW, setCardW] = useState(280);
  const drag = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Card size follows the available width
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      setCardW(w < 420 ? Math.min(250, w * 0.68) : w < 768 ? 260 : 290);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const go = useCallback(
    (i: number) => setActive(() => Math.max(0, Math.min(count - 1, i))),
    [count]
  );

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(active - 1);
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    // Arrow buttons handle their own clicks
    if ((e.target as HTMLElement).closest('[data-carousel-nav]')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { x: e.clientX, id: e.pointerId, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 6) drag.current.moved = true;
    setDragX(dx);
  };
  const endDrag = () => {
    if (!drag.current) return;
    const threshold = cardW * 0.18;
    if (dragX < -threshold) go(active + Math.max(1, Math.round(-dragX / (cardW * 0.6))));
    else if (dragX > threshold) go(active - Math.max(1, Math.round(dragX / (cardW * 0.6))));
    setDragX(0);
    // keep "moved" until the click handler has run
    setTimeout(() => {
      drag.current = null;
    }, 0);
  };

  if (count === 0) return null;

  const spacing = cardW * 0.62;
  const dragShift = dragX / spacing; // in "cards"
  const current = players[active];

  return (
    <div className={cn('relative w-full', className)}>
      {/* Stage */}
      <div
        ref={wrapRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={`${teamName} player cards`}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        onDragStart={(e) => e.preventDefault()}
        className="relative w-full overflow-hidden select-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E63946]/60"
        style={{ height: cardW * 1.62 + 40, touchAction: 'pan-y' }}
      >
        {players.map((p, i) => {
          const offset = i - active + dragShift;
          const abs = Math.abs(offset);
          if (abs > 3.2) return null;
          const isActive = i === active;
          const scale = Math.max(0.62, 1 - abs * 0.13);
          const x = offset * spacing * (1 - Math.min(abs, 3) * 0.06);
          const z = 50 - Math.round(abs * 10);
          const settled = dragX === 0;
          return (
            <div
              key={`${p.ign}-${i}`}
              aria-hidden={!isActive}
              onClick={() => {
                if (drag.current?.moved) return;
                if (!isActive) go(i);
              }}
              className={cn(
                'absolute left-1/2 top-1/2',
                settled && 'transition-[transform,opacity,filter] duration-500 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)]'
              )}
              style={{
                width: cardW,
                height: cardW * 1.5,
                zIndex: z,
                transform: `translate(-50%, -50%) translateX(${x}px) scale(${scale})`,
                opacity: abs > 2.6 ? Math.max(0, 3.2 - abs) : 1,
                filter: isActive ? 'none' : `brightness(${Math.max(0.55, 1 - abs * 0.18)})`,
              }}
            >
              {/* Glow behind the focused card */}
              {isActive && (
                <div aria-hidden="true" className="absolute -inset-6 bg-white/10 blur-2xl pointer-events-none" />
              )}
              <div
                className={cn(
                  'relative w-full h-full overflow-hidden flex flex-col',
                  isActive ? 'bg-[#EDEDED]' : 'bg-gradient-to-br from-[#D41428] via-[#A50E1E] to-[#5C0811]'
                )}
                style={{ clipPath: CARD_CLIP }}
              >
                {/* Camo-like texture on red cards */}
                {!isActive && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-25 mix-blend-multiply"
                    style={{
                      backgroundImage:
                        'radial-gradient(ellipse at 20% 30%, #3a0006 0 18%, transparent 19%), radial-gradient(ellipse at 75% 60%, #3a0006 0 15%, transparent 16%), radial-gradient(ellipse at 40% 80%, #3a0006 0 12%, transparent 13%)',
                    }}
                  />
                )}

                {/* Header: IGN + lane */}
                <div className="relative z-10 flex items-start justify-between gap-2 px-5 pt-5">
                  <div className="min-w-0">
                    <h3
                      className={cn(
                        'font-impact uppercase leading-[0.9] truncate',
                        isActive ? 'text-[#0A0A0A] text-[2.1rem]' : 'text-white text-3xl'
                      )}
                      title={p.ign}
                    >
                      {p.ign}
                    </h3>
                    {(p.isCaptain || p.isSubstitute) && (
                      <span
                        className={cn(
                          'mt-1.5 inline-flex items-center gap-1 font-tech text-[9px] font-bold tracking-[0.22em] uppercase px-1.5 py-0.5',
                          p.isCaptain
                            ? isActive
                              ? 'bg-[#E11D2E] text-white'
                              : 'bg-white text-[#A50E1E]'
                            : isActive
                            ? 'bg-black/10 text-black/60'
                            : 'bg-black/25 text-white/80'
                        )}
                      >
                        {p.isCaptain && <Crown className="w-2.5 h-2.5" />}
                        {p.isCaptain ? 'Captain' : 'Substitute'}
                      </span>
                    )}
                  </div>
                  <span
                    className={cn(
                      'shrink-0 font-impact text-base uppercase leading-none pt-1.5 text-right',
                      isActive ? 'text-[#0A0A0A]' : 'text-white/90'
                    )}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>

                {/* Photo */}
                <div className="relative flex-1 mx-3 mt-3 overflow-hidden">
                  <PlayerPhoto player={p} active={isActive} />
                  <div
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t pointer-events-none',
                      isActive ? 'from-[#EDEDED]' : 'from-[#7A0A16]'
                    )}
                  />
                </div>

                {/* Bottom bar: role / lane */}
                <div className="relative z-10 px-4 pb-4 -mt-4">
                  <div
                    className={cn(
                      'h-12 flex items-center justify-center font-tech text-xs font-bold uppercase tracking-[0.2em]',
                      isActive
                        ? 'bg-gradient-to-r from-[#E11D2E] via-[#B5101F] to-[#4A0710] text-white shadow-[0_8px_24px_-6px_rgba(225,29,46,0.8)]'
                        : 'bg-[#F2F2F2] text-[#B5101F]'
                    )}
                    style={{ clipPath: BAR_CLIP }}
                  >
                    {p.lane || 'Player'}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Arrow buttons */}
        <button
          type="button"
          onClick={() => go(active - 1)}
          disabled={active === 0}
          aria-label="Previous player"
          data-carousel-nav
          className="absolute left-1 sm:left-4 top-1/2 -translate-y-1/2 z-[60] w-11 h-11 flex items-center justify-center border border-white/25 bg-black/60 text-white hover:border-[#E63946] hover:bg-[#E11D2E] disabled:opacity-25 disabled:pointer-events-none transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => go(active + 1)}
          disabled={active === count - 1}
          aria-label="Next player"
          data-carousel-nav
          className="absolute right-1 sm:right-4 top-1/2 -translate-y-1/2 z-[60] w-11 h-11 flex items-center justify-center border border-white/25 bg-black/60 text-white hover:border-[#E63946] hover:bg-[#E11D2E] disabled:opacity-25 disabled:pointer-events-none transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Caption + dots */}
      <div className="mt-2 flex flex-col items-center gap-3">
        <p className="font-tech text-[11px] font-bold tracking-[0.24em] uppercase text-[#A1A1AA]" aria-live="polite">
          <span className="text-white">{current.ign}</span> · {current.lane}
          <span className="text-[#52525B]"> · {active + 1}/{count}</span>
        </p>
        <div className="flex items-center gap-2">
          {players.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show ${p.ign}`}
              aria-current={i === active}
              className={cn('h-1.5 transition-all duration-300', i === active ? 'w-8 bg-[#E11D2E]' : 'w-3 bg-white/20 hover:bg-white/40')}
            />
          ))}
        </div>
        <p className="font-tech text-[10px] tracking-[0.2em] uppercase text-[#52525B]">Swipe or use the arrows</p>
      </div>
    </div>
  );
};
