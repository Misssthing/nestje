'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/** Foto groot op een donker scherm, met swipen/pijltjes tussen meerdere foto's. Sluit met kruisje, Escape of tikken buiten de foto. */
export default function Lightbox({
  fotos,
  naam,
  index,
  onIndexChange,
  onClose,
}: {
  fotos: string[];
  naam: string;
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
}) {
  const startX = useRef<number | null>(null);

  useEffect(() => {
    const vorigeOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const toets = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onIndexChange(Math.max(0, index - 1));
      else if (e.key === 'ArrowRight') onIndexChange(Math.min(fotos.length - 1, index + 1));
    };
    window.addEventListener('keydown', toets);
    return () => {
      document.body.style.overflow = vorigeOverflow;
      window.removeEventListener('keydown', toets);
    };
  }, [index, fotos.length, onIndexChange, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`Foto van ${naam}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => {
        startX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (startX.current == null) return;
        const dx = e.changedTouches[0].clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) < 40) return;
        if (dx < 0) onIndexChange(Math.min(fotos.length - 1, index + 1));
        else onIndexChange(Math.max(0, index - 1));
      }}
    >
      <button type="button" className="lightbox-sluit" aria-label="Sluiten" onClick={onClose}>
        ✕
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={fotos[index]}
        className="lightbox-foto"
        src={fotos[index]}
        alt={fotos.length > 1 ? `Foto ${index + 1} van ${fotos.length} — ${naam}` : `Foto van ${naam}`}
      />
      {fotos.length > 1 && (
        <>
          <button
            type="button"
            className="lightbox-pijl vorige"
            aria-label="Vorige foto"
            disabled={index === 0}
            onClick={() => onIndexChange(index - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="lightbox-pijl volgende"
            aria-label="Volgende foto"
            disabled={index === fotos.length - 1}
            onClick={() => onIndexChange(index + 1)}
          >
            ›
          </button>
          <div className="lightbox-stippen">
            {fotos.map((src, i) => (
              <button
                type="button"
                key={src}
                className={i === index ? 'aan' : ''}
                aria-label={`Foto ${i + 1} van ${fotos.length}`}
                aria-current={i === index}
                onClick={() => onIndexChange(i)}
              />
            ))}
          </div>
        </>
      )}
    </div>,
    document.body,
  );
}
