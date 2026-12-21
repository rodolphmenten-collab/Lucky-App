import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

/**
 * Enregistrement d'une réponse au sondage public.
 *
 * Client anonyme explicite plutôt que le client de session : la personne qui
 * répond n'a pas de compte Lucky et n'en aura pas. La policy d'insertion de la
 * migration 0051 autorise l'écriture, rien d'autre.
 *
 * Les valeurs sont revalidées ici avant d'atteindre la base. Les contraintes
 * CHECK de la table feraient le travail, mais elles renvoient une erreur
 * Postgres illisible : autant répondre nous-mêmes à une requête malformée.
 */

const VALEURS = {
  age_bracket: ['-18', '18-24', '25-34', '35-44', '45+'],
  sorties_par_mois: ['0-1', '2-4', '5-8', '9+'],
  deja_envie: ['souvent', 'parfois', 'jamais'],
  frein: ['refus', 'moment', 'dispo', 'amis', 'aucun'],
  utiliserait: ['oui', 'si_monde', 'peut_etre', 'non'],
  irait_pour_lucky: ['oui', 'peut_etre', 'non'],
} as const;

const OBLIGATOIRES = [
  'age_bracket',
  'sorties_par_mois',
  'deja_envie',
  'utiliserait',
  'irait_pour_lucky',
] as const;

function texte(valeur: unknown, max: number): string | null {
  if (typeof valeur !== 'string') return null;
  const propre = valeur.trim().slice(0, max);
  return propre.length > 0 ? propre : null;
}

export async function POST(request: Request) {
  const corps = await request.json().catch(() => null);
  if (!corps || typeof corps !== 'object') {
    return NextResponse.json({ error: 'Requête illisible.' }, { status: 400 });
  }

  const reponse: Record<string, string | null> = {};

  for (const champ of Object.keys(VALEURS) as (keyof typeof VALEURS)[]) {
    const valeur = (corps as Record<string, unknown>)[champ];
    if (valeur === undefined || valeur === null || valeur === '') {
      if (OBLIGATOIRES.includes(champ as (typeof OBLIGATOIRES)[number])) {
        return NextResponse.json({ error: 'Il manque une réponse.' }, { status: 400 });
      }
      reponse[champ] = null;
      continue;
    }
    if (typeof valeur !== 'string' || !(VALEURS[champ] as readonly string[]).includes(valeur)) {
      return NextResponse.json({ error: 'Réponse inattendue.' }, { status: 400 });
    }
    reponse[champ] = valeur;
  }

  reponse.ville = texte((corps as Record<string, unknown>).ville, 80);
  reponse.commentaire = texte((corps as Record<string, unknown>).commentaire, 500);
  reponse.source = texte((corps as Record<string, unknown>).source, 40);

  const email = texte((corps as Record<string, unknown>).email, 160);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Cette adresse e-mail ne ressemble à rien.' }, { status: 400 });
  }
  reponse.email = email;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );

  const { error } = await supabase.from('survey_responses').insert(reponse);

  if (error) {
    console.error('[sondage]', error);
    return NextResponse.json({ error: "L'enregistrement a échoué." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
