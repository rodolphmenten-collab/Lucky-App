import Link from 'next/link';
import { PRESTA_COMM, formatCentsExclTax, TAUX_TVA, centsTva } from '@/lib/stripe';

export const metadata = {
  title: 'Pack soirée communication | Lucky',
  description:
    'Lucky s’occupe de la communication autour de votre soirée : teasing, couverture du soir, reel de récap et post feed, publiés sur vos comptes.',
};

/**
 * L'offre de prestation communication, en public.
 *
 * Page autonome plutôt qu'un paragraphe perdu dans la grille tarifaire : elle
 * s'envoie en lien à un patron en rendez-vous, et c'est son seul vrai usage.
 * Les livrables et le prix viennent de PRESTA_COMM, comme le contrat : ce qui
 * est promis ici est exactement ce qui est signé.
 */
export default function Communication() {
  const ht = PRESTA_COMM.centsExclTax;
  const ttc = ht + centsTva(ht);

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Link href="/" className="text-xs text-bone-faint hover:text-bone-dim">
        &larr; Retour à l&rsquo;accueil
      </Link>

      <p className="mt-6 font-mono text-xs uppercase tracking-[0.3em] text-brass">Prestation</p>
      <h1 className="mt-2 font-display text-3xl italic text-bone">
        On s&rsquo;occupe de la communication de votre soirée
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-bone-dim">
        Une soirée Lucky remplit la salle, mais elle ne se raconte pas toute seule. Les photos
        restent sur le téléphone du patron, le reel ne se monte jamais, et la plus belle soirée de
        l&rsquo;année ne laisse aucune trace en ligne. Cette prestation existe pour ça.
      </p>

      {/* Le visuel : une story, un reel, un post. Dessiné plutot qu'illustre
          par une photo — nous n'avons pas encore de soiree a montrer, et une
          image d'agence vaudrait moins qu'un schema honnete. */}
      <div className="mt-10 grid grid-cols-3 gap-4">
        {[
          {
            titre: 'Stories',
            detail: 'avant',
            // Un cercle de story en cours de lecture.
            glyphe: (
              <>
                <circle cx="12" cy="12" r="8" strokeDasharray="3 2.5" />
                <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none" />
              </>
            ),
          },
          {
            titre: 'Le soir',
            detail: 'en direct',
            // Un appareil photo : la couverture se fait sur place.
            glyphe: (
              <>
                <path d="M4 8.5h3l1.4-2h7.2L17 8.5h3v9H4z" />
                <circle cx="12" cy="13" r="3.2" />
              </>
            ),
          },
          {
            titre: 'Reel + post',
            detail: 'après',
            // Un triangle de lecture : le montage livré après la soirée.
            glyphe: (
              <>
                <rect x="4" y="5" width="16" height="14" rx="3" />
                <path d="M10.5 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none" />
              </>
            ),
          },
        ].map((bloc) => (
          <div
            key={bloc.titre}
            className="rounded-2xl border border-brass/30 bg-brass/[0.04] p-4 text-center"
          >
            <div className="mx-auto flex aspect-[9/16] w-full max-w-[110px] items-center justify-center rounded-xl border border-brass/40 bg-ink-800">
              <svg
                viewBox="0 0 24 24"
                aria-hidden
                className="h-9 w-9 text-brass"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              >
                {bloc.glyphe}
              </svg>
            </div>
            <p className="mt-3 text-xs text-bone">{bloc.titre}</p>
            <p className="text-[11px] text-bone-faint">{bloc.detail}</p>
          </div>
        ))}
      </div>

      <section className="mt-10 rounded-2xl border border-brass/40 bg-brass/5 p-6">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass">
          {PRESTA_COMM.label}
        </p>
        <p className="mt-3 font-display text-4xl italic text-bone">
          {formatCentsExclTax(ht)} <span className="text-base not-italic text-bone-dim">HT</span>
        </p>
        <p className="mt-1 text-xs text-bone-faint">
          {formatCentsExclTax(ttc)} TTC · TVA {TAUX_TVA} % · une seule fois, pour une soirée
        </p>

        <ul className="mt-6 space-y-3 text-sm leading-relaxed text-bone-dim">
          {PRESTA_COMM.livrables.map((l) => (
            <li key={l} className="flex gap-3">
              <span className="mt-[2px] text-brass">—</span>
              <span>{l}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="prose-legal mt-10 space-y-8 text-sm leading-relaxed text-bone-dim">
        <section>
          <h2 className="text-base font-semibold text-bone">Comment ça se passe</h2>
          <p className="mt-2">
            Vous choisissez la date de la soirée. Nous préparons les trois stories de teasing et vous
            les envoyons avant publication. Le soir même, nous couvrons la soirée : photos et stories
            en direct, au rythme de la salle. Les jours qui suivent, vous recevez le reel de récap et
            le post feed.
          </p>
          <p className="mt-2">
            Tout est publié sur vos comptes, à votre nom. Vous pouvez nous donner les accès ou publier
            vous-même ce que nous livrons — les deux conviennent.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">Ce que vous gardez</h2>
          <p className="mt-2">
            Tout le contenu produit vous appartient : photos, vidéos, montages. Vous le réutilisez
            comme vous voulez, sans nous demander, et sans limite de durée.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">Pour qui</h2>
          <p className="mt-2">
            La prestation accompagne un abonnement Lucky. Elle se décide au moment du contrat :
            elle y figure en ligne distincte et se règle une seule fois, avec la première mensualité —
            un seul lien de paiement, une seule facture. Elle ne se renouvelle pas.
          </p>
          <p className="mt-2">
            Les tarifs d&rsquo;abonnement sont sur la{' '}
            <Link href="/tarifs" className="text-brass underline">
              page tarifs
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">En parler</h2>
          <p className="mt-2">
            Écrivez-nous à{' '}
            <a href="mailto:contact@lucky-app.io" className="text-brass underline">
              contact@lucky-app.io
            </a>{' '}
            en indiquant votre établissement et la date envisagée.
          </p>
        </section>
      </div>
    </main>
  );
}
