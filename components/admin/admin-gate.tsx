'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { ExternalLink, KeyRound, Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Role } from './data';
import { LogoMark } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';

type Session = { supabase: SupabaseClient; user: User; role: Role; /** Name shown on the writer's articles. */ displayName: string };
const SessionContext = createContext<Session | null>(null);

/** The signed-in admin's or writer's session. Only available inside <AdminGate>. */
export function useAdmin() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useAdmin must be used inside <AdminGate>');
  return session;
}

export const inputClass =
  'w-full rounded-xl border border-line bg-canvas px-3.5 text-[0.95rem] outline-none transition placeholder:text-faint focus:border-accent focus:ring-4 focus:ring-accent/15 disabled:opacity-60';

type State =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'noAccess'; user: User }
  /** Admin or writer who still has to set up (enroll) or enter (verify) the authenticator-app code. */
  | { status: 'mfa'; user: User; factorId: string | null }
  | { status: 'ready'; user: User; role: Role; displayName: string };

/**
 * Shows the login form, a no-access screen, or the admin pages for users whose profile role is "admin" or "writer".
 * Both also need two-factor login (an authenticator-app code); the database refuses their changes without it.
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const t = useTranslations('admin');
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    async function resolve(user: User | null) {
      if (!user) return alive && setState({ status: 'signedOut' });
      // '*' so this still works before writers.sql adds display_name.
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
      const role = data?.role === 'admin' || data?.role === 'writer' ? (data.role as Role) : null;
      if (!role) return alive && setState({ status: 'noAccess', user });
      const displayName = (data?.display_name as string | null)?.trim() ?? '';
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel === 'aal2') return alive && setState({ status: 'ready', user, role, displayName });
      // Accounts exempted from two-factor login in the database (admin-mfa.sql) go straight in.
      const { data: exempt } = await supabase.rpc('roi_mfa_exempt');
      if (exempt === true) return alive && setState({ status: 'ready', user, role, displayName });
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verified = factors?.totp.find((f) => f.status === 'verified');
      if (alive) setState({ status: 'mfa', user, factorId: verified?.id ?? null });
    }
    supabase.auth.getSession().then(({ data }) => resolve(data.session?.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') setState({ status: 'signedOut' });
      else if (event === 'SIGNED_IN' || event === 'MFA_CHALLENGE_VERIFIED') resolve(session?.user ?? null);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  const signOut = () => supabase.auth.signOut();

  if (state.status === 'loading') {
    return (
      <div className="grid min-h-[60vh] place-items-center text-muted" role="status">
        <Loader2 className="size-6 animate-spin" />
        <span className="sr-only">{t('loading')}</span>
      </div>
    );
  }
  if (state.status === 'signedOut') return <LoginCard supabase={supabase} />;
  if (state.status === 'mfa') return <MfaCard supabase={supabase} factorId={state.factorId} onSignOut={signOut} />;
  if (state.status === 'noAccess') {
    return (
      <Card>
        <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
          <ShieldAlert className="size-6" />
        </span>
        <h1 className="headline mt-5 text-2xl">{t('noAccess.title')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t('noAccess.text', { email: state.user.email ?? '' })}</p>
        <button type="button" onClick={signOut} className="btn-outline mt-6">
          <LogOut className="size-4" /> {t('signOut')}
        </button>
      </Card>
    );
  }

  return (
    <SessionContext.Provider value={{ supabase, user: state.user, role: state.role, displayName: state.displayName }}>
      <AdminBar email={state.user.email ?? ''} role={state.role} onSignOut={signOut} />
      <div className="container-page max-w-5xl py-8 sm:py-10">{children}</div>
    </SessionContext.Provider>
  );
}

function AdminBar({ email, role, onSignOut }: { email: string; role: Role; onSignOut: () => void }) {
  const t = useTranslations('admin');
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  // Phones: scroll the tab strip so the current tab is in view.
  useEffect(() => {
    const el = nav.current;
    const active = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && active && el.scrollWidth > el.clientWidth) el.scrollLeft = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);
  const tabs = [
    { href: '/admin', label: role === 'writer' ? t('nav.myPosts') : t('nav.posts'), active: pathname === '/admin' || pathname.startsWith('/admin/edit') },
    { href: '/admin/new', label: t('nav.new'), active: pathname === '/admin/new' },
    ...(role === 'admin'
      ? [
          { href: '/admin/breaking', label: t('nav.breaking'), active: pathname === '/admin/breaking' },
          { href: '/admin/categories', label: t('nav.categories'), active: pathname === '/admin/categories' },
          { href: '/admin/team', label: t('nav.team'), active: pathname === '/admin/team' },
        ]
      : []),
  ];
  return (
    <div className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      {/* Phones: logo and buttons on top, tabs in a row of their own that scrolls sideways. */}
      <div className="container-page flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 py-3 md:flex-nowrap">
        <Link href="/admin" className="flex shrink-0 items-center gap-2 text-sm font-bold">
          <LogoMark className="size-7" /> {t('title')}
        </Link>
        <nav ref={nav} aria-label={t('title')} className="order-last -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 scrollbar-none sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 md:order-none md:mx-0 md:w-auto md:px-0">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.active ? 'page' : undefined}
              className={clsx('inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors', tab.active ? 'bg-ink text-canvas' : 'text-muted hover:bg-subtle hover:text-ink')}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1 text-sm">
          <span className="hidden truncate text-faint lg:inline">{email}</span>
          <span className="mr-1 hidden rounded-full bg-subtle px-2 py-0.5 text-[0.7rem] font-bold text-muted sm:inline">{t(`roles.${role}`)}</span>
          <ThemeToggle />
          <Link href="/" target="_blank" className="icon-btn" aria-label={t('viewSite')} title={t('viewSite')}>
            <ExternalLink className="size-4" />
          </Link>
          <button type="button" onClick={onSignOut} className="icon-btn" aria-label={t('signOut')} title={t('signOut')}>
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page grid min-h-[70vh] max-w-md place-items-center py-12">
      <div className="w-full rounded-3xl border border-line bg-surface p-7 shadow-card sm:p-8">{children}</div>
    </div>
  );
}

function LoginCard({ supabase }: { supabase: SupabaseClient }) {
  const t = useTranslations('admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    // On success onAuthStateChange takes over.
    if (error) {
      setError(error.message === 'Invalid login credentials' ? t('login.invalid') : error.message);
      setBusy(false);
    }
  }

  return (
    <Card>
      <LogoMark className="size-12" />
      <h1 className="headline mt-5 text-2xl">{t('login.title')}</h1>
      <p className="mt-1.5 text-sm text-muted">{t('login.text')}</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">{t('login.email')}</span>
          <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={clsx(inputClass, 'h-11')} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">{t('login.password')}</span>
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={clsx(inputClass, 'h-11')} />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-sm font-medium text-accent">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />} {t('login.submit')}
        </button>
      </form>
    </Card>
  );
}

/** Two-factor step: first time, scan a QR code and confirm a code; afterwards, enter the code at each login. */
function MfaCard({ supabase, factorId, onSignOut }: { supabase: SupabaseClient; factorId: string | null; onSignOut: () => void }) {
  const t = useTranslations('admin.mfa');
  const enrolling = factorId === null;
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (!enrolling || started.current) return;
    started.current = true;
    (async () => {
      // Remove setups that were started but never confirmed, so a fresh QR code can be made.
      const { data: factors } = await supabase.auth.mfa.listFactors();
      for (const f of factors?.all ?? []) {
        if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', issuer: 'Η Ροή' });
      if (error || !data) setError(error?.message ?? t('error'));
      else setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    })();
  }, [enrolling, supabase, t]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const id = factorId ?? setup?.id;
    if (!id) return;
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: id, code: code.trim() });
    // On success onAuthStateChange (MFA_CHALLENGE_VERIFIED) takes over.
    if (error) {
      setError(error.code === 'mfa_verification_failed' ? t('invalid') : error.message);
      setCode('');
      setBusy(false);
    }
  }

  return (
    <Card>
      <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
        <KeyRound className="size-6" />
      </span>
      <h1 className="headline mt-5 text-2xl">{enrolling ? t('setupTitle') : t('title')}</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{enrolling ? t('setupText') : t('text')}</p>
      {enrolling && (
        <div className="mt-5 flex flex-col items-center gap-3">
          {setup ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- data: URL from Supabase */}
              <img src={setup.qr} alt={t('qrAlt')} width={176} height={176} className="size-44 rounded-xl border border-line bg-white p-2" />
              <p className="text-center text-xs text-muted">
                {t('manual')}
                <code className="mt-1 block select-all break-all rounded bg-subtle px-2 py-1 font-mono text-[0.8rem] text-ink">{setup.secret}</code>
              </p>
            </>
          ) : (
            !error && <Loader2 className="size-6 animate-spin text-muted" />
          )}
        </div>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">{t('code')}</span>
          <input
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            className={clsx(inputClass, 'h-11 text-center font-mono text-lg tracking-[0.4em]')}
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-sm font-medium text-accent">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy || code.length !== 6 || (enrolling && !setup)} className="btn-primary w-full disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />} {t('submit')}
        </button>
      </form>
      <button type="button" onClick={onSignOut} className="mt-4 w-full text-center text-sm text-muted hover:text-ink">
        {t('cancel')}
      </button>
    </Card>
  );
}
