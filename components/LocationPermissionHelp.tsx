'use client';

import { useLanguage } from '@/components/LanguageProvider';

/**
 * Le seul écran entre « Voir qui est là » et le moment où le navigateur
 * demande la position.
 *
 * La version précédente devinait le téléphone et le navigateur, et donnait à
 * chacun un chemin différent : le bouton ⋯ de la barre d'adresse sur iPhone,
 * les réglages du site sur Android, un détour par Safari pour ceux arrivés
 * depuis Instagram. Première soirée au Cherine : ce bouton ⋯ n'existait pas
 * chez tout le monde, personne n'arrivait par Instagram puisque le QR est sur
 * la table et s'ouvre avec l'appareil photo, et les gens abandonnaient.
 *
 * Il n'y a donc plus qu'une marche à suivre, celle qui est vraie sur tous les
 * téléphones : les réglages de l'appareil, le navigateur, la position. Puis un
 * bouton qui recharge — sans rechargement, le navigateur ne voit pas la
 * nouvelle autorisation et ne redemande rien.
 */
export function LocationPermissionHelp({ onDismiss }: { onDismiss?: () => void }) {
  const { t } = useLanguage();
  const etapes: string[] = t.join.locationSteps;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/80 p-0 sm:items-center sm:p-6">
      <div className="max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-t-3xl border hairline bg-ink-900 p-7 sm:rounded-3xl">
        <p className="font-display text-2xl italic leading-tight text-bone">{t.join.locationHelpTitle}</p>
        <p className="mt-3 text-sm leading-relaxed text-bone-dim">{t.join.locationHelpBody}</p>

        <ol className="mt-6 space-y-4">
          {etapes.map((etape, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brass/50 font-mono text-sm text-brass">
                {i + 1}
              </span>
              <span className="pt-1 text-base leading-snug text-bone">{etape}</span>
            </li>
          ))}
        </ol>

        <button
          onClick={() => window.location.reload()}
          className="mt-7 w-full rounded-full bg-bone py-4 text-base font-medium text-ink"
        >
          {t.join.locationHelpRetry}
        </button>

        {onDismiss && (
          <button onClick={onDismiss} className="mt-3 w-full text-center text-xs text-bone-faint underline">
            {t.chat.dismiss}
          </button>
        )}
      </div>
    </div>
  );
}
