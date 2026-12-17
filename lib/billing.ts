import type Stripe from 'stripe';
import {
  getStripe,
  isOneShot,
  priceIdForPlan,
  couponIdForCommitment,
  couponIdForRemiseSoiree,
  automaticTaxEnabled,
  prestaCommPriceId,
  prestaCommProductId,
  commCentsAfterDiscount,
  formatCentsExclTax,
  monthlyCentsAfterDiscount,
  PLANS,
  COMMITMENTS,
  PRESTA_COMM,
  TRIAL_DAYS,
  DEFAULT_COMMITMENT,
  type PlanKey,
  type CommitmentMonths,
} from '@/lib/stripe';

export interface VenueBillingRow {
  id: string;
  name: string;
  contact_email: string | null;
  contact_name: string | null;
  stripe_customer_id: string | null;
  /** Soirée offerte déjà honorée : le lieu a déjà essayé Lucky gratuitement. */
  soiree_paid_at?: string | null;
  /** Presta communication retenue : facturée en ligne unique sur la 1re facture. */
  presta_comm?: boolean | null;
  /** Remise consentie sur la presta, en pourcentage. */
  presta_comm_remise_pct?: number | null;
}

/**
 * Crée une session Checkout d'abonnement pour un établissement donné.
 *
 * Deux choses comptent ici :
 *  - le lieu est rattaché à la session (client_reference_id + metadata), donc
 *    le webhook sait sans ambiguïté qui vient de payer. Aucun rapprochement
 *    manuel entre un paiement et un établissement.
 *  - le client Stripe est réutilisé s'il existe déjà, pour qu'un lieu n'ait pas
 *    deux fiches client après un lien renvoyé.
 */
/**
 * Le coupon Stripe d'une remise de soirée, créé au premier usage.
 *
 * Les remises d'engagement ont leurs coupons posés une fois pour toutes par le
 * script d'installation. Pour les soirées, la remise se décide en rendez-vous :
 * demander à quelqu'un d'aller d'abord créer un coupon dans Stripe, c'est
 * garantir qu'un jour le lien partira au prix fort. On le crée donc ici s'il
 * manque, et on le réutilise ensuite.
 */
async function couponSoiree(stripe: Stripe, pct: number): Promise<string | null> {
  const id = couponIdForRemiseSoiree(pct);
  if (!id) return null;

  try {
    await stripe.coupons.retrieve(id);
    return id;
  } catch {
    // Absent : on le crée. Une course entre deux envois simultanés ferait
    // échouer la création — on retente alors la lecture.
  }

  try {
    await stripe.coupons.create({
      id,
      percent_off: pct,
      duration: 'once',
      name: `Soirée Lucky — remise ${pct} %`,
    });
    return id;
  } catch (err) {
    try {
      await stripe.coupons.retrieve(id);
      return id;
    } catch {
      console.error('billing : coupon de remise soirée indisponible —', err);
      return null;
    }
  }
}

export async function createVenueCheckoutSession(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  service: any,
  venue: VenueBillingRow,
  plan: PlanKey,
  commitmentMonths: CommitmentMonths = DEFAULT_COMMITMENT,
  /** Remise consentie sur une soirée, en pourcentage. Ignorée hors soirée. */
  remiseSoireePct: number = 0
): Promise<{ url?: string; error?: string }> {
  const stripe = getStripe();
  if (!stripe) return { error: 'STRIPE_SECRET_KEY absente — facturation non configurée.' };

  const priceId = priceIdForPlan(plan);
  if (!priceId) {
    return { error: `Price Stripe manquant pour le plan ${plan} (voir scripts/stripe-setup.mjs).` };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  if (!siteUrl) return { error: 'NEXT_PUBLIC_SITE_URL absente.' };

  let customerId = venue.stripe_customer_id;

  // Un identifiant client peut être périmé : créé en mode test alors que la
  // clé est passée en production, ou supprimé à la main dans Stripe. Dans ce
  // cas Stripe répond « No such customer » et tout s'arrête. On vérifie donc
  // qu'il existe encore, et on le remplace sinon plutôt que d'échouer.
  if (customerId) {
    try {
      const existant = await stripe.customers.retrieve(customerId);
      if ((existant as Stripe.DeletedCustomer).deleted) customerId = null;
    } catch {
      customerId = null;
    }
    if (!customerId) {
      console.warn(`billing : client Stripe introuvable pour ${venue.name}, un nouveau sera créé.`);
    }
  }

  if (!customerId) {
    if (!venue.contact_email) {
      return { error: 'Cet établissement n’a pas d’email de contact — renseignez-le avant d’envoyer le lien.' };
    }
    const customer = await stripe.customers.create({
      email: venue.contact_email,
      name: venue.name,
      metadata: { venue_id: venue.id },
    });
    customerId = customer.id;
    const { error: erreurClient } = await service
      .from('venues')
      .update({ stripe_customer_id: customerId })
      .eq('id', venue.id);
    if (erreurClient) {
      // Sans cet enregistrement, chaque envoi recréerait un client : autant le
      // dire tout de suite plutôt que de laisser des doublons s'accumuler.
      return { error: `Client Stripe créé mais non enregistré : ${erreurClient.message}` };
    }
  }

  // Une soirée se paie une fois : pas d'abonnement, pas d'essai de 30 jours
  // (il n'y aurait rien à essayer), pas de remise d'engagement. On demande
  // quand même la facture, parce que le lieu la réclamera.
  const soiree = isOneShot(plan);

  const params: Stripe.Checkout.SessionCreateParams = {
    mode: soiree ? 'payment' : 'subscription',
    customer: customerId,
    client_reference_id: venue.id,
    locale: 'fr',
    line_items: [{ price: priceId, quantity: 1 }],
    // La carte est enregistrée à la signature ; le premier prélèvement a lieu
    // à la fin de l'essai.
    metadata: { venue_id: venue.id, plan, commitment_months: String(commitmentMonths) },
    billing_address_collection: 'required',
    // B2B : on collecte le numéro de TVA intracommunautaire pour les factures.
    tax_id_collection: { enabled: true },
    // Surtout pas /dashboard : le lieu qui vient de payer n'a pas de session
    // ouverte et tomberait sur un écran de connexion juste après avoir payé.
    success_url: `${siteUrl}/abonnement?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/abonnement?annule=1`,
  };

  // La presta communication s'ajoute en ligne unique au meme paiement : un
  // seul lien, un seul geste, une seule facture. Deux liens separes, c'est
  // deux mails et deux occasions d'en oublier un.
  //
  // Elle n'existe qu'avec un abonnement — un lieu qui n'a pas encore Lucky
  // n'a rien a faire communiquer — et un prix manquant ne doit pas vendre la
  // presta en silence : on refuse plutot que d'encaisser l'abonnement seul en
  // laissant croire que la presta est payee.
  const prestaComm = !soiree && Boolean(venue.presta_comm);
  const remiseComm = prestaComm
    ? Math.max(0, Math.min(50, Number(venue.presta_comm_remise_pct ?? 0) || 0))
    : 0;

  if (prestaComm) {
    if (remiseComm > 0) {
      // Remise : une ligne construite a la volee, dont la description porte le
      // calcul en toutes lettres. Le lieu voit le prix plein, la remise et le
      // net sur la page de paiement — sinon il lit 416,50 EUR sans savoir d'ou
      // ca sort, et c'est la premiere question qu'il pose.
      //
      // Pas de coupon : en mode abonnement un coupon s'applique a toute la
      // session, donc il raboterait aussi la mensualite.
      const net = commCentsAfterDiscount(remiseComm);
      params.line_items = [
        ...(params.line_items ?? []),
        {
          quantity: 1,
          price_data: {
            currency: 'eur',
            unit_amount: net,
            tax_behavior: 'exclusive',
            product_data: {
              name: PRESTA_COMM.label,
              description:
                `${formatCentsExclTax(PRESTA_COMM.centsExclTax)} HT − remise commerciale de ` +
                `${remiseComm} % = ${formatCentsExclTax(net)} HT · payé une seule fois`,
            },
          },
        },
      ];
    } else {
      const prixComm = prestaCommPriceId();
      if (!prixComm) {
        return {
          error: `Price Stripe manquant pour la presta communication (${PRESTA_COMM.priceIdEnv}) — voir scripts/stripe-setup.mjs.`,
        };
      }
      params.line_items = [...(params.line_items ?? []), { price: prixComm, quantity: 1 }];
    }
  }

  if (soiree) {
    params.invoice_creation = { enabled: true };
    params.payment_intent_data = {
      metadata: { venue_id: venue.id, plan },
    };
  } else {
    // La carte est enregistrée à la signature ; le premier prélèvement a lieu
    // à la fin de l'essai.
    params.payment_method_collection = 'always';

    // Un lieu qui a deja eu sa soiree offerte a deja essaye Lucky gratuitement :
    // il paie des la signature. Cette regle doit rester identique a celle de
    // `preparerContrat`, sinon le contrat annonce une date de prelevement que
    // Stripe ne respecte pas, et le lieu le decouvre sur sa facture.
    const essai = venue.soiree_paid_at ? 0 : TRIAL_DAYS;

    params.subscription_data = {
      ...(essai > 0 ? { trial_period_days: essai } : {}),
      metadata: {
        venue_id: venue.id,
        plan,
        commitment_months: String(commitmentMonths),
        presta_comm: prestaComm ? 'oui' : 'non',
        presta_comm_remise_pct: String(remiseComm),
      },
    };
  }

  // La remise est portée par un coupon. Sans lui, le lieu signe un contrat à
  // 134,10 € et se fait prelever 149 € : l'ecart ne se voit qu'a la premiere
  // facture, c'est-a-dire trente jours trop tard. Même principe pour une
  // soirée négociée.
  //
  // Deux facons de porter la remise d'engagement, et le choix depend de la
  // presence de la presta.
  //
  // Sans presta : un coupon de session. C'est le plus lisible sur la facture,
  // ou la remise apparait en ligne distincte.
  //
  // Avec presta : surtout pas. Un coupon de session s'applique a toute la
  // premiere facture, donc il rabotait aussi le pack communication — un lieu
  // engage 6 mois voyait son pack a 441 EUR sans l'avoir negocie, alors que le
  // contrat disait 490 ou son prix remise a lui. On construit alors la ligne
  // d'abonnement au montant deja remise, avec le calcul ecrit dans sa
  // description : chaque ligne porte sa propre remise, et le total est juste.
  //
  // (`subscription_data.discounts`, qui aurait tout resolu, est refuse par la
  // version d'API de ce compte : « Received unknown parameter ».)
  const couponId = soiree
    ? await couponSoiree(stripe, remiseSoireePct)
    : couponIdForCommitment(commitmentMonths);

  if (soiree) {
    if (couponId) params.discounts = [{ coupon: couponId }];
  } else if (!prestaComm) {
    if (couponId) params.discounts = [{ coupon: couponId }];
  } else {
    const pctEngagement = COMMITMENTS[commitmentMonths].discountPercent;
    const mensuelNet = monthlyCentsAfterDiscount(plan, commitmentMonths);
    const plein = PLANS[plan].monthlyCentsExclTax;
    params.line_items = [
      {
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: mensuelNet,
          recurring: { interval: 'month' },
          tax_behavior: 'exclusive',
          product_data: {
            name: `Lucky — ${PLANS[plan].label}`,
            description: pctEngagement
              ? `${formatCentsExclTax(plein)} HT − remise d'engagement ${COMMITMENTS[commitmentMonths].label} de ` +
                `${pctEngagement} % = ${formatCentsExclTax(mensuelNet)} HT par mois`
              : `${formatCentsExclTax(mensuelNet)} HT par mois · engagement ${COMMITMENTS[commitmentMonths].label}`,
          },
        },
      },
      ...(params.line_items ?? []).slice(1),
    ];
  }

  // tax_id_collection exige que Stripe puisse completer le client existant, et
  // il lui faut les deux champs : le nom (raison sociale portee sur la facture)
  // et l'adresse (le numero de TVA se verifie contre un pays). Sans eux la
  // session est refusee, d'abord sur le nom puis sur l'adresse.
  //
  // Ce reglage ne depend pas de Stripe Tax : il est requis des qu'on collecte
  // un numero de TVA, ce qu'on fait sur chaque session.
  params.customer_update = { address: 'auto', name: 'auto' };

  if (automaticTaxEnabled()) {
    params.automatic_tax = { enabled: true };
  }

  try {
    const session = await stripe.checkout.sessions.create(params);
    if (!session.url) return { error: 'Stripe n’a pas renvoyé d’URL de paiement.' };
    await service.from('venues').update({ checkout_sent_at: new Date().toISOString() }).eq('id', venue.id);
    return { url: session.url };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Échec de la création de la session Stripe.' };
  }
}

const STATUS_LABELS: Record<string, string> = {
  none: 'Aucun abonnement',
  trialing: 'Essai en cours',
  active: 'Actif',
  past_due: 'Impayé',
  unpaid: 'Impayé',
  canceled: 'Résilié',
  incomplete: 'Paiement incomplet',
  incomplete_expired: 'Paiement abandonné',
  paused: 'En pause',
};

export function subscriptionStatusLabel(status: string | null | undefined): string {
  return STATUS_LABELS[status ?? 'none'] ?? (status ?? 'Inconnu');
}
