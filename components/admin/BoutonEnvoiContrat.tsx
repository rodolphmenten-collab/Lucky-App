'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

/**
 * « Envoyer le contrat » depuis la fiche, sans passer par l'aperçu.
 *
 * L'envoi vivait seulement au-dessus de l'aperçu, et on le cherchait : on
 * cliquait « Générer le contrat », on lisait le document, on revenait à la
 * fiche en croyant l'avoir envoyé. Le geste est donc aussi ici, là où se
 * décide la suite commerciale.
 *
 * Le bouton reste volontairement secondaire par rapport à « Générer le
 * contrat » : relire avant d'envoyer est le bon ordre, et la confirmation
 * rappelle à qui part le document.
 */
export function BoutonEnvoiContrat({
  crmId,
  emailContact,
  signeLe,
}: {
  crmId: string;
  emailContact: string | null;
  signeLe: string | null;
}) {
  const router = useRouter();
  const [etat, setEtat] = useState<'repos' | 'envoi'>('repos');
  const [message, setMessage] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  async function envoyer() {
    if (!emailContact) return;
    const question = signeLe
      ? `Envoyer le contrat à ${emailContact} pour signature ?\n\n` +
        `Le contrat signé le ${new Date(signeLe).toLocaleDateString('fr-FR')} sera archivé : ` +
        `son PDF signé reste consultable ici, et le remplacement est inscrit au journal.`
      : `Envoyer le contrat à ${emailContact} pour signature ?`;
    if (!confirm(question)) return;

    setEtat('envoi');
    setErreur(null);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/contrat/envoyer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: crmId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "L'envoi a échoué.");
        return;
      }
      setMessage(`Parti à ${emailContact}.`);
      router.refresh();
    } catch {
      setErreur("L'envoi a échoué : le serveur n'a pas répondu. Le contrat n'est pas parti.");
    } finally {
      setEtat('repos');
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={envoyer}
        disabled={!emailContact || etat === 'envoi'}
        title={emailContact ? undefined : "Pas d'adresse e-mail de contact sur la fiche."}
        className="min-h-[48px] rounded-full bg-brass px-6 text-sm font-medium text-ink hover:bg-brass-bright disabled:cursor-not-allowed disabled:bg-brass/25 disabled:text-bone-faint"
      >
        {etat === 'envoi' ? 'Envoi…' : 'Envoyer le contrat'}
      </button>
      {message && <p className="text-xs text-emerald-300">{message}</p>}
      {erreur && <p className="text-xs text-red-400">{erreur}</p>}
    </div>
  );
}
