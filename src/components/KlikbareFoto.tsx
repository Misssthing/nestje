'use client';

import { useState } from 'react';
import Lightbox from './Lightbox';

/** Eén losse foto (bijv. van een ouder) die bij een tik groot opent. */
export default function KlikbareFoto({
  src,
  alt,
  naam,
}: {
  src: string;
  alt: string;
  naam: string;
}) {
  const [groot, setGroot] = useState(false);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" onClick={() => setGroot(true)} />
      {groot && <Lightbox fotos={[src]} naam={naam} index={0} onIndexChange={() => {}} onClose={() => setGroot(false)} />}
    </>
  );
}
