'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { ensureUploadableImage } from '@/lib/imageUpload';
import { useLanguage } from '@/components/LanguageProvider';
import { ConsumerLanguageSwitcher } from '@/components/ConsumerLanguageSwitcher';
import { Button } from '@/components/ui/Button';
import { INTENTION_META } from '@/lib/intentions';
import { INTEREST_KEYS, INTEREST_LABELS, type InterestKey } from '@/lib/interests';
import type { Intention, Profile } from '@/lib/types';

const ALL_INTENTIONS: Intention[] = ['dating', 'business', 'social', 'friends', 'looking'];

export function OnboardingForm({
  userId,
  existingProfile,
  next,
}: {
  userId: string | null;
  existingProfile?: Profile;
  next?: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const isEdit = Boolean(existingProfile);
  const { t, lang } = useLanguage();

  // 'profile' collects the details; 'verify' only appears for someone who wasn't
  // already signed in, right at the end, so they've invested effort before being
  // asked for their email.
  const [step, setStep] = useState<'profile' | 'verify'>('profile');

  const [firstName, setFirstName] = useState(existingProfile?.first_name ?? '');
  const [age, setAge] = useState(existingProfile?.age ? String(existingProfile.age) : '');
  // Vrai dès qu'un âge est saisi et qu'il est hors des bornes autorisées.
  const ageRefuse = age !== '' && (Number.isNaN(Number(age)) || Number(age) < 18 || Number(age) > 100);
  const [city, setCity] = useState(existingProfile?.city ?? '');
  const [job, setJob] = useState(existingProfile?.job ?? '');
  const [bio, setBio] = useState(existingProfile?.bio ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(existingProfile?.linkedin_url ?? '');
  const [intentions, setIntentions] = useState<Intention[]>(existingProfile?.intentions ?? []);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(existingProfile?.photo_url ?? null);
  const [interests, setInterests] = useState<string[]>(existingProfile?.interests ?? []);
  const [extraPhotoFiles, setExtraPhotoFiles] = useState<(File | null)[]>([null, null, null, null, null]);
  const [extraPhotoPreviews, setExtraPhotoPreviews] = useState<(string | null)[]>(() => {
    const existing = existingProfile?.photos ?? [];
    return [0, 1, 2, 3, 4].map((i) => existing[i] ?? null);
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'sending' | 'sent' | 'verifying' | 'error'>('idle');
  const [verifyError, setVerifyError] = useState('');

  function toggleIntention(i: Intention) {
    setIntentions((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  }

  function toggleInterest(key: string) {
    setInterests((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : prev.length >= 8 ? prev : [...prev, key]
    );
  }

  const [convertingPhoto, setConvertingPhoto] = useState(false);
  const [convertingExtraIndex, setConvertingExtraIndex] = useState<number | null>(null);

  async function onExtraPhotoChange(index: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setConvertingExtraIndex(index);
    const uploadable = await ensureUploadableImage(file);
    setConvertingExtraIndex(null);
    setExtraPhotoFiles((prev) => {
      const next = [...prev];
      next[index] = uploadable;
      return next;
    });
    setExtraPhotoPreviews((prev) => {
      const next = [...prev];
      next[index] = URL.createObjectURL(uploadable);
      return next;
    });
  }

  async function onPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setConvertingPhoto(true);
    const uploadable = await ensureUploadableImage(file);
    setConvertingPhoto(false);
    setPhotoFile(uploadable);
    setPhotoPreview(URL.createObjectURL(uploadable));
  }

  // Six chiffres saisis ou proposes par le clavier : il n'y a plus rien a
  // decider, on valide. Le bouton reste la pour qui prefere le toucher.
  useEffect(() => {
    if (codeSent && code.length === 6 && verifyStatus !== 'verifying') {
      handleVerifyCode();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, codeSent]);

  async function saveProfile(uid: string, skipIfExists: boolean) {
    if (skipIfExists) {
      const { data: existing } = await supabase.from('profiles').select('id').eq('id', uid).maybeSingle();
      if (existing) return { error: null };
    }

    try {
      let photoUrl: string | null = existingProfile?.photo_url ?? null;
      if (photoFile) {
        const safeName = photoFile.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9.]+/g, '-');
        const path = `${uid}/${Date.now()}-${safeName}`;
        const { error: uploadErr } = await supabase.storage.from('avatars').upload(path, photoFile, {
          upsert: true,
        });
        if (uploadErr) {
          console.error('Avatar upload error:', uploadErr);
          return { error: `Photo upload failed: ${uploadErr.message}` };
        }
        photoUrl = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      }

      const existingPhotos = existingProfile?.photos ?? [];
      const photos: string[] = [];
      for (let i = 0; i < extraPhotoFiles.length; i++) {
        const file = extraPhotoFiles[i];
        if (file) {
          const safeName = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9.]+/g, '-');
          const path = `${uid}/gallery-${Date.now()}-${i}-${safeName}`;
          const { error: uploadErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
          if (uploadErr) {
            console.error('Gallery photo upload error:', uploadErr);
            return { error: `Photo upload failed: ${uploadErr.message}` };
          }
          photos.push(supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl);
        } else if (extraPhotoPreviews[i] && existingPhotos[i]) {
          photos.push(existingPhotos[i]);
        }
      }

      // Majorité : vérifiée ici en plus de l'attribut du formulaire, que
      // n'importe quel navigateur peut ignorer, et de la contrainte en base,
      // qui refuserait l'enregistrement sans rien expliquer à la personne.
      const ageSaisi = Number(age);
      if (!age || Number.isNaN(ageSaisi) || ageSaisi < 18 || ageSaisi > 100) {
        return { error: t.onboarding.ageInvalide };
      }

      const payload = {
        id: uid,
        first_name: firstName,
        age: ageSaisi,
        city: city || null,
        job: job || null,
        bio: bio || null,
        photo_url: photoUrl,
        photos,
        linkedin_url: linkedinUrl || null,
        intentions,
        interests,
        visible: existingProfile?.visible ?? true,
      };

      const { error: upsertErr } = await supabase.from('profiles').upsert(payload);
      if (upsertErr) console.error('Profile save error:', upsertErr);
      return { error: upsertErr?.message ?? null };
    } catch (err) {
      console.error('Unexpected error saving profile:', err);
      return { error: err instanceof Error ? err.message : 'Something unexpected went wrong.' };
    }
  }

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName || intentions.length === 0) {
      setError(t.onboarding.required);
      return;
    }
    setError(null);

    if (userId) {
      setSubmitting(true);
      const { error: saveErr } = await saveProfile(userId, false);
      setSubmitting(false);
      if (saveErr) {
        setError(saveErr);
        return;
      }
      router.push(next || '/profile');
      return;
    }

    setStep('verify');
  }

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setVerifyStatus('sending');
    setVerifyError('');
    const res = await fetch('/api/send-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setVerifyStatus('error');
      setVerifyError(data.error ?? 'Something went wrong.');
      return;
    }
    setVerifyStatus('sent');
    setCodeSent(true);
  }

  async function handleVerifyCode(e?: React.FormEvent) {
    e?.preventDefault();
    setVerifyStatus('verifying');
    setVerifyError('');

    const { error: verifyErr } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
    if (verifyErr) {
      setVerifyStatus('error');
      setVerifyError(verifyErr.message);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setVerifyStatus('error');
      setVerifyError('Could not confirm your session — try again.');
      return;
    }

    const { error: saveErr } = await saveProfile(user.id, true);
    if (saveErr) {
      setVerifyStatus('error');
      setVerifyError(saveErr);
      return;
    }

    router.push(next || '/profile');
    router.refresh();
  }

  if (step === 'verify') {
    return (
      <div className="mt-10">
        <p className="text-sm text-bone-dim">{t.onboarding.almostThere}</p>

        {codeSent ? (
          <form onSubmit={handleVerifyCode} className="mt-6 space-y-4">
            <p className="rounded-2xl border hairline bg-ink-800 p-5 text-sm text-bone-dim">
              {t.login.codeSentTo} <span className="text-bone">{email}</span>
            </p>
            {/* autoComplete="one-time-code" est ce qui permet a iOS de proposer
                le code lu dans Mail juste au-dessus du clavier : sans cet
                attribut, la personne doit sortir de la page, ouvrir sa boite,
                retenir six chiffres et revenir. Le champ se valide tout seul
                des que les six chiffres sont la, pour supprimer le dernier
                geste inutile. */}
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              required
              placeholder={t.login.codePlaceholder}
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full rounded-full border hairline bg-transparent px-5 py-4 text-center text-2xl tracking-[0.4em] text-bone placeholder:text-bone-faint focus:border-brass"
            />
            <Button type="submit" disabled={verifyStatus === 'verifying' || code.length < 6} className="w-full">
              {verifyStatus === 'verifying' ? t.login.verifying : t.login.continue}
            </Button>
            {verifyStatus === 'error' && <p className="text-xs text-red-400">{verifyError}</p>}
            <button
              type="button"
              onClick={() => {
                setCodeSent(false);
                setVerifyStatus('idle');
                setCode('');
                setVerifyError('');
              }}
              className="w-full text-center text-xs text-bone-faint underline"
            >
              {t.login.useOtherEmail}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSendCode} className="mt-6 space-y-4">
            <input
              type="email"
              required
              placeholder={t.login.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-full border hairline bg-transparent px-5 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass"
            />
            <Button type="submit" disabled={verifyStatus === 'sending'} className="w-full">
              {verifyStatus === 'sending' ? t.login.sending : t.login.sendCode}
            </Button>
            {verifyStatus === 'error' && (
              <p className="text-xs text-red-400">{verifyError || 'Something went wrong.'}</p>
            )}
            <button
              type="button"
              onClick={() => setStep('profile')}
              className="w-full text-center text-xs text-bone-faint underline"
            >
              {t.login.back}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleProfileSubmit} className="mt-10 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <label className="relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border hairline bg-ink-800 text-xs text-bone-faint">
            {convertingPhoto ? (
              '…'
            ) : photoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoPreview} alt="" className="h-full w-full object-cover" />
            ) : (
              'Photo'
            )}
            <input type="file" accept="image/*" onChange={onPhotoChange} className="hidden" />
          </label>
          <p className="text-xs text-bone-faint">{t.onboarding.photoHint}</p>
        </div>
      </div>

      <input
        placeholder={t.onboarding.firstName}
        value={firstName}
        onChange={(e) => setFirstName(e.target.value)}
        className="w-full rounded-full border hairline bg-transparent px-5 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass"
        required
      />

      <div className="grid grid-cols-2 gap-4">
        {/* L'âge n'est pas une coquetterie de profil : le service est réservé
            aux majeurs. Le champ est donc obligatoire, et la valeur est
            revérifiée côté serveur — le navigateur ne protège personne. */}
        <div>
          <input
            placeholder={t.onboarding.age}
            type="number"
            min={18}
            max={100}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className={`w-full rounded-full border bg-transparent px-5 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass ${
              ageRefuse ? 'border-red-400' : 'hairline'
            }`}
            required
          />
          {/* Le refus doit se lire dans la page : l'infobulle du navigateur
              disparaît au premier clic et ne dit pas pourquoi. */}
          {ageRefuse && (
            <p className="mt-2 px-5 text-xs leading-relaxed text-red-400">{t.onboarding.ageInvalide}</p>
          )}
        </div>
        <input
          placeholder={t.onboarding.city}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="w-full rounded-full border hairline bg-transparent px-5 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass"
        />
      </div>

      <input
        placeholder={t.onboarding.job}
        value={job}
        onChange={(e) => setJob(e.target.value)}
        className="w-full rounded-full border hairline bg-transparent px-5 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass"
      />

      <textarea
        placeholder={t.onboarding.bio}
        value={bio}
        maxLength={280}
        onChange={(e) => setBio(e.target.value)}
        rows={2}
        className="w-full rounded-2xl border hairline bg-transparent px-5 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass"
      />

      <input
        type="url"
        placeholder={t.onboarding.linkedin}
        value={linkedinUrl}
        onChange={(e) => setLinkedinUrl(e.target.value)}
        className="w-full rounded-full border hairline bg-transparent px-5 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass"
      />

      <div>
        <p className="mb-3 text-sm text-bone">{t.onboarding.whatFor}</p>
        <div className="flex flex-wrap gap-2">
          {ALL_INTENTIONS.map((i) => (
            <button
              type="button"
              key={i}
              onClick={() => toggleIntention(i)}
              className={`rounded-full border px-4 py-2 text-xs font-medium tracking-wide transition-colors ${
                intentions.includes(i)
                  ? INTENTION_META[i].classes
                  : 'hairline text-bone-dim hover:border-white/30'
              }`}
            >
              {INTENTION_META[i].symbol} {t.intentions[i]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-3 text-sm text-bone">{t.onboarding.interests}</p>
        <div className="flex flex-wrap gap-2">
          {INTEREST_KEYS.map((key) => (
            <button
              type="button"
              key={key}
              onClick={() => toggleInterest(key)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                interests.includes(key)
                  ? 'border-brass bg-brass/15 text-brass'
                  : 'hairline text-bone-dim hover:border-white/30'
              }`}
            >
              {INTEREST_LABELS[lang][key as InterestKey]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-3 text-sm text-bone">{t.onboarding.morePhotos}</p>
        <div className="grid grid-cols-5 gap-2">
          {extraPhotoPreviews.map((preview, i) => (
            <label
              key={i}
              className="relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-xl border hairline bg-ink-800 text-[10px] text-bone-faint"
            >
              {convertingExtraIndex === i ? (
                '…'
              ) : preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="h-full w-full object-cover" />
              ) : (
                t.onboarding.addPhoto
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onExtraPhotoChange(i, e)}
                className="hidden"
              />
            </label>
          ))}
        </div>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? t.onboarding.saving : isEdit ? t.onboarding.saveBtn : t.onboarding.continueBtn}
      </Button>
    </form>
  );
}
