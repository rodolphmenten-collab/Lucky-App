import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { isPlatformAdminEmail } from '@/lib/admin';
import { isPlanKey, isCommitmentMonths, isRemiseSoiree, isOneShot, DEFAULT_COMMITMENT } from '@/lib/stripe';
import { createVenueCheckoutSession } from '@/lib/billing';
import { sendEmail, emailShell } from '@/lib/email';

/**
 * Génère le lien de paiement d'un établissement, et l'envoie par email si
 * demandé. Réservé aux admins plateforme : c'est une vente négociée, le lieu
 * ne choisit pas son plan tout seul.
 */
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  if (!(await isPlatformAdminEmail(user.email))) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  }

  const { venueId, plan, send, commitmentMonths, soireeRemisePct } = await request.json();
  if (!venueId || !isPlanKey(plan)) {
    return NextResponse.json({ error: 'venueId ou plan invalide' }, { status: 400 });
  }

  // Une durée inconnue ne doit pas silencieusement devenir « sans remise » :
  // on refuse, plutôt que d'envoyer au lieu un lien au mauvais montant.
  const months = commitmentMonths ?? DEFAULT_COMMITMENT;
  if (!isCommitmentMonths(months)) {
    return NextResponse.json({ error: 'Durée d’engagement invalide (3, 6 ou 12 mois).' }, { status: 400 });
  }

  // Une remise inconnue ne devient pas « pas de remise » en silence : le lieu
  // a vu un montant en rendez-vous, c'est celui-là qui doit partir.
  const remise = isOneShot(plan) ? (soireeRemisePct ?? 0) : 0;
  if (!isRemiseSoiree(remise)) {
    return NextResponse.json({ error: 'Remise de soirée invalide.' }, { status: 400 });
  }

  const service = createServiceClient();
  const { data: venue } = await service
    .from('venues')
    .select('id, name, contact_email, contact_name, stripe_customer_id, soiree_paid_at, presta_comm, presta_comm_remise_pct')
    .eq('id', venueId)
    .maybeSingle();

  if (!venue) return NextResponse.json({ error: 'Établissement introuvable' }, { status: 404 });

  // Erreur contrôlée, et pas seulement attendue : plan est un enum en base.
  // Une valeur inconnue y échouait sans bruit, le lieu payait le bon montant
  // et gardait l'ancienne formule sur sa fiche. Mieux vaut refuser d'envoyer
  // un lien que de vendre une formule que la base n'enregistre pas.
  const { error: erreurPlan } = await service
    .from('venues')
    .update({ commitment_months: months, plan, soiree_remise_pct: remise })
    .eq('id', venueId);

  if (erreurPlan) {
    return NextResponse.json(
      { error: `Formule « ${plan} » non enregistrable : ${erreurPlan.message}` },
      { status: 400 },
    );
  }

  const { url, error } = await createVenueCheckoutSession(service, venue, plan, months, remise);
  if (error || !url) return NextResponse.json({ error: error ?? 'Échec' }, { status: 400 });

  if (!send) return NextResponse.json({ url, emailed: false });

  if (!venue.contact_email) {
    return NextResponse.json({ url, emailed: false, error: 'Pas d’email de contact — lien à transmettre à la main.' });
  }

  const firstName = (venue.contact_name || '').split(' ')[0] || '';
  const emailResult = await sendEmail({
    to: venue.contact_email,
    subject: `Activer l’abonnement Lucky de ${venue.name}`,
    html: emailShell(`
      <h1 style="font-size:22px; margin: 0 0 16px;">Activer l’abonnement de ${venue.name}</h1>
      <p style="font-size:14px; line-height:1.6; color:#333;">
        ${firstName ? `Bonjour ${firstName},` : 'Bonjour,'}
      </p>
      <p style="font-size:14px; line-height:1.6; color:#333;">
        Voici le lien pour activer l’abonnement Lucky de ${venue.name}. Le premier mois est
        offert : votre carte est enregistrée maintenant, le premier prélèvement intervient
        dans 30 jours. Vous pouvez résilier à tout moment avant cette date.
      </p>
      <p style="margin: 24px 0;">
        <a href="${url}" style="display:inline-block; background:#0B0A08; color:#F4EFE6; padding:12px 24px; border-radius:999px; text-decoration:none; font-size:14px; font-weight:600;">
          Activer l’abonnement
        </a>
      </p>
      <p style="font-size:12px; line-height:1.6; color:#777;">
        Paiement sécurisé par Stripe. Les prix sont indiqués hors taxes ; la TVA applicable
        est ajoutée sur la facture.
      </p>
    `),
  });

  return NextResponse.json({ url, emailed: emailResult.ok, emailError: emailResult.ok ? null : emailResult.error });
}
