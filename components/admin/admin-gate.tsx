'use client';

import { createContext, useContext, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { ExternalLink, Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { LogoMark } from '@/components/logo';

type Session = { supabase: SupabaseClient; user: User };
const SessionContext = createContext<Session | null>(null);

/** The signed-in admin's Supabase client. Only available inside <AdminGate>. */
export function useAdmin() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useAdmin must be used inside <AdminGate>');
  return session;
}

export const inputClass =
  'w-full rounded-xl border border-line bg-canvas px-3.5 text-[0.95rem] outline-none transition placeholder:text-faint focus:border-accent focus:ring-4 focus:ring-accent/15 disabled:opacity-60';

type State = { status: 'loading' } | { status: 'signedOut' } | { status: 'noAccess'; user: User } | { status: 'admin'; user: User };

/** Shows the login form, a no-access screen, or the admin pages for users whose profile role is "admin". */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const t = useTranslations('admin');
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    async function resolve(user: User | null) {
      if (!user) return alive && setState({ status: 'signedOut' });
      const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (alive) setState(data?.role === 'admin' ? { status: 'admin', user } : { status: 'noAccess', user });
    }
    supabase.auth.getSession().then(({ data }) => resolve(data.session?.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') setState({ status: 'signedOut' });
      else if (event === 'SIGNED_IN') resolve(session?.user ?? null);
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
    <SessionContext.Provider value={{ supabase, user: state.user }}>
      <AdminBar email={state.user.email ?? ''} onSignOut={signOut} />
      <div className="container-page max-w-5xl py-8 sm:py-10">{children}</div>
    </SessionContext.Provider>
  );
}

function AdminBar({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const t = useTranslations('admin');
  const pathname = usePathname();
  const tabs = [
    { href: '/admin', label: t('nav.posts'), active: pathname === '/admin' || pathname.startsWith('/admin/edit') },
    { href: '/admin/new', label: t('nav.new'), active: pathname === '/admin/new' },
  ];
  return (
    <div className="border-b border-line bg-surface">
      <div className="container-page flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 py-3">
        <Link href="/admin" className="flex items-center gap-2 text-sm font-bold">
          <LogoMark className="size-7" /> {t('title')}
        </Link>
        <nav aria-label={t('title')} className="flex gap-1">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.active ? 'page' : undefined}
              className={clsx('inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium transition-colors', tab.active ? 'bg-ink text-canvas' : 'text-muted hover:bg-subtle hover:text-ink')}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 text-sm">
          <span className="hidden truncate text-faint sm:inline">{email}</span>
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
