'use client';

import { useEffect } from 'react';

/** Kom je binnen via een link naar een ingeklapte vraag (/over#fotos)? Klap die dan open en scroll ernaartoe. */
export default function OpenBijAnker() {
  useEffect(() => {
    function open() {
      const id = window.location.hash.slice(1);
      const vraag = id ? document.getElementById(id) : null;
      if (!(vraag instanceof HTMLDetailsElement)) return;
      vraag.open = true;
      vraag.scrollIntoView({ block: 'start' });
    }
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);
  return null;
}
