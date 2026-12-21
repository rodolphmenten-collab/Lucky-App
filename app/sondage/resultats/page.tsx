import Link from 'next/link';
import { createServiceClient } from '@/lib/supabase/server';

export const metadata = {
  title: 'Résultats du sondage | Lucky',
  description:
    'Ce que répondent les gens sur l’envie de se rencontrer dans un bar : chiffres bruts, mis à jour à chaque réponse.',
};

export const dynamic = 'force-dynamic';

/**
 * Les résultats, en public.
 *
 * C'est la page qu'on envoie à un gérant. Elle n'argumente pas : elle compte.
 * Les commentaires libres n'y figurent pas — ils ne sont pas modérés, et une
 * seule phrase déplacée ruinerait la page au moment précis où un patron la
 * lit. Le total s'affiche tel quel, même bas : annoncer 40 réponses et les
 * montrer vaut mieux qu'un pourcentage sans dénominateur.
 */

type Ligne = {
  age_bracket: string;
  sorties_par_mois: string;
  deja_envie: string;
  frein: string | null;
  utiliserait: string;
  irait_pour_lucky: string;
  ville: string | null;
};

const LIBELLES: Record<string, Record<string, string>> = {
  age_bracket: {
    '-18': 'Moins de 18 ans',
    '18-24': '18 à 24 ans',
    '25-34': '25 à 34 ans',
    '35-44': '35 à 44 ans',
    '45+': '45 ans et plus',
  },
  sorties_par_mois: {
    '0-1': 'Une fois ou jamais',
    '2-4': 'Deux à quatre fois',
    '5-8': 'Cinq à huit fois',
    '9+': 'Plus de huit fois',
  },
  deja_envie: {
    souvent: 'Oui, souvent',
    parfois: 'Oui, une fois ou deux',
    jamais: 'Non, jamais',
  },
  frein: {
    dispo: 'Ne savait pas si la personne était ouverte',
    refus: 'La peur du refus en public',
    moment: 'Jamais le bon moment',
    amis: 'Était avec des amis',
    aucun: 'Rien, aborde sans problème',
  },
  utiliserait: {
    oui: 'Oui, dès ce soir',
    si_monde: 'Oui, s’il y a déjà du monde',
    peut_etre: 'Peut-être',
    non: 'Non',
  },
  irait_pour_lucky: {
    oui: 'Oui',
    peut_etre: 'Peut-être',
    non: 'Non, ça ne changerait rien',
  },
};

const ORDRE: Record<string, string[]> = {
  age_bracket: ['-18', '18-24', '25-34', '35-44', '45+'],
  sorties_par_mois: ['0-1', '2-4', '5-8', '9+'],
  deja_envie: ['souvent', 'parfois', 'jamais'],
  frein: ['dispo', 'refus', 'moment', 'amis', 'aucun'],
  utiliserait: ['oui', 'si_monde', 'peut_etre', 'non'],
  irait_pour_lucky: ['oui', 'peut_etre', 'non'],
};

function compter(lignes: Ligne[], champ: keyof Ligne) {
  const total = lignes.filter((l) => l[champ]).length;
  return (ORDRE[champ] ?? []).map((valeur) => {
    const n = lignes.filter((l) => l[champ] === valeur).length;
    return {
      valeur,
      libelle: LIBELLES[champ]?.[valeur] ?? valeur,
      n,
      pct: total > 0 ? Math.round((n / total) * 100) : 0,
    };
  });
}

function Barres({ titre, lignes }: { titre: string; lignes: ReturnType<typeof compter> }) {
  return (
    <section className="rounded-2xl border hairline bg-ink-800 p-6">
      <h2 className="text-balance text-sm leading-snug text-bone">{titre}</h2>
      <div className="mt-5 space-y-3">
        {lignes.map((ligne) => (
          <div key={ligne.valeur}>
            <div className="flex items-baseline justify-between gap-4 text-xs">
              <span className="text-bone-dim">{ligne.libelle}</span>
              <span className="shrink-0 font-mono tabular-nums text-bone">
                {ligne.pct}% <span className="text-bone-faint">({ligne.n})</span>
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
              <div className="h-full rounded-full bg-brass/70" style={{ width: `${ligne.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default async function Resultats() {
  const service = createServiceClient();
  const { data, error } = await service
    .from('survey_responses')
    .select('age_bracket, sorties_par_mois, deja_envie, frein, utiliserait, irait_pour_lucky, ville')
    .order('created_at', { ascending: false })
    .limit(5000);

  const lignes: Ligne[] = error || !data ? [] : (data as Ligne[]);
  const total = lignes.length;

  const envie = lignes.filter((l) => l.deja_envie !== 'jamais').length;
  const interesses = lignes.filter((l) => l.utiliserait === 'oui' || l.utiliserait === 'si_monde').length;
  const viendraient = lignes.filter((l) => l.irait_pour_lucky === 'oui').length;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  const villes = Object.entries(
    lignes.reduce<Record<string, number>>((acc, l) => {
      const ville = (l.ville ?? '').trim();
      if (!ville) return acc;
      const cle = ville.charAt(0).toUpperCase() + ville.slice(1).toLowerCase();
      acc[cle] = (acc[cle] ?? 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <Link href="/" className="text-xs text-bone-faint hover:text-bone-dim">
        &larr; lucky-app.io
      </Link>

      <p className="mt-6 font-mono text-xs uppercase tracking-[0.3em] text-brass">
        Résultats en direct
      </p>
      <h1 className="mt-2 text-balance font-display text-3xl italic leading-tight text-bone">
        Ce que répondent les gens qui sortent
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-bone-dim">
        {total === 0
          ? 'Le sondage vient d’ouvrir. Les chiffres apparaîtront ici dès les premières réponses.'
          : `${total} personne${total > 1 ? 's ont' : ' a'} répondu. Chaque réponse est comptée dès qu’elle arrive, sans tri ni filtre.`}
      </p>

      {total > 0 ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { valeur: pct(envie), texte: 'ont déjà eu envie de parler à quelqu’un sans le faire' },
            { valeur: pct(interesses), texte: 'utiliseraient Lucky dans un lieu' },
            { valeur: pct(viendraient), texte: 'choisiraient le bar qui propose Lucky' },
          ].map((tuile) => (
            <div key={tuile.texte} className="rounded-2xl border hairline bg-ink-800 p-5">
              <p className="font-display text-4xl tabular-nums text-brass">{tuile.valeur}%</p>
              <p className="mt-2 text-xs leading-relaxed text-bone-dim">{tuile.texte}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-6 space-y-3">
        <Barres
          titre="Dans un bar, ça t’est déjà arrivé d’avoir envie de parler à quelqu’un sans le faire ?"
          lignes={compter(lignes, 'deja_envie')}
        />
        <Barres titre="Qu’est-ce qui a retenu ceux qui n’ont rien fait ?" lignes={compter(lignes, 'frein')} />
        <Barres titre="Tu utiliserais Lucky ?" lignes={compter(lignes, 'utiliserait')} />
        <Barres
          titre="À choisir entre deux bars équivalents, tu irais dans celui qui propose Lucky ?"
          lignes={compter(lignes, 'irait_pour_lucky')}
        />
        <Barres titre="Qui a répondu" lignes={compter(lignes, 'age_bracket')} />
        <Barres titre="À quelle fréquence ils sortent" lignes={compter(lignes, 'sorties_par_mois')} />
      </div>

      {villes.length > 0 ? (
        <section className="mt-3 rounded-2xl border hairline bg-ink-800 p-6">
          <h2 className="text-sm text-bone">D’où viennent les réponses</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {villes.map(([ville, n]) => (
              <li
                key={ville}
                className="rounded-full border hairline px-3 py-1 text-xs text-bone-dim"
              >
                {ville} <span className="font-mono tabular-nums text-bone-faint">{n}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-10 rounded-2xl border border-brass/30 bg-brass/5 p-6">
        <p className="text-sm leading-relaxed text-bone-dim">
          Vous tenez un bar, un restaurant ou un hôtel et vous voulez voir ce que ça donne chez
          vous ? Les trente premiers jours sont offerts.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/tarifs"
            className="rounded-full bg-brass px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-ink transition hover:bg-brass-bright"
          >
            Voir l’offre
          </Link>
          <Link
            href="/sondage"
            className="rounded-full border border-brass/40 px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-brass transition hover:bg-brass/10"
          >
            Répondre au sondage
          </Link>
        </div>
      </div>

      <p className="mt-8 text-xs leading-relaxed text-bone-faint">
        Sondage déclaratif, auto-administré, sans échantillon représentatif : il mesure l’intention
        de personnes qui ont accepté d’y répondre, pas la population française. Les commentaires
        libres ne sont pas publiés.
      </p>
    </main>
  );
}
