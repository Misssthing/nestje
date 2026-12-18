'use client';

import { useEffect, useRef } from 'react';

/** Duimnagel-URL (…-klein.jpg) → grote foto. Geeft dezelfde URL terug als het geen duimnagel is. */
function naarVolledig(url: string): string {
  return url.replace(/-klein(\.[a-zA-Z0-9]+)(\?.*)?$/, '$1$2');
}

function valTerug(img: HTMLImageElement) {
  const volledig = naarVolledig(img.src);
  if (volledig !== img.src) img.src = volledig;
}

/**
 * Toont een duimnagel-foto (klein, dus snel) met automatische terugval op de grote foto als de
 * duimnagel (nog) niet bestaat — bijvoorbeeld bij foto's die zijn geüpload vóórdat duimnagels
 * werden gegenereerd. Geeft `src` door als duimnagel-URL (zie fotoThumbUrl in lib/config.ts).
 *
 * Let op: de pagina komt als HTML van de server. Mislukt een foto al vóórdat React de pagina heeft
 * overgenomen (gebeurt vooral op iPhone/Safari), dan komt onError nooit binnen. Daarom kijkt het
 * effect na het laden nog één keer of de foto mislukt is (complete, maar zonder breedte).
 */
export default function SlimmeFoto({
  src,
  alt,
  className,
  loading = 'lazy',
  draggable,
}: {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  draggable?: boolean;
}) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) valTerug(img);
  }, [src]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      draggable={draggable}
      onError={(e) => valTerug(e.currentTarget)}
    />
  );
}
