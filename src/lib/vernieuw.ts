/**
 * Laat de openbare pagina van een nestje meteen verversen na een wijziging in het beheer (zie
 * /api/n/[slug]/vernieuw). Een paar wijzigingen vlak na elkaar worden samengevoegd tot één verzoek.
 */
const wachtend = new Map<string, ReturnType<typeof setTimeout>>();

export function vernieuwPagina(slug: string | null | undefined) {
  if (!slug || typeof window === 'undefined') return;
  const oud = wachtend.get(slug);
  if (oud) clearTimeout(oud);
  wachtend.set(
    slug,
    setTimeout(() => {
      wachtend.delete(slug);
      void fetch(`/api/n/${slug}/vernieuw`, { method: 'POST', keepalive: true }).catch(() => {});
    }, 1500),
  );
}
