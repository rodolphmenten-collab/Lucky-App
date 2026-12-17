import Stripe from 'stripe';

/**
 * Client Stripe côté serveur uniquement. La clé secrète n'est jamais exposée
 * au navigateur : tout passe par des routes API.
 *
 * Volontairement paresseux — l'absence de clé ne doit pas casser le build ni
 * les pages qui ne facturent rien (même logique que ANTHROPIC_API_KEY pour les
 * suggestions IA : la fonctionnalité échoue proprement, le reste tourne).
 */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key, { apiVersion: '2026-08-26.dahlia' });
}

export type PlanKey = 'basique' | 'essentiel' | 'premium' | 'soiree';

export interface PlanDefinition {
  key: PlanKey;
  label: string;
  /** Prix mensuel HT, en centimes. Affichage uniquement : le montant facturé
   *  est celui du Price Stripe, jamais celui-ci. */
  monthlyCentsExclTax: number;
  priceIdEnv: string;
  /** Vente unique plutôt qu'abonnement : une soirée, payée une fois, pour une
   *  date donnee. Le QR s'éteint ensuite à la main depuis l'admin.
   *
   *  Conséquence à ne pas perdre de vue : ce montant n'est pas du récurrent.
   *  planMonthlyCents() le ramène à zéro pour que le MRR ne gonfle pas d'un
   *  chiffre qui ne reviendra pas le mois suivant. */
  oneShot?: boolean;
  /** Nombre de supports inclus dans la formule. C'est lui qui détermine la
   *  formule : on vend une couverture de salle, pas une liste de fonctions.
   *  Le produit est identique dans les trois formules. */
  supportsIncluded: number;
}

export const PLANS: Record<PlanKey, PlanDefinition> = {
  basique: {
    key: 'basique',
    label: 'Basique',
    monthlyCentsExclTax: 9900,
    priceIdEnv: 'STRIPE_PRICE_BASIQUE',
    supportsIncluded: 10,
  },
  essentiel: {
    key: 'essentiel',
    label: 'Essentiel',
    monthlyCentsExclTax: 14900,
    priceIdEnv: 'STRIPE_PRICE_ESSENTIEL',
    supportsIncluded: 25,
  },
  premium: {
    key: 'premium',
    label: 'Premium',
    monthlyCentsExclTax: 29900,
    priceIdEnv: 'STRIPE_PRICE_PREMIUM',
    supportsIncluded: 40,
  },
  // Volontairement plus cher qu'un mois d'abonnement : la soirée n'est pas une
  // alternative moins chère, c'est un essai paye. Au-delà d'une soirée, le
  // lieu a interet a s'abonner, et c'est le but.
  soiree: {
    key: 'soiree',
    label: 'Soirée',
    monthlyCentsExclTax: 24900,
    priceIdEnv: 'STRIPE_PRICE_SOIREE',
    supportsIncluded: 10,
    oneShot: true,
  },
};

/** Vrai si la formule se paie une fois (soirée) plutôt qu'au mois. */
export function isOneShot(plan: string | null | undefined): boolean {
  return isPlanKey(plan) && Boolean(PLANS[plan as PlanKey].oneShot);
}

export const TRIAL_DAYS = 30;

// ---------------------------------------------------------------------------
// Presta communication
//
// Une prestation de service, pas une formule : elle se vend une fois, pour une
// soiree donnee, et s'ajoute a un abonnement existant. Elle n'entre donc pas
// dans PLANS, qui decrit ce qu'on vend au mois.
//
// Reservee aux lieux abonnes : c'est un accompagnement, pas un produit
// d'appel. Un lieu qui n'a pas encore Lucky n'a rien a communiquer.
// ---------------------------------------------------------------------------

export const PRESTA_COMM = {
  key: 'comm' as const,
  label: 'Pack soirée — communication',
  centsExclTax: 49000,
  priceIdEnv: 'STRIPE_PRICE_COMM',
  /** Ce que le lieu recoit. Repris tel quel au contrat et sur le site :
   *  une seule source, pour que la page publique et l'acte signe ne
   *  puissent pas diverger. */
  livrables: [
    'Trois stories de teasing publiées avant la soirée',
    'La couverture du soir même : photos et stories en direct',
    'Un reel de récap et un post feed après la soirée',
    'Publication sur les comptes du lieu',
    'Tout le contenu produit reste la propriété du lieu',
  ],
};

export function prestaCommPriceId(): string | null {
  return process.env[PRESTA_COMM.priceIdEnv] ?? null;
}

/**
 * Le produit Stripe de la presta, necessaire pour une remise.
 *
 * Une remise sur la presta ne peut pas passer par un coupon : en mode
 * abonnement, un coupon s'applique a toute la session, donc il raboterait
 * aussi la mensualite. La ligne remisee est donc un prix construit a la
 * volee sur ce produit — la facture garde le bon libelle, et l'abonnement
 * n'est pas touche.
 */
export function prestaCommProductId(): string | null {
  return process.env.STRIPE_PRODUCT_COMM ?? null;
}

/** Les remises consenties sur la presta. Liste fermee, comme pour la soiree. */
export const REMISES_COMM = [0, 10, 15, 20, 25, 30, 50] as const;
export type RemiseComm = (typeof REMISES_COMM)[number];

export function isRemiseComm(value: unknown): value is RemiseComm {
  return typeof value === 'number' && (REMISES_COMM as readonly number[]).includes(value);
}

/** Montant HT de la presta apres remise, en centimes. */
export function commCentsAfterDiscount(pct: number | null | undefined): number {
  const base = PRESTA_COMM.centsExclTax;
  if (!pct) return base;
  return Math.round((base * (100 - Math.max(0, Math.min(50, pct)))) / 100);
}

// ---------------------------------------------------------------------------
// Durées d'engagement
//
// La remise passe par un coupon Stripe appliqué au prix mensuel, pas par un
// prix dédié par durée : trois prix et deux coupons se redupliquent plus
// facilement qu'une grille de neuf prix, et la remise apparaît en clair sur
// la facture du lieu.
//
// L'engagement lui-même n'est pas tenu par Stripe mais par le contrat : Stripe
// ne sait pas refuser une résiliation anticipée. C'est l'article 10 du contrat
// qui rend les mensualités restantes exigibles.
// ---------------------------------------------------------------------------

export type CommitmentMonths = 3 | 6 | 12;

export interface CommitmentDefinition {
  months: CommitmentMonths;
  label: string;
  /** Remise en pourcentage appliquée au prix mensuel. */
  discountPercent: number;
  /** Identifiant du coupon Stripe. Surchargeable par variable d'environnement
   *  pour le jour où le compte Stripe change. */
  couponIdEnv: string | null;
  defaultCouponId: string | null;
}

export const COMMITMENTS: Record<CommitmentMonths, CommitmentDefinition> = {
  3: {
    months: 3,
    label: '3 mois',
    discountPercent: 0,
    couponIdEnv: null,
    defaultCouponId: null,
  },
  6: {
    months: 6,
    label: '6 mois',
    discountPercent: 10,
    couponIdEnv: 'STRIPE_COUPON_6M',
    defaultCouponId: 'engagement-6-mois',
  },
  12: {
    months: 12,
    label: '12 mois',
    discountPercent: 20,
    couponIdEnv: 'STRIPE_COUPON_12M',
    defaultCouponId: 'engagement-12-mois',
  },
};

export const DEFAULT_COMMITMENT: CommitmentMonths = 3;

export function isCommitmentMonths(value: unknown): value is CommitmentMonths {
  return value === 3 || value === 6 || value === 12;
}

export function couponIdForCommitment(months: CommitmentMonths): string | null {
  const c = COMMITMENTS[months];
  if (!c.couponIdEnv) return null;
  return process.env[c.couponIdEnv] ?? c.defaultCouponId;
}

/**
 * Montant mensuel HT après remise, en centimes.
 *
 * Affichage uniquement, comme `monthlyCentsExclTax` : ce qui est facturé est
 * le prix Stripe diminué du coupon. Les deux doivent concorder — s'ils
 * divergent, c'est le coupon Stripe qui fait foi, pas cette fonction.
 */
export function monthlyCentsAfterDiscount(plan: PlanKey, months: CommitmentMonths): number {
  const base = PLANS[plan].monthlyCentsExclTax;
  const pct = COMMITMENTS[months].discountPercent;
  if (!pct) return base;
  return Math.round((base * (100 - pct)) / 100);
}

/**
 * Les remises consenties sur une soirée.
 *
 * Volontairement une liste fermée et non un champ libre : une remise saisie à
 * la main finit par ne plus correspondre au coupon Stripe, et c'est le lieu
 * qui découvre l'écart sur sa facture. Chaque valeur a son coupon, créé à la
 * demande et réutilisé ensuite.
 */
export const REMISES_SOIREE = [0, 10, 15, 20, 25, 30, 50] as const;
export type RemiseSoiree = (typeof REMISES_SOIREE)[number];

export function isRemiseSoiree(value: unknown): value is RemiseSoiree {
  return typeof value === 'number' && (REMISES_SOIREE as readonly number[]).includes(value);
}

/** L'identifiant du coupon Stripe correspondant à une remise de soirée. */
export function couponIdForRemiseSoiree(pct: number): string | null {
  if (!pct) return null;
  return `soiree-remise-${pct}`;
}

/**
 * Montant HT d'une soirée après remise, en centimes.
 *
 * Affichage et contrat : ce qui est encaissé reste le prix Stripe diminué du
 * coupon. Les deux doivent concorder.
 */
export function soireeCentsAfterDiscount(pct: number | null | undefined): number {
  const base = PLANS.soiree.monthlyCentsExclTax;
  if (!pct) return base;
  return Math.round((base * (100 - pct)) / 100);
}

export function formatCentsExclTax(cents: number): string {
  return (cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

export function isPlanKey(value: unknown): value is PlanKey {
  return typeof value === 'string' && value in PLANS;
}

export function priceIdForPlan(plan: PlanKey): string | null {
  return process.env[PLANS[plan].priceIdEnv] ?? null;
}

/** Plan correspondant à un Price Stripe, pour retrouver le plan vendu depuis un webhook. */
export function planForPriceId(priceId: string | null | undefined): PlanKey | null {
  if (!priceId) return null;
  for (const plan of Object.values(PLANS)) {
    if (process.env[plan.priceIdEnv] === priceId) return plan.key;
  }
  return null;
}

/**
 * Stripe Tax calcule et applique la TVA (20 % en France) au-dessus d'un prix HT.
 * Désactivé par défaut : tant que Stripe Tax n'est pas activé sur le compte,
 * une session avec automatic_tax échoue. On l'allume par variable
 * d'environnement une fois la configuration faite côté Stripe.
 */
export function automaticTaxEnabled(): boolean {
  return process.env.STRIPE_AUTOMATIC_TAX === 'true';
}

/**
 * Taux de TVA applicable aux prestations de services en France.
 * Lucky a opté pour la TVA : les prix affichés sont HT et la taxe s'ajoute.
 */
export const TAUX_TVA = 20;

export function centsTva(centsHT: number): number {
  return Math.round((centsHT * TAUX_TVA) / 100);
}

export function formatPriceExclTax(cents: number): string {
  return `${(cents / 100).toFixed(2).replace('.', ',')} € HT`;
}
