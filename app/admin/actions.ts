'use server';

/**
 * Actions du CRM. Toutes passent par le même contrôle : seul un platform admin
 * écrit, et le client service role n'est utilisé qu'après cette vérification.
 *
 * Chaque changement d'étape écrit aussi une ligne dans le journal. Le but n'est
 * pas la traçabilité pour la traçabilité : c'est que l'autre associé puisse
 * reprendre un lieu six semaines plus tard sans avoir à demander.
 */

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { isPlatformAdminEmail } from '@/lib/admin';
import { isStage, stageLabel } from '@/lib/crm';
import { sendEmail, emailShell } from '@/lib/email';
import { isRemiseComm, commCentsAfterDiscount, formatCentsExclTax } from '@/lib/stripe';

async function requireAdmin() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !(await isPlatformAdminEmail(user.email))) return null;
  return user;
}

function refresh(id?: string) {
  revalidatePath('/admin');
  // La tournee lit les memes lignes que le pipeline : sans elle, une note
  // prise sur le terrain etait bien ecrite mais l'ecran ne bougeait pas, et
  // on la retapait en croyant avoir rate l'enregistrement.
  revalidatePath('/admin/roadshow');
  if (id) revalidatePath(`/admin/crm/${id}`);
}

export async function setStage(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  const stage = formData.get('stage') as string;
  if (!id || !isStage(stage)) return;

  const service = createServiceClient();
  const { data: before } = await service.from('crm_venues').select('stage').eq('id', id).maybeSingle();
  if (before?.stage === stage) return;

  await service.from('crm_venues').update({ stage }).eq('id', id);
  await service.from('crm_notes').insert({
    crm_venue_id: id,
    author_email: user.email,
    body: `${stageLabel(before?.stage)} → ${stageLabel(stage)}`,
    stage_from: before?.stage ?? null,
    stage_to: stage,
  });

  refresh(id);
}

export async function addNote(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  const body = (formData.get('body') as string)?.trim();
  if (!id || !body) return;

  const service = createServiceClient();
  await service.from('crm_notes').insert({ crm_venue_id: id, author_email: user.email, body });
  // Une note est une preuve de vie : elle remonte la fiche dans le pipeline.
  await service.from('crm_venues').update({ updated_at: new Date().toISOString() }).eq('id', id);

  refresh(id);
}

export async function setNextAction(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  if (!id) return;

  const action = ((formData.get('next_action') as string) || '').trim();
  const date = ((formData.get('next_action_at') as string) || '').trim();

  const service = createServiceClient();
  await service
    .from('crm_venues')
    .update({ next_action: action || null, next_action_at: date || null })
    .eq('id', id);

  refresh(id);
}

export async function updateCrmVenue(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  if (!id) return;

  const text = (k: string) => ((formData.get(k) as string) || '').trim() || null;
  const tables = parseInt((formData.get('tables_count') as string) || '', 10);
  const supports = parseInt((formData.get('supports_count') as string) || '', 10);
  const engagement = parseInt((formData.get('commitment_months') as string) || '', 10);

  const service = createServiceClient();

  const patch: Record<string, unknown> = {
    name: text('name') ?? undefined,
    city: text('city'),
    type: text('type'),
    category: text('category'),
    country: text('country'),
    address: text('address'),
    instagram_url: text('instagram_url'),
    contact_name: text('contact_name'),
    contact_role: text('contact_role'),
    contact_email: text('contact_email'),
    contact_phone: text('contact_phone'),
    source: text('source'),
    expected_plan: text('expected_plan'),
    owner_email: text('owner_email'),
    tables_count: Number.isFinite(tables) ? tables : null,
    supports_count: Number.isFinite(supports) ? supports : null,
    commitment_months: Number.isFinite(engagement) ? engagement : null,
    lost_reason: text('lost_reason'),
    soiree_date: text('soiree_date'),
    soiree_offerte: formData.get('soiree_offerte') === 'on',
    roadshow_date: text('roadshow_date'),
    roadshow_label: text('roadshow_label'),
    is_group: formData.get('is_group') === 'on',
    is_test: formData.get('is_test') === 'on',
    // Identite de la personne morale, reprise telle quelle dans le contrat.
    legal_name: text('legal_name'),
    legal_form: text('legal_form'),
    siren: text('siren'),
    rcs_city: text('rcs_city'),
    legal_address: text('legal_address'),
    signer_name: text('signer_name'),
    signer_role: text('signer_role'),
    supports_custom: formData.get('supports_custom') === 'on',
    group_id: ((formData.get('group_id') as string) || '') || null,
  };

  let { error } = await service.from('crm_venues').update(patch).eq('id', id);

  // Une colonne absente (migration pas encore passee) faisait echouer tout
  // l'enregistrement sans rien dire : on perdait la saisie en croyant avoir
  // sauve. On retire la colonne fautive et on reessaie, plutot que de rendre
  // la fiche inutilisable jusqu'a la migration.
  const manquantes: string[] = [];
  for (let essai = 0; essai < 6 && error; essai++) {
    const m = /column "?([a-z_]+)"? of relation|could not find the '([a-z_]+)' column/i.exec(
      error.message ?? ''
    );
    const col = m?.[1] ?? m?.[2];
    if (!col || !(col in patch)) break;
    delete patch[col];
    manquantes.push(col);
    ({ error } = await service.from('crm_venues').update(patch).eq('id', id));
  }

  if (error) {
    redirect(`/admin/crm/${id}?erreur=${encodeURIComponent(error.message.slice(0, 160))}`);
  }

  const { data: linked } = await service
    .from('crm_venues')
    .select('venue_id')
    .eq('id', id)
    .maybeSingle();

  if (linked?.venue_id) {
    const mirror: Record<string, unknown> = {};
    const name = text('name');
    const city = text('city');
    if (name) mirror.name = name;
    if (city) mirror.city = city;
    mirror.contact_name = text('contact_name');
    mirror.contact_email = text('contact_email');
    // L'adresse Instagram vit aussi sur `venues` : c'est cette table que lit la
    // page du lieu, et elle ne doit pas dependre du CRM a chaque affichage.
    mirror.instagram_url = text('instagram_url');
    await service.from('venues').update(mirror).eq('id', linked.venue_id);
  }

  refresh(id);
  if (manquantes.length) {
    redirect(
      `/admin/crm/${id}?ignore=${encodeURIComponent(manquantes.join(', '))}`
    );
  }
}

export async function deleteCrmVenue(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  if (!id) return;

  const service = createServiceClient();
  const { data: row } = await service
    .from('crm_venues')
    .select('id, name, venue_id')
    .eq('id', id)
    .maybeSingle();

  if (!row) return;

  if (row.venue_id) {
    const { data: venue } = await service
      .from('venues')
      .select('id, subscription_status')
      .eq('id', row.venue_id)
      .maybeSingle();

    const facture = venue?.subscription_status === 'active' || venue?.subscription_status === 'trialing';
    if (facture) return;

    // L'etablissement d'abord : la fiche CRM passerait sinon en venue_id null
    // et resterait affichee comme un prospect fantome.
    if (venue) await service.from('venues').delete().eq('id', venue.id);
  }

  await service.from('crm_venues').delete().eq('id', id);
  revalidatePath('/admin');
  revalidatePath('/admin/etablissements');
  revalidatePath('/admin/roadshow');
}

export async function updateVenueSettings(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const venueId = formData.get('venueId') as string;
  const crmId = formData.get('crmId') as string;
  if (!venueId) return;

  // Number('') vaut 0, et 0 est fini : un champ laisse vide ecrivait donc une
  // coordonnee a 0,0 — au large du golfe de Guinee — et la verification de
  // presence cessait de fonctionner sans message d'erreur. On traite le vide
  // comme « ne pas toucher », et on accepte la virgule decimale, qu'un clavier
  // francais produit naturellement.
  const num = (k: string) => {
    const brut = formData.get(k);
    if (typeof brut !== 'string') return null;
    const texte = brut.trim().replace(',', '.');
    if (texte === '') return null;
    const v = Number(texte);
    return Number.isFinite(v) ? v : null;
  };

  const lat = num('latitude');
  const lon = num('longitude');
  const radius = num('radius');
  const duration = num('duration');
  const plan = (formData.get('plan') as string) || null;

  const patch: Record<string, unknown> = {};
  if (lat !== null) patch.latitude = lat;
  if (lon !== null) patch.longitude = lon;
  if (radius !== null && radius > 0) patch.verification_radius_m = radius;
  if (duration !== null && duration > 0) patch.checkin_duration_minutes = duration;
  if (plan) patch.plan = plan;

  if (Object.keys(patch).length === 0) return;

  const service = createServiceClient();
  await service.from('venues').update(patch).eq('id', venueId);

  if (crmId) {
    // On garde la trace du reglage : six semaines plus tard, savoir que
    // quelqu'un a deplace le point GPS evite une enquete.
    await service.from('crm_notes').insert({
      crm_venue_id: crmId,
      author_email: user.email,
      body: `Reglages etablissement mis a jour (${Object.keys(patch).join(', ')}).`,
    });
    revalidatePath(`/admin/crm/${crmId}`);
  }
  revalidatePath('/admin/etablissements');
}

export async function quickAddVenue(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const name = ((formData.get('name') as string) || '').trim();
  if (!name) return;

  const service = createServiceClient();
  const { data } = await service
    .from('crm_venues')
    .insert({
      name,
      city: ((formData.get('city') as string) || '').trim() || null,
      contact_name: ((formData.get('contact_name') as string) || '').trim() || null,
      contact_phone: ((formData.get('contact_phone') as string) || '').trim() || null,
      source: ((formData.get('source') as string) || 'roadshow').trim(),
      stage: 'prospect',
      owner_email: user.email,
      created_by: user.email,
    })
    .select('id')
    .maybeSingle();

  revalidatePath('/admin');
  if (data?.id) redirect(`/admin/crm/${data.id}`);
}

// ---------------------------------------------------------------------------
// Actions historiques du back-office (invitations, équipe, signalements),
// déplacées ici quand /admin est devenu le pipeline.
// ---------------------------------------------------------------------------

function inviteEmailHtml(firstName: string, venueName: string, actionLink: string) {
  return emailShell(`
    <h1 style="font-size:22px; margin: 0 0 16px;">Bienvenue chez Lucky, ${firstName} !</h1>
    <p style="font-size:14px; line-height:1.6; color:#333;">
      Nous sommes ravis d'accueillir <strong>${venueName}</strong> au sein du réseau Lucky.
    </p>
    <p style="font-size:14px; line-height:1.6; color:#333;">
      Grâce à vous, les personnes présentes chez vous pourront se découvrir et
      entrer en contact les unes avec les autres, en toute confiance, pendant
      qu'elles profitent de votre établissement.
    </p>
    <p style="font-size:14px; line-height:1.6; color:#333;">
      Pour activer votre compte et accéder à votre tableau de bord, il ne vous
      reste qu'à choisir un mot de passe :
    </p>
    <p style="margin: 24px 0;">
      <a href="${actionLink}" style="display:inline-block; background:#0B0A08; color:#F4EFE6; padding:12px 24px; border-radius:999px; text-decoration:none; font-size:14px; font-weight:600;">
        Activer mon compte
      </a>
    </p>
    <p style="font-size:14px; color:#333;">À très vite,<br />L'équipe Lucky</p>
  `);
}
export async function setVenueActive(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const venueId = formData.get('venueId') as string;
  const crmId = (formData.get('crmId') as string) || undefined;
  const actif = formData.get('actif') === '1';
  if (!venueId) return;

  const service = createServiceClient();
  await service
    .from('venues')
    .update({
      active: actif,
      deactivated_at: actif ? null : new Date().toISOString(),
      deactivation_reason: actif ? null : ((formData.get('raison') as string) || '').trim() || null,
    })
    .eq('id', venueId);

  refresh(crmId);
}

export async function sendVenueInvite(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !(await isPlatformAdminEmail(user.email))) return;

  const venueId = formData.get('venueId') as string;
  const service = createServiceClient();

  const { data: venue } = await service
    .from('venues')
    .select('id, name, contact_name, contact_email')
    .eq('id', venueId)
    .maybeSingle();

  if (!venue || !venue.contact_email) return;

  const redirectTo = `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent('/venue-set-password')}`;

  const { data: userList } = await service.auth.admin.listUsers();
  const existingUser = userList?.users?.find(
    (u: any) => u.email?.toLowerCase() === venue.contact_email.toLowerCase()
  );

  const { data: linkData, error: linkError } = await service.auth.admin.generateLink(
    existingUser
      ? { type: 'recovery', email: venue.contact_email, options: { redirectTo } }
      : { type: 'invite', email: venue.contact_email, options: { redirectTo } }
  );

  if (linkError || !linkData?.properties?.action_link) return;

  const userId = existingUser?.id ?? linkData.user?.id;
  if (userId) {
    await service.from('venue_admins').insert({ venue_id: venue.id, user_id: userId, role: 'owner' }).select().maybeSingle();
  }

  const firstName = (venue.contact_name || '').split(' ')[0] || 'là-bas';

  await sendEmail({
    to: venue.contact_email,
    subject: `Bienvenue chez Lucky, ${firstName} !`,
    html: inviteEmailHtml(firstName, venue.name, linkData.properties.action_link),
  });

  await service.from('venues').update({ invited_at: new Date().toISOString() }).eq('id', venueId);
  revalidatePath('/admin/etablissements');
}

export async function addAdmin(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !(await isPlatformAdminEmail(user.email))) return;

  const email = (formData.get('email') as string)?.trim().toLowerCase();
  if (!email) return;

  const service = createServiceClient();
  await service.from('platform_admins').insert({ email }).select().maybeSingle();

  const redirectTo = `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent('/admin-set-password')}`;

  const { data: userList } = await service.auth.admin.listUsers();
  const existingUser = userList?.users?.find((u: any) => u.email?.toLowerCase() === email);

  const { data: linkData, error: linkError } = await service.auth.admin.generateLink(
    existingUser
      ? { type: 'recovery', email, options: { redirectTo } }
      : { type: 'invite', email, options: { redirectTo } }
  );

  if (!linkError && linkData?.properties?.action_link) {
    await sendEmail({
      to: email,
      subject: 'Vous avez maintenant accès au back-office Lucky',
      html: emailShell(`
        <h1 style="font-size:22px; margin: 0 0 16px;">Bienvenue dans l'équipe Lucky</h1>
        <p style="font-size:14px; line-height:1.6; color:#333;">
          Vous avez été ajouté(e) comme administrateur(trice) du back-office Lucky par ${user.email}.
        </p>
        <p style="font-size:14px; line-height:1.6; color:#333;">
          Pour activer votre accès, choisissez un mot de passe :
        </p>
        <p style="margin: 24px 0;">
          <a href="${linkData.properties.action_link}" style="display:inline-block; background:#0B0A08; color:#F4EFE6; padding:12px 24px; border-radius:999px; text-decoration:none; font-size:14px; font-weight:600;">
            Activer mon accès
          </a>
        </p>
      `),
    });
  }

  revalidatePath('/admin/equipe');
}

export async function removeAdmin(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !(await isPlatformAdminEmail(user.email))) return;

  const adminId = formData.get('adminId') as string;
  const service = createServiceClient();
  await service.from('platform_admins').delete().eq('id', adminId);
  revalidatePath('/admin/equipe');
}

export async function reviewReport(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;
  const id = formData.get('reportId') as string;
  const service = createServiceClient();
  await service.from('reports').update({ status: 'reviewed' }).eq('id', id);
  revalidatePath('/admin/moderation');
}

/**
 * Trace du signalement aux autorites.
 *
 * Nos documents publics s'engagent a signaler les contenus pedocriminels aux
 * autorites competentes. Un engagement qui ne laisse aucune trace n'en est pas
 * un : si on nous demande un jour ce qui a ete transmis, il faut pouvoir le
 * montrer. Cet horodatage, c'est cette preuve — qui a transmis, a qui, quand.
 */
export async function escalerSignalement(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;
  const id = formData.get('reportId') as string;
  const destinataire = ((formData.get('destinataire') as string) || '').trim();
  if (!id || !destinataire) return;

  const service = createServiceClient();
  await service
    .from('reports')
    .update({
      escalated_at: new Date().toISOString(),
      escalated_to: destinataire,
      escalated_by: user.email,
    })
    .eq('id', id);
  revalidatePath('/admin/moderation');
}

export async function dismissReport(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;
  const id = formData.get('reportId') as string;
  const service = createServiceClient();
  await service.from('reports').update({ status: 'dismissed' }).eq('id', id);
  revalidatePath('/admin/moderation');
}

/**
 * Sanctions de modération.
 *
 * Trois gestes, et un seul principe : la sanction est portée par la base —
 * un compte suspendu disparaît des salles, ne peut plus se pointer dans un
 * lieu ni écrire, même en contournant l'interface. Chaque décision laisse une
 * ligne dans moderation_actions, parce qu'il faudra pouvoir dire six mois plus
 * tard qui a coupé quoi, et pourquoi : à une autorité qui le demande, ou à la
 * personne sanctionnée qui conteste dans les trente jours.
 */
async function journaliserModeration(
  service: ReturnType<typeof createServiceClient>,
  entree: {
    targetUser: string;
    action: 'suspend' | 'unsuspend' | 'delete';
    reason: string | null;
    reportId: string | null;
    actorEmail: string;
  }
) {
  const { error } = await service.from('moderation_actions').insert({
    target_user: entree.targetUser,
    action: entree.action,
    reason: entree.reason,
    report_id: entree.reportId,
    actor_email: entree.actorEmail,
  });
  if (error) console.error('Modération : journal non écrit —', error.message);
}

export async function suspendAccount(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const targetUser = formData.get('targetUser') as string;
  const reportId = (formData.get('reportId') as string) || null;
  const reason = ((formData.get('reason') as string) || '').trim() || null;
  if (!targetUser) return;

  const service = createServiceClient();
  const { error } = await service
    .from('profiles')
    .update({
      suspended_at: new Date().toISOString(),
      suspended_reason: reason,
      suspended_by: user.email ?? null,
      visible: false,
    })
    .eq('id', targetUser);
  if (error) {
    console.error('Modération : suspension impossible —', error.message);
    return;
  }

  // Les présences en cours sont coupées tout de suite : sans cela, la personne
  // resterait dans la salle de ce soir jusqu'à l'expiration de son check-in.
  await service
    .from('check_ins')
    .update({ presence_status: 'checked_out' })
    .eq('user_id', targetUser)
    .in('presence_status', ['verified_now', 'recently_verified']);

  if (reportId) {
    await service.from('reports').update({ status: 'reviewed' }).eq('id', reportId);
  }

  await journaliserModeration(service, {
    targetUser,
    action: 'suspend',
    reason,
    reportId,
    actorEmail: user.email ?? 'inconnu',
  });

  revalidatePath('/admin/moderation');
}

export async function unsuspendAccount(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const targetUser = formData.get('targetUser') as string;
  if (!targetUser) return;

  const service = createServiceClient();
  const { error } = await service
    .from('profiles')
    .update({ suspended_at: null, suspended_reason: null, suspended_by: null, visible: true })
    .eq('id', targetUser);
  if (error) {
    console.error('Modération : levée de suspension impossible —', error.message);
    return;
  }

  await journaliserModeration(service, {
    targetUser,
    action: 'unsuspend',
    reason: null,
    reportId: null,
    actorEmail: user.email ?? 'inconnu',
  });

  revalidatePath('/admin/moderation');
}

/**
 * Suppression définitive. Irréversible, et volontairement séparée de la
 * suspension : on supprime l'utilisateur dans auth, et le profil ainsi que
 * tout ce qui en dépend part en cascade.
 */
export async function deleteAccount(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const targetUser = formData.get('targetUser') as string;
  const reportId = (formData.get('reportId') as string) || null;
  const reason = ((formData.get('reason') as string) || '').trim() || null;
  if (!targetUser) return;

  const service = createServiceClient();

  // Le journal est écrit avant la suppression : après, la ligne de profil
  // n'existe plus, et c'est précisément la trace qu'on veut conserver.
  await journaliserModeration(service, {
    targetUser,
    action: 'delete',
    reason,
    reportId,
    actorEmail: user.email ?? 'inconnu',
  });

  const { error } = await service.auth.admin.deleteUser(targetUser);
  if (error) {
    console.error('Modération : suppression impossible —', error.message);
    return;
  }

  if (reportId) {
    await service.from('reports').update({ status: 'reviewed' }).eq('id', reportId);
  }

  revalidatePath('/admin/moderation');
}

/**
 * Relances : marquer faite, ou reporter.
 *
 * Le bloc « À faire » de l'accueil admin se nourrit de next_action_at : tant
 * que la date est passée ou du jour, la ligne reste là. Deux gestes suffisent
 * donc à le tenir propre — effacer l'échéance quand c'est fait, la pousser
 * quand ça attend. Le reste de la logique d'affichage n'a rien à savoir.
 */
export async function marquerRelanceFaite(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  if (!id) return;

  const service = createServiceClient();
  const { data: avant } = await service
    .from('crm_venues')
    .select('next_action')
    .eq('id', id)
    .maybeSingle();

  await service
    .from('crm_venues')
    .update({ next_action: null, next_action_at: null })
    .eq('id', id);

  // On garde une trace : six semaines plus tard, « relancé le 12, pas de
  // réponse » vaut mieux qu'une case vide dont personne ne sait si elle a
  // été traitée ou abandonnée.
  await service.from('crm_notes').insert({
    crm_venue_id: id,
    author_email: user.email,
    body: avant?.next_action ? `Relance faite : ${avant.next_action}` : 'Relance faite',
  });

  refresh(id);
}

export async function reporterRelance(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  const date = ((formData.get('next_action_at') as string) || '').trim();
  if (!id || !date) return;

  const service = createServiceClient();
  await service.from('crm_venues').update({ next_action_at: date }).eq('id', id);

  refresh(id);
}

/**
 * Changer l'adresse d'un membre de l'équipe.
 *
 * Une adresse d'admin n'est pas une étiquette : elle est à la fois l'identifiant
 * de connexion (auth.users), le laissez-passer du back-office (platform_admins)
 * et la signature des lieux et des notes. Les modifier séparément, c'est se
 * verrouiller dehors — changer la ligne platform_admins sans changer la
 * connexion, et l'admin se reconnecte sous son ancienne adresse qui n'ouvre
 * plus rien.
 *
 * Donc tout bouge ensemble, et le compte de connexion d'abord : c'est la seule
 * étape qui peut échouer pour une raison extérieure (adresse déjà prise par un
 * autre compte). Si elle casse, rien d'autre n'a bougé.
 *
 * Les notes suivent aussi : elles s'affichent sous la partie gauche de
 * l'adresse, et une relance signée d'un nom qui n'existe plus ne se relie à
 * personne six semaines plus tard.
 */
export async function updateAdminEmail(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const adminId = formData.get('adminId') as string;
  const nouvelle = ((formData.get('email') as string) || '').trim().toLowerCase();
  if (!adminId || !nouvelle) return;

  const service = createServiceClient();
  const { data: avant } = await service
    .from('platform_admins')
    .select('email')
    .eq('id', adminId)
    .maybeSingle();

  const ancienne = (avant?.email || '').toLowerCase();
  if (!ancienne) return;
  if (ancienne === nouvelle) {
    revalidatePath('/admin/equipe');
    return;
  }

  // Déjà dans l'équipe sous ce nom : refuser plutôt que créer un doublon qui
  // donnerait deux lignes pour une seule personne.
  const { data: collision } = await service
    .from('platform_admins')
    .select('id')
    .ilike('email', nouvelle)
    .maybeSingle();
  if (collision) redirect('/admin/equipe?err=deja-membre');

  const { data: liste } = await service.auth.admin.listUsers();
  const compteAncien = liste?.users?.find((u: any) => u.email?.toLowerCase() === ancienne);
  const comptePris = liste?.users?.find((u: any) => u.email?.toLowerCase() === nouvelle);

  if (comptePris && comptePris.id !== compteAncien?.id) {
    redirect('/admin/equipe?err=compte-existant');
  }

  if (compteAncien) {
    // email_confirm : sans lui, Supabase met l'adresse en attente de
    // confirmation et la connexion reste sur l'ancienne. Ici c'est un admin
    // qui change l'adresse d'un admin, la boucle de validation n'apporte rien.
    const { error } = await service.auth.admin.updateUserById(compteAncien.id, {
      email: nouvelle,
      email_confirm: true,
    });
    if (error) redirect('/admin/equipe?err=auth');
  }

  await service.from('platform_admins').update({ email: nouvelle }).eq('id', adminId);
  await service.from('crm_venues').update({ owner_email: nouvelle }).ilike('owner_email', ancienne);
  await service.from('crm_notes').update({ author_email: nouvelle }).ilike('author_email', ancienne);

  revalidatePath('/admin/equipe');
  revalidatePath('/admin');
  revalidatePath('/admin/roadshow');
  redirect('/admin/equipe?ok=1');
}

/**
 * Jalons commerciaux posés à la main : contrat signé, soirée offerte honorée.
 *
 * Ces deux-là ne viennent d'aucun webhook. La signature arrive aujourd'hui par
 * Yousign sans retour automatique vers Lucky, et une soirée offerte ne passe
 * par aucune caisse. Sans ces boutons, le suivi commercial n'aurait jamais su
 * qu'elles ont eu lieu — et c'est précisément ce qu'on reproche au CRM.
 */
export async function marquerContratSigne(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  if (!id) return;

  const service = createServiceClient();
  const { data: avant } = await service
    .from('crm_venues')
    .select('contract_signed_at')
    .eq('id', id)
    .maybeSingle();

  // Deux clics ne font pas deux signatures : on garde la première date.
  if (avant?.contract_signed_at) return;

  await service
    .from('crm_venues')
    .update({ contract_signed_at: new Date().toISOString() })
    .eq('id', id);

  await service.from('crm_notes').insert({
    crm_venue_id: id,
    author_email: user.email,
    kind: 'signature',
    body: 'Contrat signé',
  });

  refresh(id);
}

export async function marquerSoireeHonoree(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  if (!id) return;

  const service = createServiceClient();
  const { data: fiche } = await service
    .from('crm_venues')
    .select('venue_id, soiree_offerte, soiree_date')
    .eq('id', id)
    .maybeSingle();

  if (!fiche?.venue_id) return;

  // La soirée est datée du soir où elle a eu lieu, pas du jour où quelqu'un
  // a pensé à cliquer : on coche souvent le lendemain, parfois la semaine
  // suivante, et c'est la date de la fiche qui est la bonne. Sans date de
  // soirée renseignée, il reste l'instant du clic, faute de mieux.
  const soireeLe = fiche.soiree_date
    ? new Date(`${fiche.soiree_date}T20:00:00Z`).toISOString()
    : new Date().toISOString();

  // Montant zéro, et non « pas de montant » : c'est ce qui la fait apparaître
  // au tableau de bord parmi les soirées, au lieu de disparaître.
  await service
    .from('venues')
    .update({
      soiree_paid_at: soireeLe,
      soiree_amount_cents: 0,
      active: true,
      deactivated_at: null,
      deactivation_reason: null,
    })
    .eq('id', fiche.venue_id);

  await service.from('crm_notes').insert({
    crm_venue_id: id,
    author_email: user.email,
    kind: 'paiement',
    body: fiche.soiree_date
      ? `Soirée offerte du ${new Date(`${fiche.soiree_date}T12:00:00Z`).toLocaleDateString('fr-FR')} — lieu activé`
      : 'Soirée offerte — lieu activé',
  });

  refresh(id);
}

/**
 * Presta communication : retenue ou retiree pour ce lieu.
 *
 * Un seul interrupteur, et il porte trois consequences d'un coup : la ligne
 * apparait au contrat, les 490 euros s'ajoutent au lien de paiement, et le
 * journal garde la date de la decision. C'etait la demande — une case a
 * cocher, et le reste suit.
 *
 * Le drapeau vit sur les deux tables : la fiche porte l'intention
 * commerciale, qui part au contrat ; le lieu porte ce qui sera facture, que
 * lit la generation du lien de paiement.
 */
export async function basculerPrestaComm(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  if (!id) return;
  const active = formData.get('active') === '1';

  // Remise dans une liste fermee : une valeur saisie a la main finirait par ne
  // plus correspondre a ce que Stripe facture, et c'est le lieu qui
  // decouvrirait l'ecart sur sa facture.
  const remiseBrute = parseInt((formData.get('remise') as string) || '0', 10);
  const remise = active && isRemiseComm(remiseBrute) ? remiseBrute : 0;

  const service = createServiceClient();
  const { data: fiche } = await service
    .from('crm_venues')
    .select('venue_id, presta_comm, presta_comm_remise_pct')
    .eq('id', id)
    .maybeSingle();

  if (!fiche) {
    refresh(id);
    return;
  }

  const avant = Boolean(fiche.presta_comm);
  const remiseAvant = Number(fiche.presta_comm_remise_pct ?? 0);
  if (avant === active && remiseAvant === remise) {
    refresh(id);
    return;
  }

  const patch = { presta_comm: active, presta_comm_remise_pct: remise };
  await service.from('crm_venues').update(patch).eq('id', id);
  if (fiche.venue_id) {
    await service.from('venues').update(patch).eq('id', fiche.venue_id);
  }

  const montant = formatCentsExclTax(commCentsAfterDiscount(remise));
  await service.from('crm_notes').insert({
    crm_venue_id: id,
    author_email: user.email,
    kind: 'contrat',
    body: !active
      ? 'Presta communication retirée — le contrat et le lien de paiement repassent sans elle.'
      : remise > 0
        ? `Presta communication retenue à ${montant} HT — remise de ${remise} %, ajoutée au contrat et au lien de paiement.`
        : `Presta communication retenue — ${montant} HT ajoutés au contrat et au lien de paiement.`,
  });

  refresh(id);
}

export async function basculerSoireeOfferte(formData: FormData) {
  const user = await requireAdmin();
  if (!user) return;

  const id = formData.get('crmId') as string;
  if (!id) return;
  const offerte = formData.get('offerte') === '1';

  const service = createServiceClient();
  await service.from('crm_venues').update({ soiree_offerte: offerte }).eq('id', id);
  refresh(id);
}
