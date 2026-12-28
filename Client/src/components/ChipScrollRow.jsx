import { useCallback, useEffect, useRef, useState } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';

/**
 * Boutique horizontal scroll strip for filter chips and tabs:
 * hides the raw OS scrollbar and adds edge fades plus smooth arrow controls when overflowing.
 */
export function ChipScrollRow({
  children,
  className = '',
  fadeFrom = 'from-white',
  activeKey,
  role,
  'aria-label': ariaLabel,
}) {
  const scrollerRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const syncEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(maxScroll - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;

    syncEdges();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncEdges) : null;
    ro?.observe(el);
    window.addEventListener('resize', syncEdges);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncEdges);
    };
  }, [syncEdges, children]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const active = el.querySelector('[aria-pressed="true"]');
    if (active) {
      active.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
    const timer = setTimeout(syncEdges, 220);
    return () => clearTimeout(timer);
  }, [activeKey, syncEdges]);

  function scrollStep(direction) {
    const el = scrollerRef.current;
    if (!el) return;
    const amount = Math.max(160, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * amount, behavior: 'smooth' });
  }

  return (
    <div className="relative flex items-center">
      {canLeft && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r ${fadeFrom} to-transparent`}
          />
          <button
            type="button"
            onClick={() => scrollStep(-1)}
            aria-label="Scroll options left"
            className="absolute left-0 z-20 grid size-7 place-items-center rounded-full border border-gold/50 bg-white/95 text-wine shadow-sm backdrop-blur-xs transition hover:border-wine hover:bg-blush"
          >
            <CaretLeft size={14} weight="bold" />
          </button>
        </>
      )}

      <div
        ref={scrollerRef}
        onScroll={syncEdges}
        role={role}
        aria-label={ariaLabel}
        className={`chip-row !pb-0 w-full ${canLeft ? 'pl-8' : ''} ${canRight ? 'pr-8' : ''} ${className}`}
      >
        {children}
      </div>

      {canRight && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l ${fadeFrom} to-transparent`}
          />
          <button
            type="button"
            onClick={() => scrollStep(1)}
            aria-label="Scroll options right"
            className="absolute right-0 z-20 grid size-7 place-items-center rounded-full border border-gold/50 bg-white/95 text-wine shadow-sm backdrop-blur-xs transition hover:border-wine hover:bg-blush"
          >
            <CaretRight size={14} weight="bold" />
          </button>
        </>
      )}
    </div>
  );
}
