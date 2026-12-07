import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  async rewrites() {
    // Het overzicht en de vaste ras-/regiopagina's zonder zoekfilters (zo komen de meeste bezoekers
    // binnen, ook vanuit advertenties met ?fbclid of ?utm_…) naar een versie die een paar minuten bewaard
    // blijft (src/app/kittens-cache). Scheelt veel rekentijd bij Vercel. Met een filter in de URL blijft
    // het de gewone, altijd verse pagina.
    const filters = ['q', 'ras', 'provincie', 'soort', 'vrij', 'binnen4', 'geslacht', 'verwacht'].map((key) => ({
      type: 'query' as const,
      key,
    }));
    return {
      beforeFiles: [
        { source: '/kittens', destination: '/kittens-cache', missing: filters },
        { source: '/kittens/:pagina', destination: '/kittens-cache/:pagina', missing: filters },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    // Profielpagina's stonden kort onder /v/; oude links blijven werken.
    return [
      // De uitlegpagina op kattenverzorging.com is de enige landingspagina voor Nestje.
      { source: '/', destination: 'https://www.kattenverzorging.com/nestje/', permanent: true },
      { source: '/v/:slug', destination: '/van/:slug', permanent: true },
      { source: '/inlog', destination: '/login', permanent: true },
      { source: '/inloggen', destination: '/login', permanent: true },
    ];
  },
};

export default nextConfig;
