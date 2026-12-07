'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/components/LanguageProvider';
import { ConsumerLanguageSwitcher } from '@/components/ConsumerLanguageSwitcher';
import { LocationPermissionHelp, detecterPlateforme, type PlateformeAide } from '@/components/LocationPermissionHelp';

export function JoinRoom({
  venueId,
  venueSlug,
  venueName,
  needsAuth,
  termsAcceptedAt,
}: {
  venueId: string;
  venueSlug: string;
  venueName: string;
  needsAuth: boolean;
  termsAcceptedAt: string | null;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [state, setState] = useState<'idle' | 'locating' | 'error' | 'out_of_range'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [termsChecked, setTermsChecked] = useState(Boolean(termsAcceptedAt));
  const [showLocationHelp, setShowLocationHelp] = useState(false);
  const [knownDenied, setKnownDenied] = useState(false);
  const [distance, setDistance] = useState<number | null>(null);

  useEffect(() => {
    if (!('permissions' in navigator)) return;
    (navigator as any).permissions
      ?.query({ name: 'geolocation' })
      .then((status: PermissionStatus) => {
        setKnownDenied(status.state === 'denied');
        status.onchange = () => setKnownDenied(status.state === 'denied');
      })
      .catch(() => {});
  }, []);

  function attemptCheckin(position: GeolocationPosition) {
    fetch('/api/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venueId,
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setState('error');
          setErrorMsg(data.error ?? t.join.genericError);
          return;
        }
        if (!data.withinRadius) {
          setDistance(typeof data.distance === 'number' ? data.distance : null);
          setState('out_of_range');
          return;
        }
        router.refresh();
      })
      .catch(() => {
        setState('error');
        setErrorMsg(t.join.genericError);
      });
  }

  function requestLocation() {
    setState('locating');
    setShowLocationHelp(false);

    navigator.geolocation.getCurrentPosition(
      attemptCheckin,
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setState('idle');
          setKnownDenied(true);
          setShowLocationHelp(true);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          attemptCheckin,
          () => {
            setState('error');
            setErrorMsg(t.join.needsLocation);
          },
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 20000 }
    );
  }

  function handleJoin() {
    if (!termsChecked) {
      setErrorMsg(t.join.termsRequired);
      return;
    }
    setErrorMsg('');

    if (needsAuth) {
      router.push(`/onboarding?next=/venue/${venueSlug}`);
      return;
    }

    if (!('geolocation' in navigator)) {
      setState('error');
      setErrorMsg(t.join.noGeoSupport);
      return;
    }

    if (!termsAcceptedAt) {
      fetch('/api/accept-terms', { method: 'POST' });
    }

    if (knownDenied) {
      setShowLocationHelp(true);
      return;
    }

    requestLocation();
  }

  // La plateforme n'est lisible que dans le navigateur : au premier rendu
  // serveur on ne sait rien, et annoncer le mauvais bouton serait pire que
  // de n'en annoncer aucun.
  const [plateforme, setPlateforme] = useState<PlateformeAide>('desktop');
  const [lienCopie, setLienCopie] = useState(false);
  useEffect(() => {
    setPlateforme(detecterPlateforme(navigator.userAgent));
  }, []);

  async function copierLien() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLienCopie(true);
    } catch {
      setLienCopie(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm text-center">
      <div className="mb-6 flex justify-center">
        <ConsumerLanguageSwitcher />
      </div>
      <p className="font-display text-2xl italic text-bone">{t.join.title}</p>
      <p className="mt-3 text-sm text-bone-dim" translate="no">{t.join.subtitle(venueName)}</p>

      {!termsAcceptedAt && (
        <label className="mt-6 flex items-start gap-2.5 text-left text-xs text-bone-dim">
          <input
            type="checkbox"
            checked={termsChecked}
            onChange={(e) => {
              setTermsChecked(e.target.checked);
              if (e.target.checked) setErrorMsg('');
            }}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/30 bg-transparent accent-brass"
          />
          <span>
            {/* La politique de confidentialite manquait ici. C'est pourtant elle
                qui dit qui traite les donnees et comment : sans son lien au
                moment ou la personne coche, le consentement n'est pas eclaire. */}
            {t.join.termsPrefix}{' '}
            <Link href="/legal/utilisateurs" target="_blank" className="underline hover:text-brass">
              {t.join.termsLink}
            </Link>{' '}
            {t.join.termsAnd}{' '}
            <Link href="/legal/confidentialite" target="_blank" className="underline hover:text-brass">
              {t.join.privacyLink}
            </Link>
          </span>
        </label>
      )}

      {/* La fenetre du telephone est le vrai moment de bascule : elle surgit
          sans prevenir et beaucoup refusent par reflexe. Premiere soiree au
          Cherine, c'est ce qui a bloque le plus de monde. On l'annonce donc
          AVANT le bouton, en grand, en nommant le bouton exact a toucher, et
          le texte change selon le telephone et le navigateur. */}
      {state !== 'locating' && (
        <div className="mt-6 rounded-2xl border border-brass/50 bg-brass/[0.07] px-5 py-4 text-left">
          <p className="text-base font-medium leading-snug text-bone">{t.join.promptFort[plateforme]}</p>
          <p className="mt-2 text-xs leading-relaxed text-bone-dim">{t.join.promptPourquoi}</p>
          {plateforme === 'inApp' && (
            <button
              type="button"
              onClick={copierLien}
              className="mt-3 w-full rounded-full border border-brass/50 px-4 py-2.5 text-sm text-brass"
            >
              {lienCopie ? t.join.lienCopie : t.join.copierLien}
            </button>
          )}
        </div>
      )}

      <Button onClick={handleJoin} disabled={state === 'locating'} className="mt-4 w-full">
        {state === 'locating' ? t.join.confirming : t.join.cta}
      </Button>

      {state === 'out_of_range' && (
        <div className="mt-4 space-y-1">
          <p className="text-xs text-brass" translate="no">{t.join.outOfRange(venueName)}</p>
          {distance !== null && (
            <p className="text-[11px] text-bone-faint">{t.join.outOfRangeDistance(distance)}</p>
          )}
        </div>
      )}
      {errorMsg && <p className="mt-4 text-xs text-red-400">{errorMsg}</p>}

      {showLocationHelp && (
        <LocationPermissionHelp onDismiss={() => setShowLocationHelp(false)} />
      )}

      {/* Mention discrete, au pied de l'ecran de consentement et nulle part
          ailleurs dans le parcours. Elle ne vend pas la plateforme : elle dit
          qui traite les donnees, ce que le RGPD exige de toute facon, et evite
          qu'un e-mail venu d'ailleurs surprenne la personne. */}
      <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.2em] text-bone-faint">
        {t.join.poweredBy}
      </p>
    </div>
  );
}
