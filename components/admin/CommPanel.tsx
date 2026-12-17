import {
  PRESTA_COMM,
  REMISES_COMM,
  commCentsAfterDiscount,
  formatCentsExclTax,
  TAUX_TVA,
  centsTva,
} from '@/lib/stripe';
import { basculerPrestaComm } from '@/app/admin/actions';

/**
 * Presta communication, dans son propre onglet.
 *
 * Tout tient à une case. La cocher ajoute la prestation au contrat, ajoute
 * 490 € au lien de paiement et inscrit la décision au journal : il n'y a rien
 * d'autre à faire ailleurs, et c'était la condition pour que l'offre se vende
 * vraiment en rendez-vous.
 *
 * Réservée aux lieux abonnés : un lieu qui n'a pas encore Lucky n'a rien à
 * faire communiquer. Le bouton reste donc fermé tant que la fiche vise une
 * soirée ou n'a pas de formule.
 */
export function CommPanel({
  crmId,
  actif,
  remise,
  eligible,
  raisonInéligible,
}: {
  crmId: string;
  actif: boolean;
  remise: number;
  eligible: boolean;
  raisonInéligible: string | null;
}) {
  const plein = PRESTA_COMM.centsExclTax;
  const ht = commCentsAfterDiscount(actif ? remise : 0);
  const ttc = ht + centsTva(ht);

  return (
    <div className="mt-6 space-y-5">
      <section
        className={`rounded-2xl border p-6 ${
          actif ? 'border-brass/50 bg-brass/[0.06]' : 'border-white/10 bg-ink-800/40'
        }`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm text-bone">{PRESTA_COMM.label}</p>
          <p
            className={`font-mono text-[11px] uppercase tracking-[0.2em] ${
              actif ? 'text-brass' : 'text-bone-faint'
            }`}
          >
            {actif ? 'Retenue' : 'Non retenue'}
          </p>
        </div>

        <p className="mt-3 text-2xl text-bone">
          {formatCentsExclTax(ht)} <span className="text-sm text-bone-faint">HT, une seule fois</span>
        </p>
        {actif && remise > 0 && (
          <p className="mt-1 text-xs text-bone-dim">
            au lieu de <span className="line-through">{formatCentsExclTax(plein)}</span> ·{' '}
            <span className="text-brass">−{remise} %</span>
          </p>
        )}
        <p className="mt-1 text-xs text-bone-faint">
          {formatCentsExclTax(ttc)} TTC · TVA {TAUX_TVA} % · facturée avec la première mensualité
        </p>

        <ul className="mt-4 space-y-1.5 text-sm text-bone-dim">
          {PRESTA_COMM.livrables.map((l) => (
            <li key={l} className="flex gap-2">
              <span className="text-brass">—</span>
              <span>{l}</span>
            </li>
          ))}
        </ul>

        {eligible ? (
          <div className="mt-6 space-y-3">
            {/* La remise se choisit dans une liste fermée : chaque valeur part
                telle quelle au contrat et à la ligne de facture, donc les deux
                ne peuvent pas diverger. */}
            <form action={basculerPrestaComm} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="crmId" value={crmId} />
              <input type="hidden" name="active" value="1" />
              <label className="block">
                <span className="text-xs text-bone-faint">Remise commerciale</span>
                <select
                  name="remise"
                  defaultValue={String(actif ? remise : 0)}
                  className="mt-1 min-h-[48px] rounded-full border hairline bg-ink-900 px-5 text-sm text-bone"
                >
                  {REMISES_COMM.map((pct) => (
                    <option key={pct} value={pct}>
                      {pct
                        ? `−${pct} % — ${formatCentsExclTax(commCentsAfterDiscount(pct))} HT`
                        : `Plein tarif — ${formatCentsExclTax(PRESTA_COMM.centsExclTax)} HT`}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="min-h-[48px] rounded-full bg-brass px-6 text-sm font-medium text-ink hover:bg-brass-bright"
              >
                {actif ? 'Enregistrer' : 'Ajouter la presta au contrat'}
              </button>
            </form>

            {actif && (
              <form action={basculerPrestaComm}>
                <input type="hidden" name="crmId" value={crmId} />
                <input type="hidden" name="active" value="0" />
                <button
                  type="submit"
                  className="min-h-[44px] rounded-full border hairline px-5 text-xs text-bone-dim hover:border-brass hover:text-brass"
                >
                  Retirer la presta
                </button>
              </form>
            )}
          </div>
        ) : (
          <p className="mt-6 rounded-xl border border-brass/30 bg-brass/5 p-4 text-sm leading-relaxed text-bone-dim">
            {raisonInéligible}
          </p>
        )}
      </section>

      <section className="rounded-2xl border hairline p-5 text-sm leading-relaxed text-bone-dim">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass">Ce que fait la case</p>
        <ul className="mt-3 space-y-2">
          <li>
            Le contrat gagne une ligne «&nbsp;Prestation complémentaire&nbsp;» et un paragraphe qui
            détaille les livrables. Si le contrat est déjà parti, il faut le renvoyer.
          </li>
          <li>
            Le lien de paiement passe les {formatCentsExclTax(ht)} HT en ligne unique sur la première
            facture : le lieu ne reçoit qu&rsquo;un seul lien et ne paie qu&rsquo;une fois. La remise
            est portée par la ligne elle-même, jamais par un coupon — sinon elle raboterait aussi la
            mensualité.
          </li>
          <li>La décision est inscrite au journal du suivi commercial, avec sa date.</li>
        </ul>
        <p className="mt-4 text-xs text-bone-faint">
          L&rsquo;offre publique est sur{' '}
          <a href="/communication" target="_blank" rel="noopener" className="text-brass underline">
            lucky-app.io/communication
          </a>{' '}
          — c&rsquo;est la page à envoyer en rendez-vous.
        </p>
      </section>
    </div>
  );
}
