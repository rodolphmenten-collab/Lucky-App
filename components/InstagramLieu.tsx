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
 * Placé au-dessus de l'opt-in e-mail et porté par le logo en couleurs : c'est
 * le geste que la personne fait d'elle-même en fin de soirée, l'opt-in est
 * celui qu'elle accepte. L'un se reconnaît d'un coup d'œil, l'autre se lit.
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
      className="mb-3 flex w-full items-center gap-3 rounded-2xl border hairline bg-ink-800 px-4 py-3 text-left transition-colors hover:border-brass"
    >
      <span className="shrink-0">
        <svg viewBox="0 0 24 24" aria-hidden className="h-9 w-9">
          <defs>
            <linearGradient id="ig-lucky" x1="0" y1="24" x2="24" y2="0">
              <stop offset="0%" stopColor="#FEDA75" />
              <stop offset="25%" stopColor="#FA7E1E" />
              <stop offset="50%" stopColor="#D62976" />
              <stop offset="75%" stopColor="#962FBF" />
              <stop offset="100%" stopColor="#4F5BD5" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="22" height="22" rx="6.5" fill="url(#ig-lucky)" />
          <rect
            x="5.9"
            y="5.9"
            width="12.2"
            height="12.2"
            rx="4"
            fill="none"
            stroke="#fff"
            strokeWidth="1.5"
          />
          <circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" strokeWidth="1.5" />
          <circle cx="16.6" cy="7.4" r="1.05" fill="#fff" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm text-bone">
          <span translate="no">{venueName}</span>
        </span>
        <span className="block text-xs text-bone-faint">{t.join.suivreInstagram}</span>
      </span>
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="h-4 w-4 shrink-0 text-bone-faint"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M9 6l6 6-6 6" />
      </svg>
    </a>
  );
}
