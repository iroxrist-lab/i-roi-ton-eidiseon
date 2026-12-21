'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { Eye, EyeOff, FileText, ImageOff, Loader2, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useAdmin } from './admin-gate';
import { loadArticles, refreshSite, removeImage, type AdminArticle, type Status } from './data';
import { StatusBadge } from './status-badge';
import { validate } from './validation';

type Filter = 'all' | Status;

export function Dashboard() {
  const t = useTranslations('admin');
  const format = useFormatter();
  const { supabase, user, role } = useAdmin();
  const isAdmin = role === 'admin';
  const [rows, setRows] = useState<AdminArticle[] | null>(null);
  const [hasAuthor, setHasAuthor] = useState(false);
  const [hasSeo, setHasSeo] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const refresh = useCallback(async () => {
    const { rows, error, hasAuthor, hasSeo } = await loadArticles(supabase);
    if (error) setNotice({ tone: 'error', text: error.message });
    setHasAuthor(hasAuthor);
    setHasSeo(hasSeo);
    // Writers can also read every published article; their list shows only their own.
    setRows(isAdmin ? rows : rows.filter((r) => r.author_id === user.id));
  }, [supabase, isAdmin, user.id]);

  useEffect(() => {
    refresh();
    // A saved/deleted message handed over from the editor.
    const flash = sessionStorage.getItem('admin-flash');
    if (flash) {
      sessionStorage.removeItem('admin-flash');
      setNotice({ tone: 'ok', text: flash });
    }
  }, [refresh]);

  const counts = useMemo(
    () => ({
      all: rows?.length ?? 0,
      published: rows?.filter((r) => r.status === 'published').length ?? 0,
      review: rows?.filter((r) => r.status === 'review').length ?? 0,
      draft: rows?.filter((r) => r.status === 'draft').length ?? 0,
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const term = q.trim().toLocaleLowerCase('el');
    return (rows ?? []).filter((r) => (filter === 'all' || r.status === filter) && (!term || r.title.toLocaleLowerCase('el').includes(term)));
  }, [rows, filter, q]);

  async function setStatus(row: AdminArticle, status: Status) {
    setNotice(null);
    if (status === 'published') {
      // Same rules as the editor, so nothing incomplete reaches the feed.
      const problems = validate(
        {
          title: row.title,
          slug: row.slug,
          excerpt: row.excerpt ?? '',
          content: row.content ?? '',
          categoryId: row.category_id ?? '',
          hasImage: Boolean(row.cover_image_url),
          author: row.author_name ?? '',
          authorEnabled: hasAuthor,
          metaDescription: row.meta_description ?? '',
          coverAlt: row.cover_alt ?? '',
          coverCaption: row.cover_caption ?? '',
          seoEnabled: hasSeo,
          question: row.question ?? '',
          statement: row.statement ?? '',
        },
        true,
      );
      if (Object.keys(problems).length) return setNotice({ tone: 'error', text: t('notice.incomplete', { title: row.title }) });
    }
    setBusyId(row.id);
    const { data, error } = await supabase
      .from('articles')
      // Publishing (again) puts it at the top of the site with the current time.
      .update({ status, published_at: status === 'published' ? new Date().toISOString() : row.published_at })
      .eq('id', row.id)
      .select('id');
    if (error || !data?.length) setNotice({ tone: 'error', text: error?.message ?? t('errors.notAllowed') });
    else {
      if (status === 'published' || row.status === 'published') await refreshSite(supabase);
      setNotice({ tone: 'ok', text: status === 'published' ? t('notice.published') : t('notice.unpublished') });
    }
    await refresh();
    setBusyId(null);
  }

  async function remove(row: AdminArticle) {
    if (!confirm(t('confirmDelete', { title: row.title }))) return;
    setBusyId(row.id);
    setNotice(null);
    const { data, error } = await supabase.from('articles').delete().eq('id', row.id).select('id');
    if (error || !data?.length) setNotice({ tone: 'error', text: error?.message ?? t('errors.deleteNotAllowed') });
    else {
      await removeImage(supabase, row.cover_image_url);
      if (row.status === 'published') await refreshSite(supabase);
      setNotice({ tone: 'ok', text: t('notice.deleted') });
    }
    await refresh();
    setBusyId(null);
  }

  const tabs: { key: Filter; label: string }[] = [
    { key: 'all', label: t('filter.all') },
    { key: 'published', label: t('filter.published') },
    { key: 'review', label: t('filter.review') },
    { key: 'draft', label: t('filter.draft') },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="headline text-3xl">{isAdmin ? t('nav.posts') : t('nav.myPosts')}</h1>
          <p className="mt-1 text-sm text-muted">{isAdmin ? t('dashboard.subtitle') : t('dashboard.subtitleWriter')}</p>
        </div>
        <Link href="/admin/new" className="btn-primary">
          <Plus className="size-4" /> {t('nav.new')}
        </Link>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tabs.map((tab) => (
          <div
            key={tab.key}
            className={clsx('rounded-2xl border bg-surface p-4', tab.key === 'review' && isAdmin && counts.review > 0 ? 'border-amber-300 dark:border-amber-500/40' : 'border-line')}
          >
            <dt className="text-xs font-semibold text-faint">{tab.label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums">{rows ? counts[tab.key] : '–'}</dd>
          </div>
        ))}
      </dl>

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

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t('filter.label')} className="inline-flex max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1 scrollbar-none">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={filter === tab.key}
              onClick={() => setFilter(tab.key)}
              className={clsx('h-8 shrink-0 cursor-pointer rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors', filter === tab.key ? 'bg-ink text-canvas' : 'text-muted hover:text-ink')}
            >
              {tab.label} <span className="tabular-nums opacity-60">{counts[tab.key]}</span>
            </button>
          ))}
        </div>
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('dashboard.search')}
            aria-label={t('dashboard.search')}
            className="h-10 w-full rounded-full border border-line bg-surface pr-4 pl-9 text-sm outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
          />
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
        {rows === null ? (
          <div className="grid place-items-center py-20 text-muted">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-subtle text-faint">
              <FileText className="size-6" />
            </span>
            <p className="mt-4 font-semibold">{rows.length === 0 ? t('dashboard.empty') : t('dashboard.noMatches')}</p>
            {rows.length === 0 && (
              <Link href="/admin/new" className="btn-outline mt-5">
                <Plus className="size-4" /> {t('nav.new')}
              </Link>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((r) => {
              const busy = busyId === r.id;
              return (
                <li key={r.id} className={clsx('flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4', busy && 'opacity-60')}>
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <div className="relative grid aspect-[16/9] w-24 shrink-0 place-items-center overflow-hidden rounded-lg bg-subtle text-faint">
                      {r.cover_image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail from any host
                        <img src={r.cover_image_url} alt="" className="size-full object-cover" />
                      ) : (
                        <ImageOff className="size-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link href={`/admin/edit/${r.id}`} className="line-clamp-2 font-semibold leading-snug hover:text-accent">
                        {r.title}
                      </Link>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-faint">
                        <StatusBadge status={r.status} />
                        <span>{r.categories?.name ?? t('dashboard.noCategory')}</span>·
                        {r.author_name && (
                          <>
                            <span>{r.author_name}</span>·
                          </>
                        )}
                        <span>{format.dateTime(new Date(r.published_at ?? r.created_at), { dateStyle: 'medium', timeStyle: 'short' })}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                    {r.status === 'published' && (
                      <Link href={`/article/${r.slug}`} target="_blank" className="icon-btn size-9" aria-label={t('actions.view')} title={t('actions.view')}>
                        <Eye className="size-4" />
                      </Link>
                    )}
                    <Link href={`/admin/edit/${r.id}`} className="icon-btn size-9" aria-label={t('actions.edit')} title={t('actions.edit')}>
                      <Pencil className="size-4" />
                    </Link>
                    {isAdmin &&
                      (r.status === 'published' ? (
                        <button type="button" disabled={busy} onClick={() => setStatus(r, 'draft')} className="icon-btn size-9" aria-label={t('actions.unpublish')} title={t('actions.unpublish')}>
                          <EyeOff className="size-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setStatus(r, 'published')}
                          className="icon-btn size-9"
                          aria-label={r.status === 'review' ? t('actions.approve') : t('actions.publish')}
                          title={r.status === 'review' ? t('actions.approve') : t('actions.publish')}
                        >
                          <Send className="size-4" />
                        </button>
                      ))}
                    {(isAdmin || r.status !== 'published') && (
                      <button type="button" disabled={busy} onClick={() => remove(r)} className="icon-btn size-9 hover:text-accent" aria-label={t('actions.delete')} title={t('actions.delete')}>
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
