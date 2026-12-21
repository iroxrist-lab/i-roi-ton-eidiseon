'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { clsx } from 'clsx';
import { ArrowRight, Info, Loader2, Megaphone, X } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useAdmin, inputClass } from './admin-gate';
import { refreshSite } from './data';
import { tidyLine } from './validation';

const TEXT_MIN = 5;
const TEXT_MAX = 160;
/** A page of the site or a full https:// address (the same rule as the database). */
const LINK_PATTERN = /^(\/\S*|https:\/\/\S+)$/;
/** How long the banner stays up, in hours; 0 = until it is taken down. 'keep' = the current end time. */
const DURATIONS = [1, 3, 6, 12, 24, 0] as const;
type Duration = (typeof DURATIONS)[number] | 'keep';

type Row = { text: string; link: string | null; active: boolean; expires_at: string | null };
type Notice = { tone: 'ok' | 'error'; text: string };

/** Admins only: the red banner for urgent news at the top of every page of the site. */
export function Breaking() {
  const t = useTranslations('admin.breaking');
  const format = useFormatter();
  const { supabase, role } = useAdmin();
  const [row, setRow] = useState<Row | null>(null);
  const [missing, setMissing] = useState(false);
  const [articles, setArticles] = useState<{ title: string; slug: string }[]>([]);
  const [text, setText] = useState('');
  const [link, setLink] = useState('');
  const [duration, setDuration] = useState<Duration>(6);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<'save' | 'off' | null>(null);

  const load = useCallback(async () => {
    const [banner, recent] = await Promise.all([
      supabase.from('breaking_news').select('text,link,active,expires_at').eq('id', 1).maybeSingle(),
      supabase.from('articles').select('title,slug').eq('status', 'published').order('published_at', { ascending: false }).limit(30),
    ]);
    setArticles(recent.data ?? []);
    if (banner.error || !banner.data) {
      setMissing(true);
      return;
    }
    const r = banner.data as Row;
    // Past its end time counts as off.
    const live = r.active && (!r.expires_at || new Date(r.expires_at) > new Date());
    setRow({ ...r, active: live });
    setText(r.text);
    setLink(r.link ?? '');
    setDuration(live ? (r.expires_at ? 'keep' : 0) : 6);
  }, [supabase]);

  useEffect(() => {
    if (role === 'admin') load();
  }, [load, role]);

  if (role !== 'admin') {
    return <p className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">{t('adminsOnly')}</p>;
  }

  const clean = tidyLine(text);
  const cleanLink = link.trim();
  const textError = clean.length < TEXT_MIN ? t('errors.textShort', { min: TEXT_MIN }) : clean.length > TEXT_MAX ? t('errors.textLong', { max: TEXT_MAX }) : null;
  const linkError = cleanLink && !LINK_PATTERN.test(cleanLink) ? t('errors.link') : null;
  const active = row?.active ?? false;

  async function save(update: Partial<Row>, kind: 'save' | 'off', ok: string) {
    setBusy(kind);
    setNotice(null);
    const { data, error } = await supabase
      .from('breaking_news')
      .update({ ...update, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select('id');
    if (error || !data?.length) {
      setNotice({ tone: 'error', text: error?.code === '23514' ? t('errors.invalid') : error?.message ?? t('errors.noPermission') });
    } else {
      const live = await refreshSite(supabase);
      setNotice({ tone: 'ok', text: `${ok} ${live ? t('notice.liveNow') : t('notice.live')}` });
      await load();
    }
    setBusy(null);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (textError || linkError) return setNotice({ tone: 'error', text: textError ?? linkError ?? '' });
    const expires = duration === 'keep' ? row?.expires_at ?? null : duration === 0 ? null : new Date(Date.now() + duration * 3600_000).toISOString();
    save({ text: clean, link: cleanLink || null, active: true, expires_at: expires }, 'save', active ? t('notice.updated') : t('notice.on'));
  }

  const endsAt = row?.expires_at ? format.dateTime(new Date(row.expires_at), { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : null;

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

      {/* Now on the site, or not. */}
      <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card">
        <div className="flex items-center gap-3">
          <span className={clsx('relative flex size-3', !active && 'opacity-60')}>
            {active && <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />}
            <span className={clsx('relative inline-flex size-3 rounded-full', active ? 'bg-accent' : 'bg-faint')} />
          </span>
          <div>
            <p className="font-semibold">{active ? t('statusOn') : t('statusOff')}</p>
            <p className="text-sm text-muted">{active ? (endsAt ? t('endsAt', { time: endsAt }) : t('noEnd')) : t('statusOffHint')}</p>
          </div>
        </div>
        {active && (
          <button type="button" disabled={!!busy} onClick={() => save({ active: false }, 'off', t('notice.off'))} className="btn-outline h-10 border-accent/40 px-4 text-accent hover:bg-accent-soft disabled:opacity-60">
            {busy === 'off' ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />} {t('turnOff')}
          </button>
        )}
      </section>

      <form onSubmit={submit} noValidate className="mt-6 space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <Megaphone className="size-4 text-accent" /> {active ? t('editTitle') : t('newTitle')}
        </h2>

        <label className="block">
          <span className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-medium">
            {t('text')}
            <span className={clsx('text-xs tabular-nums', clean.length > TEXT_MAX ? 'text-accent' : 'text-faint')}>
              {clean.length}/{TEXT_MAX}
            </span>
          </span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder={t('textPlaceholder')} disabled={missing} className={clsx(inputClass, 'block resize-y py-2.5')} />
        </label>

        <div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t('link')}</span>
            <select
              value={articles.some((a) => `/article/${a.slug}` === cleanLink) ? cleanLink : ''}
              onChange={(e) => setLink(e.target.value)}
              disabled={missing}
              className={clsx(inputClass, 'h-11')}
            >
              <option value="">{t('linkNone')}</option>
              {articles.map((a) => (
                <option key={a.slug} value={`/article/${a.slug}`}>
                  {a.title}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-2 block">
            <span className="sr-only">{t('linkOther')}</span>
            <input value={link} onChange={(e) => setLink(e.target.value)} placeholder={t('linkPlaceholder')} disabled={missing} className={clsx(inputClass, 'h-10 text-sm')} />
          </label>
          <span className={clsx('mt-1.5 block text-xs leading-relaxed', linkError ? 'font-medium text-accent' : 'text-faint')}>{linkError ?? t('linkHint')}</span>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">{t('duration')}</legend>
          <div className="flex flex-wrap gap-2">
            {[...(active && row?.expires_at ? (['keep'] as const) : []), ...DURATIONS].map((d) => (
              <label
                key={d}
                className={clsx(
                  'inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm font-medium transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent/15',
                  duration === d ? 'border-ink bg-ink text-canvas' : 'border-line text-muted hover:text-ink',
                )}
              >
                <input type="radio" name="duration" className="sr-only" checked={duration === d} onChange={() => setDuration(d)} disabled={missing} />
                {d === 'keep' ? t('keep', { time: endsAt ?? '' }) : d === 0 ? t('untilOff') : t('hours', { count: d })}
              </label>
            ))}
          </div>
        </fieldset>

        {/* What readers will see. */}
        <div>
          <p className="mb-1.5 text-sm font-medium">{t('preview')}</p>
          <div className="flex min-h-11 items-center gap-3 rounded-xl bg-accent px-4 py-2 text-white">
            <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[0.7rem] font-extrabold tracking-wider uppercase">{t('tag')}</span>
            <span className="line-clamp-2 min-w-0 flex-1 text-sm font-semibold">{clean || t('textPlaceholder')}</span>
            {cleanLink && <ArrowRight className="size-4 shrink-0" />}
          </div>
        </div>

        <button type="submit" disabled={!!busy || missing} className="btn-primary w-full disabled:opacity-60 sm:w-auto">
          {busy === 'save' && <Loader2 className="size-4 animate-spin" />}
          {active ? t('update') : t('turnOn')}
        </button>
      </form>
    </>
  );
}
