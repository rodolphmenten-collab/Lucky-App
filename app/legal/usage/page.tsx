import Link from 'next/link';

export const metadata = { title: 'Politique d\'usage acceptable | Lucky' };

/**
 * Politique d'usage acceptable (Acceptable Use Policy).
 *
 * Ces règles figurent déjà, en substance, à l'article 4 des CGU. Elles sont
 * reprises ici dans un document autonome parce que c'est ce que demandent les
 * partenaires de paiement et les réseaux de cartes : une page identifiable,
 * accessible sans compte, qui dit ce qui est interdit et ce qu'il advient de
 * celui qui enfreint la règle.
 */
export default function PolitiqueUsage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Link href="/" className="text-xs text-bone-faint hover:text-bone-dim">
        &larr; Retour à l'accueil
      </Link>
      <p className="mt-6 font-mono text-xs uppercase tracking-[0.3em] text-brass">Règles d'usage</p>
      <h1 className="mt-2 font-display text-3xl italic text-bone">Politique d'usage acceptable</h1>
      <p className="mt-3 text-xs text-bone-faint">
        Dernière mise à jour : 14/12/2026 ·{' '}
        <Link href="/legal/acceptable-use" className="text-brass underline">
          English version
        </Link>
      </p>

      <div className="prose-legal mt-10 space-y-8 text-sm leading-relaxed text-bone-dim">
        <section>
          <p>
            Lucky met en relation des personnes présentes au même moment dans un même établissement. Ce
            service ne fonctionne que si chacun s'y sent en sécurité. Les règles qui suivent s'appliquent à
            tout utilisateur, sans exception, et complètent les{' '}
            <Link href="/legal/utilisateurs" className="text-brass underline">
              Conditions Générales d'Utilisation
            </Link>
            . Elles sont éditées par LUCKY, SAS au capital de 200 euros, RCS de Paris 132 148 941, 8 bis rue
            Abel, 75012 Paris.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">1. Qui peut utiliser Lucky</h2>
          <p className="mt-2">
            Le Service est réservé aux personnes majeures, âgées de 18 ans révolus. Chaque utilisateur
            certifie son âge lors de la création de son profil. Tout compte dont nous avons des raisons
            sérieuses de penser qu'il appartient à un mineur est suspendu immédiatement, sans préavis, et
            ses données sont supprimées.
          </p>
          <p className="mt-2">
            Le profil doit représenter une personne réelle, être à son nom, et porter une photographie
            récente et fidèle d'elle-même. Un seul profil par personne.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">2. Aucun usage illicite</h2>
          <p className="mt-2">
            Le Service ne doit en aucun cas être utilisé pour commettre, préparer, tenter, faciliter,
            financer, dissimuler ou encourager une infraction, ni à aucune autre fin illicite au regard
            du droit applicable. Cette règle s&rsquo;applique à l&rsquo;ensemble du Service, quelles que
            soient les circonstances, et vaut indépendamment des interdictions particulières énumérées
            ci-après, qui ne la limitent pas.
          </p>
          <p className="mt-2">
            Tout usage illicite entraîne la suspension immédiate du compte concerné et, lorsque la loi
            l&rsquo;exige ou que la gravité des faits le justifie, un signalement aux autorités
            compétentes.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">3. Escroqueries et fraudes</h2>
          <p className="mt-2">
            Les escroqueries et les fraudes sont strictement interdites sur Lucky. Il est interdit
            d&rsquo;utiliser le Service pour tromper une autre personne, pour lui soutirer de
            l&rsquo;argent, des biens, des cryptoactifs, des données personnelles ou des identifiants, ou
            pour obtenir d&rsquo;elle un avantage quelconque par la ruse, le mensonge ou la dissimulation.
          </p>
          <p className="mt-2">Sont notamment interdits :</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>
              l&rsquo;hameçonnage (phishing), et toute tentative d&rsquo;obtenir un mot de passe, un code
              de connexion, un numéro de carte bancaire, un RIB ou une pièce d&rsquo;identité, y compris
              en se faisant passer pour Lucky, pour un établissement partenaire ou pour une banque ;
            </li>
            <li>
              les escroqueries sentimentales, qui consistent à nouer une relation de confiance pour
              demander ensuite de l&rsquo;argent, une aide financière ou un prêt ;
            </li>
            <li>
              les fausses offres d&rsquo;investissement, les placements en cryptoactifs, les chaînes de
              Ponzi, les systèmes pyramidaux et toute sollicitation financière présentée comme une
              opportunité ;
            </li>
            <li>
              la vente de biens ou de services qui n&rsquo;existent pas, qui ne seront pas livrés ou qui
              ne correspondent pas à ce qui est annoncé ;
            </li>
            <li>
              l&rsquo;usurpation de l&rsquo;identité d&rsquo;une personne, d&rsquo;une entreprise ou
              d&rsquo;une institution dans le but de tromper ;
            </li>
            <li>
              l&rsquo;envoi de liens, de fichiers ou de codes destinés à tromper, à collecter des données
              ou à prendre le contrôle d&rsquo;un compte ou d&rsquo;un appareil.
            </li>
          </ul>
          <p className="mt-2">
            Cette interdiction vaut quel que soit l&rsquo;endroit où la fraude se poursuit. Une prise de
            contact sur Lucky suivie d&rsquo;une escroquerie menée par messagerie, par téléphone, par
            courriel ou sur tout autre service — fraude hors plateforme — constitue un manquement à la
            présente politique au même titre qu&rsquo;une fraude commise dans l&rsquo;application.
          </p>
          <p className="mt-2">
            Aucune transaction entre utilisateurs n&rsquo;existe sur Lucky : le Service ne comporte aucun
            moyen de paiement entre personnes, et Lucky ne vous demandera jamais vos coordonnées
            bancaires ni votre mot de passe. Tout compte pour lequel nous avons des raisons sérieuses de
            penser qu&rsquo;il sert à escroquer ou à frauder est suspendu ou supprimé immédiatement, sans
            préavis, et signalé aux autorités compétentes.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">4. Ce qui est interdit</h2>
          <p className="mt-2">Il est interdit, sur Lucky :</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>
              d&rsquo;utiliser le Service pour commettre, préparer, faciliter ou encourager une
              infraction, ou à toute autre fin illicite au regard du droit applicable ;
            </li>
            <li>
              d&rsquo;utiliser le Service à des fins de traite des êtres humains, y compris l&rsquo;exploitation
              sexuelle, ou pour aider, encourager, faciliter ou favoriser de tels agissements ou toute
              forme d&rsquo;abus ;
            </li>
            <li>
              d&rsquo;utiliser le Service pour l&rsquo;exploitation ou les abus sexuels concernant des
              enfants (CSEA), sous quelque forme que ce soit, y compris la production, la sollicitation, la
              détention, la diffusion ou la promotion de contenus pédocriminels (CSAM), ainsi que toute
              tentative d&rsquo;entrer en contact avec un mineur à des fins sexuelles ;
            </li>
            <li>
              de commettre, préparer, faciliter, menacer de commettre ou glorifier des violences sexuelles —
              viol, agression sexuelle, ou tout acte sexuel imposé sans consentement libre et éclairé ;
            </li>
            <li>
              de créer, demander, partager ou menacer de partager des images ou des vidéos intimes d&rsquo;une
              personne sans son consentement, y compris des contenus générés ou modifiés par ordinateur
              (hypertrucages) ;
            </li>
            <li>de harceler, menacer, injurier, intimider ou importuner une autre personne ;</li>
            <li>
              d'insister auprès de quelqu'un qui ne répond pas, ou de reprendre contact après un blocage ;
            </li>
            <li>
              de publier ou d'envoyer un contenu sexuel, pornographique, violent, haineux, discriminatoire
              ou diffamatoire ;
            </li>
            <li>
              de solliciter ou de proposer des services sexuels, rémunérés ou non — Lucky n'est pas un
              service de rencontre à caractère sexuel et ne le deviendra pas ;
            </li>
            <li>
              d'usurper l'identité d'un tiers, de créer un faux profil, ou d'utiliser la photographie de
              quelqu'un d'autre ;
            </li>
            <li>
              d'utiliser le Service à des fins commerciales, publicitaires, de démarchage, de collecte de
              données ou de promotion d'un autre service ;
            </li>
            <li>
              de se livrer à une escroquerie ou à une fraude, de demander de l'argent, de proposer un
              investissement, ou de solliciter des coordonnées bancaires — aucune transaction entre
              utilisateurs n'existe sur Lucky ;
            </li>
            <li>
              de contourner la vérification de présence, d'automatiser l'accès au Service, ou d'en extraire
              les données ;
            </li>
            <li>
              de diffuser hors de l'application le contenu d'une conversation privée, la photographie ou les
              informations d'une autre personne sans son accord.
            </li>
          </ul>
        </section>

        <section>
          <div className="rounded-xl border border-brass/40 bg-brass/5 p-4">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass">Tolérance zéro</p>
            <p className="mt-3 text-bone">
              <strong className="text-bone">Lucky ne peut en aucun cas être utilisé :</strong>
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-bone">
              <li>
                à des fins de traite des êtres humains, y compris l&rsquo;exploitation sexuelle, ni pour
                aider, encourager ou favoriser un abus ;
              </li>
              <li>
                pour l&rsquo;exploitation ou les abus sexuels concernant des enfants (Child Sexual
                Exploitation and Abuse, CSEA), sous quelque forme que ce soit, y compris la production, la
                sollicitation, la détention, la diffusion ou la promotion de contenus pédocriminels (Child
                Sexual Abuse Material, CSAM), ainsi que toute tentative d&rsquo;entrer en contact avec un
                mineur à des fins sexuelles ;
              </li>
              <li>
                pour commettre, préparer, faciliter, menacer de commettre ou glorifier des violences
                sexuelles — viol, agression sexuelle, ou tout acte sexuel imposé sans consentement libre et
                éclairé ;
              </li>
              <li>
                pour créer, demander, partager ou menacer de partager des images ou des vidéos intimes
                d&rsquo;une personne sans son consentement, y compris des contenus générés ou modifiés par
                ordinateur (hypertrucages).
              </li>
            </ul>
            <p className="mt-3 text-bone">
              Tout compte pour lequel nous avons des raisons sérieuses de penser qu&rsquo;il sert à de telles
              fins est supprimé immédiatement, sans préavis, et signalé aux autorités compétentes — en
              France, la plateforme PHAROS du ministère de l&rsquo;Intérieur.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">5. Ce que nous avons mis en place</h2>
          <p className="mt-2">
            <strong className="text-bone">La présence est vérifiée.</strong> On ne voit que des personnes
            confirmées présentes dans le même établissement au même moment, par signal de localisation
            revérifié au fil de la soirée. Quand quelqu'un s'en va, il disparaît de la salle.
          </p>
          <p className="mt-2">
            <strong className="text-bone">Un seul message tant que l'autre n'a pas répondu.</strong> N'importe
            qui peut écrire le premier, mais personne ne peut enchaîner les messages auprès d'une personne qui
            ne lui répond pas. Cette limite est appliquée par nos serveurs, et non par l'application seule.
          </p>
          <p className="mt-2">
            <strong className="text-bone">Blocage et signalement en un geste.</strong> Depuis une conversation
            ou un profil, chacun peut bloquer une personne — elle disparaît alors de sa salle et ne peut plus
            le joindre — ou la signaler à notre équipe.
          </p>
          <p className="mt-2">
            <strong className="text-bone">Les conversations sont privées.</strong> L'établissement partenaire
            n'y a aucun accès : techniquement, il ne peut pas lire les messages échangés chez lui.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">6. Signaler un comportement</h2>
          <p className="mt-2">
            Tout signalement est examiné par notre équipe. Écrivez à{' '}
            <a href="mailto:signalement@lucky-app.io" className="text-brass underline">
              signalement@lucky-app.io
            </a>{' '}
            si vous préférez nous écrire directement, en précisant le lieu, le moment et, si vous le pouvez,
            une capture d'écran.
          </p>
          <p className="mt-2">
            En cas de danger immédiat, prévenez d'abord le personnel de l'établissement ou composez le 17
            (police) ou le 112 (urgences européennes). Nous traitons des comptes, pas des urgences.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">7. Ce que nous faisons en cas de manquement</h2>
          <p className="mt-2">
            Selon la gravité des faits et leur éventuelle répétition, nous pouvons adresser un avertissement,
            restreindre l'accès au Service, suspendre le compte, ou le supprimer définitivement.
          </p>
          <p className="mt-2">
            Un contenu sexuel non sollicité, une sollicitation de nature sexuelle, un harcèlement caractérisé,
            une menace, l'usurpation d'identité ou tout élément laissant penser que l'utilisateur est mineur
            entraînent la suppression immédiate du compte, sans avertissement préalable.
          </p>
          <p className="mt-2">
            Deux manquements ne suivent pas ce chemin et sont traités par le serveur avant toute
            revue humaine&nbsp;: le signalement d&rsquo;une photo montrant un mineur dans un contexte
            sexuel, et celui d&rsquo;une image intime diffusée sans le consentement de la personne.
            Dans ces deux cas, le compte est suspendu et la photo cesse d&rsquo;être visible à
            l&rsquo;instant du signalement, l&rsquo;image est conservée douze mois comme élément de
            preuve, et le dossier est examiné en priorité.
          </p>

          <div className="mt-4 overflow-hidden rounded-xl border hairline">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 text-bone-faint">
                <tr>
                  <th className="px-3 py-2 font-normal">Manquement</th>
                  <th className="px-3 py-2 font-normal">Ce que nous faisons</th>
                  <th className="px-3 py-2 font-normal">Autorités</th>
                </tr>
              </thead>
              <tbody className="text-bone-dim">
                <tr className="border-t hairline">
                  <td className="px-3 py-2 align-top">
                    Exploitation ou abus sexuels concernant des enfants (CSEA, CSAM)
                  </td>
                  <td className="px-3 py-2 align-top">
                    Retrait immédiat du contenu et suspension immédiate du compte, puis suppression
                    définitive après confirmation
                  </td>
                  <td className="px-3 py-2 align-top text-bone">Signalement systématique</td>
                </tr>
                <tr className="border-t hairline">
                  <td className="px-3 py-2 align-top">
                    Image intime diffusée sans consentement
                  </td>
                  <td className="px-3 py-2 align-top">
                    Retrait immédiat du contenu et suspension immédiate du compte, puis suppression
                    définitive après confirmation
                  </td>
                  <td className="px-3 py-2 align-top text-bone">Signalement systématique</td>
                </tr>
                <tr className="border-t hairline">
                  <td className="px-3 py-2 align-top">
                    Violences sexuelles, traite des êtres humains
                  </td>
                  <td className="px-3 py-2 align-top">
                    Suppression définitive du compte, sans préavis
                  </td>
                  <td className="px-3 py-2 align-top text-bone">Signalement systématique</td>
                </tr>
                <tr className="border-t hairline">
                  <td className="px-3 py-2 align-top">
                    Harcèlement, menaces, contenu sexuel non sollicité, usurpation d&rsquo;identité,
                    compte appartenant à un mineur
                  </td>
                  <td className="px-3 py-2 align-top">
                    Suppression immédiate du compte, sans avertissement préalable
                  </td>
                  <td className="px-3 py-2 align-top">
                    Saisine lorsque les faits sont susceptibles de constituer une infraction
                  </td>
                </tr>
                <tr className="border-t hairline">
                  <td className="px-3 py-2 align-top">Autres manquements aux présentes règles</td>
                  <td className="px-3 py-2 align-top">
                    Avertissement, restriction d&rsquo;accès, suspension ou suppression selon la
                    gravité et la répétition
                  </td>
                  <td className="px-3 py-2 align-top">
                    Saisine lorsque les faits sont susceptibles de constituer une infraction
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-4">
            « Signalement systématique » signifie que nous transmettons le dossier aux autorités
            compétentes dès confirmation du contenu, sans que la victime ait à le demander — en
            France, la plateforme PHAROS du ministère de l&rsquo;Intérieur. Nous conservons les
            éléments utiles et la trace de cette transmission. Les demandes émanant des autorités
            sont traitées selon la procédure décrite dans nos{' '}
            <Link href="/legal/autorites" className="text-brass underline">
              modalités de réponse aux autorités
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-bone">8. Contester une décision</h2>
          <p className="mt-2">
            Si votre compte a été suspendu ou supprimé et que vous estimez cette décision injustifiée,
            écrivez à{' '}
            <a href="mailto:hello@lucky-app.io" className="text-brass underline">
              hello@lucky-app.io
            </a>
            . Nous réexaminons le dossier et répondons sous trente (30) jours.
          </p>
        </section>
      </div>
    </main>
  );
}
