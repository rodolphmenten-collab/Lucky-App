'use client';

import { useEffect } from 'react';

/**
 * Filet de sécurité d'une route. Sans lui, la moindre exception côté client
 * remplace la page par un écran noir portant « Erreur d'application » — ce que
 * la personne a sous les yeux est alors un message destiné à un développeur,
 * et elle n'a aucun moyen de s'en sortir.
 *
 * La cause la plus fréquente ici n'est pas notre code : quand le navigateur
 * traduit automatiquement la page, il remplace les nœuds de texte sous les
 * pieds de React, qui ne retrouve plus ceux qu'il doit mettre à jour. D'où le
 * conseil affiché plus bas.
 */
const TEXTES: Record<string, { titre: string; corps: string; traduction: string; bouton: string }> = {
  fr: {
    titre: 'Quelque chose a lâché',
    corps: 'La page n’a pas pu s’afficher correctement. Rien n’est perdu : réessayez.',
    traduction:
      'Si votre navigateur traduit cette page automatiquement, désactivez la traduction : elle empêche la page de fonctionner.',
    bouton: 'Réessayer',
  },
  en: {
    titre: 'Something gave way',
    corps: 'This page could not be displayed. Nothing is lost — try again.',
    traduction:
      'If your browser is translating this page automatically, turn the translation off: it stops the page from working.',
    bouton: 'Try again',
  },
  es: {
    titre: 'Algo ha fallado',
    corps: 'La página no ha podido mostrarse. No se ha perdido nada: inténtelo de nuevo.',
    traduction:
      'Si su navegador traduce esta página automáticamente, desactive la traducción: impide que la página funcione.',
    bouton: 'Reintentar',
  },
};

function langue(): 'fr' | 'en' | 'es' {
  if (typeof navigator === 'undefined') return 'fr';
  const brut = (navigator.language || 'fr').toLowerCase();
  if (brut.startsWith('es')) return 'es';
  if (brut.startsWith('en')) return 'en';
  return 'fr';
}

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Erreur de rendu :', error);
  }, [error]);

  const t = TEXTES[langue()];

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 text-center" translate="no">
      <p className="font-display text-2xl italic text-bone">{t.titre}</p>
      <p className="mt-4 text-sm leading-relaxed text-bone-dim">{t.corps}</p>
      <p className="mt-3 text-xs leading-relaxed text-bone-faint">{t.traduction}</p>
      <button
        onClick={reset}
        className="mt-8 self-center rounded-full bg-bone px-6 py-3 text-sm font-medium text-ink"
      >
        {t.bouton}
      </button>
      {error.digest && <p className="mt-6 font-mono text-[10px] text-bone-faint">{error.digest}</p>}
    </main>
  );
}
