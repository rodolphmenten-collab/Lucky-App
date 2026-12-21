import Link from 'next/link';
import Formulaire from './Formulaire';

export const metadata = {
  title: 'Le sondage Lucky | Lucky',
  description:
    'Six questions sur ce qui se passe vraiment quand on sort. Les réponses servent à montrer aux bars et aux restaurants que leurs clients ont envie de se rencontrer sur place.',
};

export const dynamic = 'force-dynamic';

/**
 * Le sondage public.
 *
 * Il sert deux choses à la fois : valider que l'envie existe, et fabriquer le
 * chiffre qu'on pose sur la table d'un gérant. D'où l'ordre des questions —
 * le problème d'abord, le service ensuite — et la page de résultats publique
 * qui va avec : un lieu ne croit pas un fondateur, il croit un pourcentage
 * qu'il peut aller vérifier lui-même.
 */
export default function Sondage({ searchParams }: { searchParams: { s?: string } }) {
  const source = typeof searchParams.s === 'string' ? searchParams.s.slice(0, 40) : undefined;

  return (
    <main className="mx-auto max-w-2xl px-6 py-14">
      <Link href="/" className="text-xs text-bone-faint hover:text-bone-dim">
        &larr; lucky-app.io
      </Link>

      <p className="mt-6 font-mono text-xs uppercase tracking-[0.3em] text-brass">Sondage</p>
      <h1 className="mt-2 text-balance font-display text-3xl italic leading-tight text-bone">
        Est-ce qu’on a encore envie de se rencontrer là où on sort ?
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-bone-dim">
        Six questions, deux minutes, aucun compte à créer. On construit un service qui permet de
        savoir qui est présent dans un bar et ouvert à la discussion. Avant d’aller plus loin, on
        préfère savoir si ça intéresse quelqu’un.
      </p>
      <p className="mt-3 text-sm leading-relaxed text-bone-dim">
        Les résultats sont publics et mis à jour en direct :{' '}
        <Link href="/sondage/resultats" className="text-brass underline underline-offset-4">
          voir où ça en est
        </Link>
        .
      </p>

      <Formulaire source={source} />

      <p className="mt-12 border-t hairline pt-6 text-xs leading-relaxed text-bone-faint">
        Les réponses sont anonymes. On ne stocke ni nom, ni téléphone, ni adresse IP. L’e-mail est
        facultatif et ne sert qu’à prévenir d’une ouverture près de chez vous. Questions :{' '}
        <a href="mailto:contact@lucky-app.io" className="underline underline-offset-4">
          contact@lucky-app.io
        </a>
        .
      </p>
    </main>
  );
}
