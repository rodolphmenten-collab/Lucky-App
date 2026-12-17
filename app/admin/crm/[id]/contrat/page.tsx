import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { isPlatformAdminEmail } from '@/lib/admin';
import {
  preparerContrat,
  manquantsLucky,
  LUCKY,
  LUCKY_SIGNATAIRES,
  representantsLucky,
} from '@/lib/contrat';
import { BarreContrat } from './BarreContrat';

export const dynamic = 'force-dynamic';

/**
 * Les conditions particulières, remplies avec les données du lieu.
 *
 * Mise en page pour l'impression : c'est le navigateur qui produit le PDF,
 * via « Enregistrer au format PDF ». Pas de rendu PDF côté serveur, qui
 * imposerait un navigateur sans écran dans la fonction et de la pagination à
 * la main pour un gain nul — ici la page tient sur une feuille, et on voit
 * exactement ce qu'on envoie avant de l'envoyer.
 */
export default async function ContratPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/admin/crm/${params.id}/contrat`);
  if (!(await isPlatformAdminEmail(user.email))) redirect('/admin');

  const service = createServiceClient();
  const { data: c } = await service.from('crm_venues').select('*').eq('id', params.id).maybeSingle();
  if (!c) notFound();

  const k = preparerContrat(c);
  const trousLucky = manquantsLucky();

  return (
    <main className="contrat-page min-h-screen bg-ink px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-[800px]">
        <BarreContrat
          crmId={c.id}
          nomLieu={c.name}
          emailContact={c.contact_email ?? null}
          manquants={k.manquants}
          manquantsLucky={trousLucky}
          envoyeLe={c.contract_sent_at ?? null}
          signeLe={c.contract_signed_at ?? null}
        />

        {/* La feuille. Fond blanc et texte noir : un contrat se lit et s'imprime. */}
        <article className="rounded-lg bg-white px-12 py-14 text-[13px] leading-relaxed text-neutral-900 shadow-2xl print:rounded-none print:px-0 print:py-0 print:shadow-none">
          <p className="text-center text-[10px] uppercase tracking-[0.3em] text-neutral-500">
            {k.estSoiree ? 'Contrat de prestation — soirée' : 'Contrat d’abonnement — lieux partenaires'}
          </p>
          <h1 className="mt-4 text-center text-2xl font-semibold">Conditions particulières</h1>

          <p className="mt-10 font-medium">Entre les soussignés :</p>

          <p className="mt-3">
            <span className="font-medium">{LUCKY.raisonSociale}</span>, {LUCKY.formeSociale}, au capital de{' '}
            {LUCKY.capital} euros, immatriculée au RCS de {LUCKY.rcsVille} sous le numéro {LUCKY.siren},
            dont le siège social est {LUCKY.siege}, représentée par {representantsLucky()}, ci-après
            «&nbsp;Lucky&nbsp;».
          </p>

          <p className="mt-4">
            <span className="font-medium">{k.lieu.raisonSociale}</span>, {k.lieu.formeSociale}, immatriculée au
            RCS de {k.lieu.rcsVille} sous le numéro {k.lieu.siren}, dont le siège social est {k.lieu.siege},
            exploitant l&rsquo;établissement <span className="font-medium">{k.lieu.enseigne}</span> situé{' '}
            {k.lieu.adresseEtablissement}, représentée par {k.lieu.signataire} en qualité de {k.lieu.qualite},
            ci-après «&nbsp;le Lieu&nbsp;».
          </p>

          <table className="mt-10 w-full border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b-2 border-neutral-800">
                <th className="py-2 text-left font-medium">Élément</th>
                <th className="py-2 text-left font-medium">Valeur retenue</th>
              </tr>
            </thead>
            <tbody>
              {k.estSoiree ? (
                <>
                  <Ligne
                    libelle="Prestation"
                    valeur={`${k.formule.label} — Lucky actif pour une soirée${k.soiree.offerte ? ' (offerte)' : ''}`}
                  />
                  <Ligne libelle="Date de la soirée" valeur={k.soiree.date} />
                  <Ligne
                    libelle="Nombre de supports installés"
                    valeur={
                      k.supports.installes != null
                        ? `${k.supports.installes} (dont ${Math.min(k.supports.installes, k.supports.inclus)} inclus)`
                        : '____'
                    }
                  />
                  <Ligne libelle="Supports personnalisés" valeur={k.supports.personnalises ? 'Oui' : 'Non'} />
                  {k.soiree.remise > 0 && (
                    <>
                      <Ligne libelle="Tarif public HT" valeur={k.soiree.plein} />
                      <Ligne libelle="Remise consentie" valeur={`${k.soiree.remise} %`} />
                    </>
                  )}
                  <Ligne
                    libelle={k.soiree.remise > 0 ? 'Montant HT après remise' : 'Montant HT'}
                    valeur={k.soiree.montantHT}
                  />
                  <Ligne libelle={`TVA (${k.engagement.tauxTva} %)`} valeur={k.soiree.tva} />
                  <Ligne libelle="Montant TTC à régler" valeur={k.soiree.ttc} />
                  <Ligne
                    libelle="Modalité de paiement"
                    valeur={k.soiree.offerte ? 'Sans contrepartie financière' : 'À la signature, en une fois'}
                  />
                  <Ligne libelle="Contact opérationnel du Lieu" valeur={k.lieu.contactOperationnel} />
                </>
              ) : (
                <>
                  <Ligne libelle="Formule souscrite" valeur={`${k.formule.label} — ${k.formule.mensuelHT} / mois HT`} />
                  <Ligne
                    libelle="Nombre de supports installés"
                    valeur={
                      k.supports.installes != null
                        ? `${k.supports.installes} (dont ${Math.min(k.supports.installes, k.supports.inclus)} inclus dans la formule)`
                        : '____'
                    }
                  />
                  <Ligne libelle="Supports personnalisés" valeur={k.supports.personnalises ? 'Oui' : 'Non'} />
                  <Ligne libelle="Durée d’engagement" valeur={k.engagement.label} />
                  <Ligne libelle="Remise applicable" valeur={`${k.engagement.remise} %`} />
                  <Ligne
                    libelle="Montant mensuel HT après remise"
                    valeur={`${k.engagement.mensuelApresRemise} / mois`}
                  />
                  {k.prestaComm && (
                    <>
                      <Ligne
                        libelle="Prestation complémentaire"
                        valeur={
                          k.prestaComm.remise > 0
                            ? `${k.prestaComm.label} — ${k.prestaComm.montantHT} HT (remise de ${k.prestaComm.remise} % sur ${k.prestaComm.plein}), facturée une fois`
                            : `${k.prestaComm.label} — ${k.prestaComm.montantHT} HT, facturée une fois`
                        }
                      />
                    </>
                  )}
                  {!k.sansEssai && (
                    <Ligne libelle="Début de la période d’essai" valeur={k.dates.debutEssai} />
                  )}
                  <Ligne
                    libelle="Premier prélèvement"
                    valeur={
                      k.sansEssai
                        ? `${k.dates.premierPrelevement} (à la signature)`
                        : `${k.dates.premierPrelevement} (30 jours après le début de l’essai)`
                    }
                  />
                  <Ligne libelle="Contact opérationnel du Lieu" valeur={k.lieu.contactOperationnel} />
                </>
              )}
            </tbody>
          </table>

          {k.estSoiree ? (
            <>
              <p className="mt-10">
                Le présent contrat a pour objet une prestation ponctuelle : Lucky est actif dans
                l&rsquo;établissement pour la seule soirée indiquée ci-dessus. Il ne vaut ni abonnement ni
                engagement de durée, ne se renouvelle pas par tacite reconduction, et prend fin de plein
                droit à l&rsquo;issue de la soirée, sans formalité ni préavis de part ni d&rsquo;autre.
              </p>
              <p className="mt-4">
                {k.soiree.offerte
                  ? 'Cette soirée est offerte par Lucky : aucune somme n’est due par le Lieu. Les supports installés restent acquis au Lieu.'
                  : 'Le montant est dû en une seule fois à la signature. Les supports installés restent acquis au Lieu.'}{' '} Le Lieu reconnaît avoir pris connaissance des conditions générales consultables à
                l&rsquo;adresse <span className="font-medium">lucky-app.io/legal/etablissements</span> et
                les accepter sans réserve ; en cas de divergence, les présentes conditions particulières
                prévalent.
              </p>
            </>
          ) : (
            <>
              <p className="mt-10">
                Le Lieu reconnaît avoir pris connaissance des conditions générales d&rsquo;abonnement,
                annexées au présent contrat et consultables à l&rsquo;adresse{' '}
                <span className="font-medium">lucky-app.io/legal/etablissements</span>, et les accepter
                sans réserve.
              </p>
              {k.sansEssai ? (
                <p className="mt-4">
                  L&rsquo;abonnement prend effet à la signature et la première mensualité est due au
                  même moment. Le Lieu ayant déjà bénéficié d&rsquo;une soirée Lucky offerte, aucune
                  période d&rsquo;essai supplémentaire n&rsquo;est consentie.
                </p>
              ) : (
                <p className="mt-4">
                  Les trente premiers jours ne sont pas facturés. Cette gratuité est consentie en
                  contrepartie de l&rsquo;engagement de {k.engagement.label} souscrit ci-dessus : elle ne
                  constitue pas une période d&rsquo;essai libre et n&rsquo;ouvre pas de droit de
                  rétractation. Le Service est pleinement actif pendant cette période et le premier
                  prélèvement intervient à son issue.
                </p>
              )}
              {k.prestaComm && (
                <>
                  <p className="mt-4">
                    Le Lieu retient en outre la prestation «&nbsp;{k.prestaComm.label}&nbsp;», facturée{' '}
                    {k.prestaComm.montantHT} HT ({k.prestaComm.ttc} TTC)
                    {k.prestaComm.remise > 0
                      ? `, après remise commerciale de ${k.prestaComm.remise} % sur le prix de ${k.prestaComm.plein} HT,`
                      : ''}{' '}
                    en une seule fois, avec la première mensualité. Elle comprend :
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {k.prestaComm.livrables.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                  <p className="mt-2">
                    La date de la soirée couverte est convenue entre les parties. Le Lieu fournit les
                    accès à ses comptes ou publie lui-même les contenus livrés. La prestation est
                    indépendante de l&rsquo;abonnement : elle ne se renouvelle pas et sa facturation ne
                    se répète pas.
                  </p>
                </>
              )}
              <p className="mt-4">
                Le contrat ne peut être résilié avant le terme de l&rsquo;engagement. En cas de rupture
                par le Lieu avant ce terme
                {k.sansEssai ? '' : ', y compris pendant les trente premiers jours'}, les mensualités
                restant à courir deviennent exigibles, déduction faite des sommes déjà réglées. Cette
                clause ne joue pas si la rupture est imputable à Lucky, ni en cas de cessation
                d&rsquo;activité justifiée du Lieu.
              </p>
            </>
          )}

          <p className="mt-8">
            Fait à {k.lieu.ville ?? '______________________'}, le {k.dates.fait}, en deux
            exemplaires.
          </p>

          <div className="mt-12 grid grid-cols-3 gap-6">
            <div>
              <p className="text-[12px] font-medium">Pour le Lieu</p>
              <p className="mt-1 text-[11px] text-neutral-600">
                Signature précédée de la mention «&nbsp;lu et approuvé&nbsp;»
              </p>
              <div className="mt-2 h-28 border border-neutral-300" />
            </div>
            {LUCKY_SIGNATAIRES.map((s, i) => (
              <div key={s.nom}>
                <p className="text-[12px] font-medium">{i === 0 ? 'Pour Lucky' : '\u00A0'}</p>
                <p className="mt-1 text-[11px] text-neutral-600">
                  {s.nom}, {s.qualite}
                </p>
                <div className="mt-2 h-28 border border-neutral-300" />
              </div>
            ))}
          </div>

          <p className="mt-10 border-t border-neutral-200 pt-4 text-[10.5px] leading-relaxed text-neutral-500">
            Les conditions générales d&rsquo;abonnement font partie intégrante du contrat. Ce document
            n&rsquo;a pas été validé par un avocat.
          </p>
        </article>

        <div className="h-10 print:hidden" />
      </div>
    </main>
  );
}

function Ligne({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <tr className="border-b border-neutral-200">
      <td className="py-2.5 pr-6 align-top text-neutral-600">{libelle}</td>
      <td className="py-2.5 align-top font-medium">{valeur}</td>
    </tr>
  );
}
