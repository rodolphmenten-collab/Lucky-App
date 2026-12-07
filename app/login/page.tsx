'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/Logo';
import { ConsumerLanguageSwitcher } from '@/components/ConsumerLanguageSwitcher';
import { useLanguage } from '@/components/LanguageProvider';

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') || '/onboarding';
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'verifying' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  // Six chiffres : plus rien a decider, on valide.
  useEffect(() => {
    if (codeSent && code.length === 6 && status !== 'verifying') {
      handleVerifyCode();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, codeSent]);

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setStatus('sending');
    setErrorMsg('');
    // `next` vaut /venue/<slug> quand on arrive par un QR : c'est ce qui permet
    // d'envoyer le code au nom du lieu plutot qu'au nom de la plateforme.
    const venueSlug = next.startsWith('/venue/') ? next.split('/')[2]?.split('?')[0] : undefined;
    const res = await fetch('/api/send-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, venueSlug }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setStatus('error');
      setErrorMsg(data.error ?? 'Something went wrong.');
      return;
    }
    setStatus('sent');
    setCodeSent(true);
  }

  async function handleVerifyCode(e?: React.FormEvent) {
    e?.preventDefault();
    setStatus('verifying');
    setErrorMsg('');
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
    if (error) {
      setStatus('error');
      setErrorMsg(error.message);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <div className="flex items-center justify-between">
        <Logo size={36} />
        <ConsumerLanguageSwitcher />
      </div>
      <p className="mt-6 font-mono text-xs uppercase tracking-[0.3em] text-brass">{t.login.eyebrow}</p>
      <h1 className="mt-4 font-display text-3xl italic text-bone">{t.login.title}</h1>
      <p className="mt-3 text-sm text-bone-dim">{t.login.subtitle}</p>

      {codeSent ? (
        <form onSubmit={handleVerifyCode} className="mt-8 space-y-4">
          <p className="rounded-2xl border hairline bg-ink-800 p-5 text-sm text-bone-dim">
            {t.login.codeSentTo} <span className="text-bone">{email}</span>
          </p>
          {/* Meme saisie assistee qu'a l'inscription : iOS propose le code lu
              dans Mail au-dessus du clavier, et le champ se valide seul. */}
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
          <Button type="submit" disabled={status === 'verifying' || code.length < 6} className="w-full">
            {status === 'verifying' ? t.login.verifying : t.login.continue}
          </Button>
          {status === 'error' && <p className="text-xs text-red-400">{errorMsg || 'Invalid code — try again.'}</p>}
          <button
            type="button"
            onClick={() => {
              setCodeSent(false);
              setStatus('idle');
              setCode('');
              setErrorMsg('');
            }}
            className="w-full text-center text-xs text-bone-faint underline"
          >
            {t.login.useOtherEmail}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSendCode} className="mt-8 space-y-4">
          <input
            type="email"
            required
            placeholder={t.login.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-full border hairline bg-transparent px-5 py-3 text-sm text-bone placeholder:text-bone-faint focus:border-brass"
          />
          <Button type="submit" disabled={status === 'sending'} className="w-full">
            {status === 'sending' ? t.login.sending : t.login.sendCode}
          </Button>
          {status === 'error' && (
            <p className="text-xs text-red-400">{errorMsg || 'Something went wrong — try again.'}</p>
          )}
        </form>
      )}
    </main>
  );
}
