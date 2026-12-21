'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { clsx } from 'clsx';
import { Info, Loader2, UserPlus, Users } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useAdmin, inputClass } from './admin-gate';
import type { Role } from './data';

type Member = { id: string; email: string; role: Role; display_name: string | null; last_sign_in_at: string | null };
type MemberRole = Role | 'user';

/** Admins only: who can write (writers) and who can publish (admins), and the name shown on their articles. */
export function Team() {
  const t = useTranslations('admin.team');
  const format = useFormatter();
  const { supabase, user, role } = useAdmin();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [missing, setMissing] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.rpc('roi_list_members');
    // PGRST202: the function doesn't exist yet (writers.sql not run).
    if (error?.code === 'PGRST202') setMissing(true);
    else if (error) setNotice({ tone: 'error', text: error.message });
    setMembers((data ?? []) as Member[]);
  }, [supabase]);

  useEffect(() => {
    if (role === 'admin') refresh();
  }, [refresh, role]);

  /** Turns the database's error codes into a sentence. */
  function explain(error: { code?: string; message: string }) {
    if (error.code === 'P0002') return t('errors.noAccount');
    if (error.message.includes('own role')) return t('errors.ownRole');
    if (error.code === '22001') return t('errors.nameTooLong');
    return error.message;
  }

  async function setMember(email: string, nextRole: MemberRole, name: string, key: string) {
    setBusy(key);
    setNotice(null);
    const { error } = await supabase.rpc('roi_set_member', { p_email: email, p_role: nextRole, p_display_name: name });
    if (error) setNotice({ tone: 'error', text: explain(error) });
    else setNotice({ tone: 'ok', text: nextRole === 'user' ? t('notice.removed', { email }) : t('notice.saved', { email }) });
    await refresh();
    setBusy(null);
    return !error;
  }

  if (role !== 'admin') {
    return <p className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">{t('adminsOnly')}</p>;
  }

  return (
    <>
      <div>
        <h1 className="headline text-3xl">{t('title')}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">{t('subtitle')}</p>
      </div>

      {missing && (
        <p className="mt-6 flex gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          <Info className="mt-0.5 size-4 shrink-0" />
          {t('missing')}
        </p>
      )}
      {notice && (
        <p
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={clsx(
            'mt-6 rounded-xl px-4 py-3 text-sm font-medium',
            notice.tone === 'ok' ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-accent-soft text-accent',
          )}
        >
          {notice.text}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
          <h2 className="flex items-center gap-2 border-b border-line px-5 py-4 text-sm font-bold">
            <Users className="size-4 text-accent" /> {t('members')}
          </h2>
          {members === null ? (
            <div className="grid place-items-center py-16 text-muted">
              <Loader2 className="size-6 animate-spin" />
            </div>
          ) : members.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">{t('empty')}</p>
          ) : (
            <ul className="divide-y divide-line">
              {members.map((m) => (
                <MemberRow
                  key={`${m.id}-${m.role}-${m.display_name ?? ''}`}
                  member={m}
                  self={m.id === user.id}
                  busy={busy === m.id}
                  lastSeen={m.last_sign_in_at ? format.dateTime(new Date(m.last_sign_in_at), { dateStyle: 'medium' }) : t('never')}
                  onSave={(r, name) => setMember(m.email, r, name, m.id)}
                />
              ))}
            </ul>
          )}
        </section>

        <AddMember busy={busy === 'new'} disabled={missing} onAdd={(email, r, name) => setMember(email, r, name, 'new')} />
      </div>
    </>
  );
}

function RoleSelect({ value, onChange, disabled, id, className }: { value: MemberRole; onChange: (r: MemberRole) => void; disabled?: boolean; id?: string; className?: string }) {
  const t = useTranslations('admin');
  return (
    <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as MemberRole)} className={clsx(inputClass, 'h-10 w-auto pr-8', className)} aria-label={t('team.role')}>
      <option value="writer">{t('roles.writer')}</option>
      <option value="admin">{t('roles.admin')}</option>
    </select>
  );
}

function MemberRow({ member, self, busy, lastSeen, onSave }: { member: Member; self: boolean; busy: boolean; lastSeen: string; onSave: (r: MemberRole, name: string) => Promise<boolean> }) {
  const t = useTranslations('admin.team');
  const [name, setName] = useState(member.display_name ?? '');
  const [r, setR] = useState<MemberRole>(member.role);
  const changed = name.trim() !== (member.display_name ?? '') || r !== member.role;

  return (
    <li className={clsx('flex flex-col gap-3 p-4 sm:flex-row sm:items-center', busy && 'opacity-60')}>
      <div className="min-w-0 flex-1">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('namePlaceholder')} aria-label={t('name')} maxLength={80} className={clsx(inputClass, 'h-10 font-semibold')} />
        <p className="mt-1.5 truncate text-xs text-faint">
          {member.email} · {t('lastSeen', { date: lastSeen })}
          {self && ` · ${t('you')}`}
        </p>
      </div>
      {/* Phones: the role on its own line, the buttons under it. */}
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:flex-nowrap">
        <RoleSelect value={r} onChange={setR} disabled={self} className="w-full sm:w-auto" />
        <button type="button" disabled={!changed || busy} onClick={() => onSave(r, name)} className="btn-primary h-10 flex-1 px-4 disabled:opacity-40 sm:flex-none">
          {t('save')}
        </button>
        {!self && (
          <button
            type="button"
            disabled={busy}
            onClick={() => confirm(t('confirmRemove', { email: member.email })) && onSave('user', name)}
            className="btn h-10 px-3 text-sm text-muted hover:bg-accent-soft hover:text-accent"
          >
            {t('remove')}
          </button>
        )}
      </div>
    </li>
  );
}

function AddMember({ busy, disabled, onAdd }: { busy: boolean; disabled: boolean; onAdd: (email: string, r: MemberRole, name: string) => Promise<boolean> }) {
  const t = useTranslations('admin.team');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [r, setR] = useState<MemberRole>('writer');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await onAdd(email.trim(), r, name)) {
      setEmail('');
      setName('');
      setR('writer');
    }
  }

  return (
    <form onSubmit={submit} className="h-fit space-y-4 rounded-3xl border border-line bg-surface p-5 shadow-card">
      <h2 className="flex items-center gap-2 text-sm font-bold">
        <UserPlus className="size-4 text-accent" /> {t('add')}
      </h2>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{t('email')}</span>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={clsx(inputClass, 'h-11')} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{t('name')}</span>
        <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={t('namePlaceholder')} className={clsx(inputClass, 'h-11')} />
        <span className="mt-1.5 block text-xs leading-relaxed text-faint">{t('nameHint')}</span>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{t('role')}</span>
        <RoleSelect value={r} onChange={setR} />
        <span className="mt-1.5 block text-xs leading-relaxed text-faint">{r === 'admin' ? t('adminHint') : t('writerHint')}</span>
      </label>
      <button type="submit" disabled={busy || disabled} className="btn-primary w-full disabled:opacity-60">
        {busy && <Loader2 className="size-4 animate-spin" />} {t('addSubmit')}
      </button>
      <p className="text-xs leading-relaxed text-faint">{t('accountHint')}</p>
    </form>
  );
}
