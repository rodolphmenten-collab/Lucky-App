'use client';

import { useLanguage } from '@/components/LanguageProvider';

/**
 * Suivre le lieu sur Instagram.
 *
 * Demandé après la première soirée : quelqu'un qui a passé une bonne soirée
 * veut suivre l'établissement, mais sortait de Lucky, cherchait l'enseigne à
 * la main et tombait sur trois comptes au nom voisin. Un bouton supprime les
 * trois étapes.
 *
 * `target="_blank"` plutôt qu'une navigation : la personne est dans la salle,
 * et revenir doit lui coûter un geste, pas un nouveau scan du QR.
 */
export function InstagramLieu({ url, venueName }: { url: string; venueName: string }) {
  const { t } = useLanguage();

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border hairline px-5 py-3 text-sm text-bone-dim transition-colors hover:border-brass hover:text-brass"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
      <span translate="no">{venueName}</span>
      <span className="text-bone-faint">·</span>
      <span>{t.join.suivreInstagram}</span>
    </a>
  );
}
