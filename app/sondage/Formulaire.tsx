'use client';

import { useState } from 'react';

/**
 * Le sondage lui-même.
 *
 * Tout tient sur un écran qu'on fait défiler : pas d'étapes, pas de barre de
 * progression. Un sondage découpé en six pages perd la moitié des gens au
 * troisième écran, et ici chaque réponse perdue est un argument en moins à
 * montrer aux gérants.
 *
 * Six questions obligatoires, trois facultatives. On ne demande ni le nom, ni
 * le téléphone, et l'e-mail reste optionnel : plus on demande, moins on reçoit.
 */

type Choix = { valeur: string; libelle: string };

const QUESTIONS: {
  champ: string;
  titre: string;
  aide?: string;
  choix: Choix[];
  obligatoire: boolean;
}[] = [
  {
    champ: 'age_bracket',
    titre: 'Tu as quel âge ?',
    obligatoire: true,
    choix: [
      { valeur: '-18', libelle: 'Moins de 18 ans' },
      { valeur: '18-24', libelle: '18 à 24 ans' },
      { valeur: '25-34', libelle: '25 à 34 ans' },
      { valeur: '35-44', libelle: '35 à 44 ans' },
      { valeur: '45+', libelle: '45 ans et plus' },
    ],
  },
  {
    champ: 'sorties_par_mois',
    titre: 'Tu sors combien de fois par mois dans un bar ou un restaurant ?',
    obligatoire: true,
    choix: [
      { valeur: '0-1', libelle: 'Une fois ou jamais' },
      { valeur: '2-4', libelle: 'Deux à quatre fois' },
      { valeur: '5-8', libelle: 'Cinq à huit fois' },
      { valeur: '9+', libelle: 'Plus de huit fois' },
    ],
  },
  {
    champ: 'deja_envie',
    titre: 'Dans un bar, ça t’est déjà arrivé d’avoir envie de parler à quelqu’un sans le faire ?',
    obligatoire: true,
    choix: [
      { valeur: 'souvent', libelle: 'Oui, souvent' },
      { valeur: 'parfois', libelle: 'Oui, une fois ou deux' },
      { valeur: 'jamais', libelle: 'Non, jamais' },
    ],
  },
  {
    champ: 'frein',
    titre: 'Qu’est-ce qui t’a retenu ?',
    aide: 'Si ça ne t’est jamais arrivé, passe à la suite.',
    obligatoire: false,
    choix: [
      { valeur: 'dispo', libelle: 'Je ne savais pas si la personne était ouverte à ça' },
      { valeur: 'refus', libelle: 'La peur de me prendre un râteau devant tout le monde' },
      { valeur: 'moment', libelle: 'Jamais le bon moment pour y aller' },
      { valeur: 'amis', libelle: 'J’étais avec des amis, je ne me voyais pas les planter' },
      { valeur: 'aucun', libelle: 'Rien, j’y vais sans problème' },
    ],
  },
  {
    champ: 'utiliserait',
    titre: 'Tu l’utiliserais ?',
    obligatoire: true,
    choix: [
      { valeur: 'oui', libelle: 'Oui, dès ce soir' },
      { valeur: 'si_monde', libelle: 'Oui, à condition qu’il y ait déjà du monde dessus' },
      { valeur: 'peut_etre', libelle: 'Peut-être, à voir' },
      { valeur: 'non', libelle: 'Non, ce n’est pas pour moi' },
    ],
  },
  {
    champ: 'irait_pour_lucky',
    titre: 'À choisir entre deux bars équivalents, tu irais dans celui qui propose Lucky ?',
    obligatoire: true,
    choix: [
      { valeur: 'oui', libelle: 'Oui' },
      { valeur: 'peut_etre', libelle: 'Peut-être' },
      { valeur: 'non', libelle: 'Non, ça ne changerait rien' },
    ],
  },
];

export default function Formulaire({ source }: { source?: string }) {
  const [reponses, setReponses] = useState<Record<string, string>>({});
  const [ville, setVille] = useState('');
  const [commentaire, setCommentaire] = useState('');
  const [email, setEmail] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoye, setEnvoye] = useState(false);
  const [copie, setCopie] = useState(false);

  const manquantes = QUESTIONS.filter((q) => q.obligatoire && !reponses[q.champ]);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (manquantes.length > 0) {
      setErreur('Il reste une question sans réponse.');
      document.getElementById(`q-${manquantes[0].champ}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setEnvoi(true);
    try {
      const reponse = await fetch('/api/sondage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...reponses, ville, commentaire, email, source }),
      });
      const corps = await reponse.json().catch(() => ({}));
      if (!reponse.ok) throw new Error(corps.error ?? "L'enregistrement a échoué.");
      setEnvoye(true);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "L'enregistrement a échoué.");
    } finally {
      setEnvoi(false);
    }
  }

  if (envoye) {
    return (
      <div className="mt-10 rounded-2xl border hairline bg-ink-800 p-8 text-center">
        <p className="font-display text-2xl italic text-bone">C’est enregistré.</p>
        <p className="mt-3 text-sm leading-relaxed text-bone-dim">
          Merci. Chaque réponse sert à convaincre un patron de bar que ses clients ont envie de ça.
        </p>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText('https://lucky-app.io/sondage');
              setCopie(true);
            } catch {
              setCopie(false);
            }
          }}
          className="mt-6 rounded-full border border-brass/40 px-5 py-2 text-xs uppercase tracking-[0.2em] text-brass transition hover:bg-brass/10"
        >
          {copie ? 'Lien copié' : 'Copier le lien pour un ami'}
        </button>
        <p className="mt-4 font-mono text-xs text-bone-faint">lucky-app.io/sondage</p>
      </div>
    );
  }

  return (
    <form onSubmit={envoyer} className="mt-10 space-y-10">
      {QUESTIONS.map((question, index) => (
        <fieldset key={question.champ} id={`q-${question.champ}`}>
          <legend className="flex gap-3">
            <span className="mt-1 font-mono text-xs text-brass">{String(index + 1).padStart(2, '0')}</span>
            <span>
              <span className="block text-balance text-base leading-snug text-bone">{question.titre}</span>
              {question.aide ? (
                <span className="mt-1 block text-xs text-bone-faint">{question.aide}</span>
              ) : null}
            </span>
          </legend>

          {/* L'explication du service arrive juste avant la question qui la
              nécessite, pas en haut de page : poser le problème d'abord évite
              que la réponse soit polie plutôt que sincère. */}
          {question.champ === 'utiliserait' ? (
            <p className="ml-9 mt-3 rounded-xl border hairline bg-ink-700/60 p-4 text-sm leading-relaxed text-bone-dim">
              Lucky, c’est un QR code sur la table. Tu le scannes, tu vois qui est présent dans le
              lieu à cet instant et qui est ouvert à la discussion. Si l’intérêt est réciproque, un
              message s’ouvre. Rien n’est public, personne n’est notifié d’un refus, et tout
              disparaît quand tu quittes le lieu.
            </p>
          ) : null}

          <div className="ml-9 mt-4 space-y-2">
            {question.choix.map((choix) => {
              const actif = reponses[question.champ] === choix.valeur;
              return (
                <label
                  key={choix.valeur}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                    actif
                      ? 'border-brass/60 bg-brass/10 text-bone'
                      : 'hairline bg-ink-800 text-bone-dim hover:border-white/20'
                  }`}
                >
                  <input
                    type="radio"
                    name={question.champ}
                    value={choix.valeur}
                    checked={actif}
                    onChange={() => setReponses((r) => ({ ...r, [question.champ]: choix.valeur }))}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={`h-3 w-3 shrink-0 rounded-full border ${
                      actif ? 'border-brass bg-brass' : 'border-white/25'
                    }`}
                  />
                  {choix.libelle}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="space-y-4 border-t hairline pt-8">
        <div>
          <label htmlFor="ville" className="block text-sm text-bone">
            Tu sors dans quelle ville ?
          </label>
          <input
            id="ville"
            value={ville}
            onChange={(e) => setVille(e.target.value)}
            maxLength={80}
            placeholder="Paris, Lyon, Bordeaux…"
            className="mt-2 w-full rounded-xl border hairline bg-ink-800 px-4 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass/50 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="commentaire" className="block text-sm text-bone">
            Quelque chose à ajouter ?
          </label>
          <textarea
            id="commentaire"
            value={commentaire}
            onChange={(e) => setCommentaire(e.target.value)}
            maxLength={500}
            rows={3}
            className="mt-2 w-full rounded-xl border hairline bg-ink-800 px-4 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass/50 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm text-bone">
            Ton e-mail, si tu veux être prévenu quand Lucky arrive près de chez toi
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={160}
            placeholder="facultatif"
            className="mt-2 w-full rounded-xl border hairline bg-ink-800 px-4 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass/50 focus:outline-none"
          />
          <p className="mt-2 text-xs text-bone-faint">
            Pas de newsletter, pas de revente. Un seul message le jour où un lieu de ta ville s’y met.
          </p>
        </div>
      </div>

      {erreur ? <p className="text-sm text-red-300">{erreur}</p> : null}

      <button
        type="submit"
        disabled={envoi}
        className="w-full rounded-full bg-brass px-6 py-4 text-sm font-medium uppercase tracking-[0.2em] text-ink transition hover:bg-brass-bright disabled:opacity-50"
      >
        {envoi ? 'Envoi…' : 'Envoyer mes réponses'}
      </button>
      <p className="text-center text-xs text-bone-faint">
        {Object.keys(reponses).length} question{Object.keys(reponses).length > 1 ? 's' : ''} sur{' '}
        {QUESTIONS.length} répondue{Object.keys(reponses).length > 1 ? 's' : ''}
      </p>
    </form>
  );
}
