import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { ajouterPagePreuve, ipDepuisEntetes, empreinteLisible } from '@/lib/signature';
import { sendEmail, emailShell } from '@/lib/email';
import { LUCKY_SIGNATAIRES } from '@/lib/contrat';
import { createVenueCheckoutSession } from '@/lib/billing';
import { isOneShot, isCommitmentMonths, DEFAULT_COMMITMENT, isPlanKey } from '@/lib/stripe';

export const dynamic = 'force-dynamic';

/**
 * La signature elle-même.
 *
 * Un formulaire HTML ordinaire : pas de JavaScript à charger, rien à installer
 * pour le gérant qui signe depuis son téléphone entre deux services.
 */
export async function POST(request: Request, { params }: { params: { token: string } }) {
  const service = createServiceClient();

  // La base vient de la variable publique, pas de request.url : sur Netlify,
  // l'URL de la requête porte parfois le nom d'hôte interne du déploiement, et
  // le gérant se retrouvait renvoyé ailleurs que sur sa page de signature —
  // avec l'impression que rien ne s'était passé, alors que tout était
  // enregistré.
  const base = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  // Chaque redirection porte un paramètre unique. Sans lui, le navigateur et
  // le cache de l'hébergeur renvoyaient la page telle qu'elle avait été
  // servie avant la signature : le gérant signait, la page se rechargeait à
  // l'identique, et il croyait que rien ne s'était passé.
  const retour = (params_: Record<string, string> = {}) => {
    const q = new URLSearchParams({ ...params_, t: Date.now().toString(36) });
    return NextResponse.redirect(
      new URL(`/signer/${params.token}?${q.toString()}`, base),
      303
    );
  };

  const { data: s } = await service
    .from('contrat_signatures')
    .select('*')
    .eq('token', params.token)
    .maybeSingle();

  if (!s || s.annule_le) return retour({ err: 'lien' });
  if (s.signe_le) return retour(); // déjà signé : la page le dira

  const form = await request.formData();
  const nom = String(form.get('nom') ?? '').trim();
  const accepte = form.get('accepte') === 'on';

  if (nom.length < 3) return retour({ err: 'nom' });
  if (!accepte) return retour({ err: 'accepte' });

  const { data: c } = await service
    .from('crm_venues')
    .select('id, name, contact_email, venue_id, expected_plan, commitment_months')
    .eq('id', s.crm_venue_id)
    .maybeSingle();
  if (!c) return retour({ err: 'lien' });

  const maintenant = new Date();
  const ip = ipDepuisEntetes(request.headers);
  const userAgent = request.headers.get('user-agent') ?? 'inconnu';

  const pdfSigne = await ajouterPagePreuve(Buffer.from(s.pdf_base64, 'base64'), {
    signePar: nom,
    signeLe: maintenant.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' }) + ' (Paris)',
    ip,
    userAgent,
    destinataire: s.destinataire_email,
    sha256: s.pdf_sha256,
    lieu: c.name,
    cadreLieu: s.cadre_lieu ?? null,
  });

  // La trace d'abord : si l'e-mail échoue ensuite, la signature existe quand
  // même et le document reste téléchargeable depuis le lien.
  const { error: erreurSignature } = await service
    .from('contrat_signatures')
    .update({
      signe_le: maintenant.toISOString(),
      signe_par: nom,
      signe_ip: ip,
      signe_user_agent: userAgent,
      pdf_signe_base64: Buffer.from(pdfSigne).toString('base64'),
    })
    .eq('id', s.id);

  if (erreurSignature) {
    console.error('[signer] enregistrement', erreurSignature);
    return retour({ err: 'serveur' });
  }

  const { error: erreurCrm } = await service
    .from('crm_venues')
    .update({ contract_signed_at: maintenant.toISOString() })
    .eq('id', c.id);
  if (erreurCrm) console.error('[signer] contract_signed_at', erreurCrm);

  await service.from('crm_notes').insert({
    crm_venue_id: c.id,
    author_email: s.destinataire_email,
    kind: 'signature',
    body: `Contrat signé en ligne par ${nom}`,
  });

  const piece = [{ filename: `Contrat Lucky - ${c.name}.pdf`, content: Buffer.from(pdfSigne).toString('base64') }];

  // Côté Lucky, les adresses des signataires viennent de variables
  // d'environnement qui peuvent être vides. Une adresse vide ferait
  // silencieusement disparaître la notification : le lieu recevrait son
  // contrat signé, et nous ne saurions pas qu'il l'a signé. On replie donc sur
  // les administrateurs de la plateforme, qui existent toujours.
  const cotLucky = LUCKY_SIGNATAIRES.map((x) => x.email.trim()).filter(Boolean);
  if (cotLucky.length === 0) {
    const { data: admins } = await service.from('platform_admins').select('email');
    for (const a of admins ?? []) {
      const e = String(a.email ?? '').trim();
      if (e) cotLucky.push(e);
    }
  }

  // Deux envois distincts, et non un seul à tout le monde. Le gérant ne doit
  // pas lire une notification interne, ni découvrir dans l'en-tête à qui nous
  // transmettons son contrat. C'est aussi ce qui garantit qu'il reçoit bien le
  // sien quand son adresse est aussi celle d'un administrateur : une adresse
  // répétée dans un même envoi est refusée par le fournisseur.
  const equipe = cotLucky.filter(
    (e) => e.toLowerCase() !== s.destinataire_email.toLowerCase()
  );

  const dateCourte = maintenant.toLocaleDateString('fr-FR');

  // Le lien de paiement part avec le contrat signé, dans le même e-mail.
  //
  // Il ne pouvait pas partir avec la demande de signature : on aurait réclamé
  // une carte avant que le gérant ait lu ce qu'il signait, et le lien Stripe
  // expire en 24 h alors qu'une signature prend parfois trois jours — il
  // serait arrivé mort. Mais l'envoyer à la main, plus tard, c'est perdre le
  // seul moment où le lieu est décidé. Il est donc créé ici, à la seconde où
  // la signature est enregistrée, et le contrat dit lui-même que la première
  // mensualité est due à la signature.
  //
  // Une soirée ne s'abonne pas, et un échec Stripe ne doit pas retenir le
  // contrat signé : le lien manque, le document part quand même, et le lien
  // se renvoie depuis la fiche.
  let lienPaiement: string | null = null;
  if (c.venue_id && isPlanKey(c.expected_plan) && !isOneShot(c.expected_plan)) {
    const { data: lieu } = await service
      .from('venues')
      .select('id, name, contact_email, contact_name, stripe_customer_id, soiree_paid_at')
      .eq('id', c.venue_id)
      .maybeSingle();

    if (lieu) {
      const mois = isCommitmentMonths(c.commitment_months) ? c.commitment_months : DEFAULT_COMMITMENT;
      const { url, error } = await createVenueCheckoutSession(service, lieu, c.expected_plan, mois);
      if (error) console.error('[signer] lien de paiement', error);
      lienPaiement = url ?? null;
    }
  }

  const auClient = await sendEmail({
    to: s.destinataire_email,
    subject: `Votre contrat Lucky — ${c.name}`,
    html: emailShell(`
      <p style="font-size:16px; margin:0 0 16px;">Votre contrat est signé.</p>
      <p style="font-size:15px; line-height:1.6; margin:0 0 16px;">
        Merci ${nom}. Vous trouverez en pièce jointe le contrat définitif pour
        <strong>${c.name}</strong>, signé le ${dateCourte}. Il porte en dernière page la preuve
        de votre signature — date, heure et empreinte du document. Conservez-le.
      </p>
      ${
        lienPaiement
          ? `<p style="font-size:15px; line-height:1.6; margin:0 0 16px;">
        Dernière étape : enregistrez votre moyen de paiement pour activer l&rsquo;abonnement.
        Le lien ci-dessous est valable 24 heures ; passé ce délai, nous vous en renvoyons un.
      </p>
      <p style="margin:0 0 24px;">
        <a href="${lienPaiement}" style="display:inline-block; background:#B08D57; color:#111; text-decoration:none; padding:14px 24px; border-radius:999px; font-weight:600;">Enregistrer le paiement</a>
      </p>
      <p style="font-size:15px; line-height:1.6; margin:0 0 16px;">
        Nous revenons vers vous pour préparer vos supports et caler la mise en route.
      </p>`
          : `<p style="font-size:15px; line-height:1.6; margin:0 0 16px;">
        Nous revenons vers vous pour préparer vos supports et caler la mise en route.
      </p>`
      }
      <p style="font-size:12px; color:#666; line-height:1.6; margin:0;">
        Empreinte SHA-256 du contrat : <span style="font-family:monospace;">${empreinteLisible(s.pdf_sha256)}</span>
      </p>
    `),
    attachments: piece,
  });
  if (!auClient.ok) console.error('[signer] e-mail au client', auClient.error);

  if (equipe.length > 0) {
    const aLequipe = await sendEmail({
      to: equipe,
      subject: `Contrat signé — ${c.name}`,
      html: emailShell(`
        <p style="font-size:16px; margin:0 0 16px;">Le contrat est signé.</p>
        <p style="font-size:15px; line-height:1.6; margin:0 0 16px;">
          Signé par <strong>${nom}</strong> le ${dateCourte} pour <strong>${c.name}</strong>,
          depuis ${s.destinataire_email}. Le document définitif est en pièce jointe.
        </p>
        <p style="font-size:12px; color:#666; line-height:1.6; margin:0;">
          Empreinte SHA-256 du contrat : <span style="font-family:monospace;">${empreinteLisible(s.pdf_sha256)}</span>
        </p>
      `),
      attachments: piece,
    });
    if (!aLequipe.ok) console.error("[signer] e-mail à l'équipe", aLequipe.error);
  }

  return retour();
}
