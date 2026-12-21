'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { ArrowLeft, Bell, Check, Circle, ExternalLink, ImagePlus, Info, Loader2, Lock, MessageCircle, PenLine, Search, Trash2, Vote, X } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { slugify } from '@/lib/slugify';
import { site } from '@/lib/site';
import { useAdmin, inputClass } from './admin-gate';
import { BUCKET, IMAGE_TYPES, MAX_IMAGE_BYTES, loadArticles, loadCategories, loadPushInfo, refreshSite, removeImage, sendPush, type AdminArticle, type Category, type PushInfo, type Status } from './data';
import { StatusBadge } from './status-badge';
import { FIELD_ORDER, LIMITS, tidyLine, tidyText, validate, wordCount, type Field as FieldName, type Problem, type Problems } from './validation';
const NO_ID = '00000000-0000-0000-0000-000000000000';
/** Push notifications need the site's keys (see README). */
const PUSH_READY = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);

type FieldProps = { label: string; hint?: string; count?: number; min?: number; max?: number; error?: string; children: React.ReactNode };

/** A labelled field with an optional counter (red outside min–max) and its problem, if any. */
function Field({ label, hint, count, min, max, error, children }: FieldProps) {
  const outside = count !== undefined && ((max !== undefined && count > max) || (min !== undefined && count > 0 && count < min));
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-medium">
        {label}
        {max !== undefined && (
          <span className={clsx('text-xs tabular-nums', outside ? 'text-accent' : 'text-faint')}>
            {count ?? 0}/{max}
          </span>
        )}
      </span>
      {children}
      {error ? (
        <span role="alert" className="mt-1.5 block text-xs font-medium leading-relaxed text-accent">
          {error}
        </span>
      ) : (
        hint && <span className="mt-1.5 block text-xs leading-relaxed text-faint">{hint}</span>
      )}
    </label>
  );
}

const invalid = (error?: string) => (error ? 'border-accent ring-4 ring-accent/10' : '');

function Panel({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-bold">
        {icon}
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function ArticleEditor({ id }: { id?: string }) {
  const t = useTranslations('admin');
  const router = useRouter();
  const { supabase, user, role, displayName } = useAdmin();
  const isAdmin = role === 'admin';
  const fileInput = useRef<HTMLInputElement>(null);

  const [loaded, setLoaded] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [original, setOriginal] = useState<AdminArticle | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [hasExtras, setHasExtras] = useState(false);
  const [hasAuthor, setHasAuthor] = useState(false);
  const [hasSeo, setHasSeo] = useState(false);
  const [push, setPush] = useState<PushInfo | null>(null);
  /** Admin ticked "notify readers": sent when the article is saved as published. */
  const [notify, setNotify] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [question, setQuestion] = useState('');
  const [statement, setStatement] = useState('');
  const [author, setAuthor] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [coverAlt, setCoverAlt] = useState('');
  const [coverCaption, setCoverCaption] = useState('');
  /** Set by the last save attempt: which rules to show under the fields. */
  const [attempt, setAttempt] = useState<'draft' | 'complete' | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [dragging, setDragging] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState<Status | null>(null);
  const [error, setError] = useState('');

  const filePreview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (filePreview && URL.revokeObjectURL(filePreview)), [filePreview]);
  const preview = filePreview ?? imageUrl;

  // Writers always sign with the name an admin set for them; admins can credit anyone (e.g. an agency).
  const byline = isAdmin ? author : original?.author_name || displayName;
  const draft = {
    title,
    slug,
    excerpt,
    content,
    categoryId,
    hasImage: Boolean(preview),
    author: byline,
    authorEnabled: hasAuthor,
    metaDescription,
    coverAlt,
    coverCaption,
    seoEnabled: hasSeo,
    question,
    statement,
  };
  const checklist = validate(draft, true);
  const shown: Problems = attempt ? validate(draft, attempt === 'complete') : {};
  const tv = useTranslations('admin.validation');
  const msg = (p?: Problem) => (p ? tv(p.key as never, p.values as never) : undefined);
  const locked = !isAdmin && original?.status === 'published';

  useEffect(() => {
    let alive = true;
    (async () => {
      const [{ rows, hasExtras, hasAuthor, hasSeo }, cats, pushInfo] = await Promise.all([
        loadArticles(supabase, id ?? NO_ID),
        loadCategories(supabase),
        isAdmin ? loadPushInfo(supabase, id) : null,
      ]);
      if (!alive) return;
      setPush(pushInfo);
      setHasExtras(hasExtras);
      setHasAuthor(hasAuthor);
      setHasSeo(hasSeo);
      setAuthor(displayName);
      setCategories(cats.rows);
      const a = rows[0];
      if (id && !a) setNotFound(true);
      if (a) {
        setOriginal(a);
        setTitle(a.title);
        setSlug(a.slug);
        setSlugTouched(true);
        setExcerpt(a.excerpt ?? '');
        setContent(a.content ?? '');
        setCategoryId(a.category_id ?? '');
        setQuestion(a.question ?? '');
        setStatement(a.statement ?? '');
        setImageUrl(a.cover_image_url);
        setAuthor(a.author_name ?? '');
        setMetaDescription(a.meta_description ?? '');
        setCoverAlt(a.cover_alt ?? '');
        setCoverCaption(a.cover_caption ?? '');
      }
      setLoaded(true);
    })();
    return () => {
      alive = false;
    };
  }, [supabase, id, displayName, isAdmin]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // Ctrl/Cmd + S saves a draft.
  const saveRef = useRef<() => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const change =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setDirty(true);
    };

  function onTitle(v: string) {
    change(setTitle)(v);
    if (!slugTouched) setSlug(slugify(v));
  }

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (!IMAGE_TYPES.includes(f.type)) return setError(t('errors.imageType'));
    if (f.size > MAX_IMAGE_BYTES) return setError(t('errors.imageSize'));
    setError('');
    change(setFile)(f);
  }

  function clearImage() {
    setFile(null);
    change(setImageUrl)(null);
    if (fileInput.current) fileInput.current.value = '';
  }

  async function save(status: Status) {
    setError('');
    const complete = status !== 'draft';
    const problems = validate(draft, complete);
    const first = FIELD_ORDER.find((f) => problems[f]);
    if (first) {
      setAttempt(complete ? 'complete' : 'draft');
      setError(t('validation.fixFields'));
      document.getElementById(`field-${first}`)?.focus();
      return;
    }
    const finalSlug = slug.trim() || slugify(title);

    setSaving(status);
    try {
      const { data: taken } = await supabase.from('articles').select('id').eq('slug', finalSlug).neq('id', id ?? NO_ID).limit(1);
      if (taken?.length) throw new Error(t('errors.slugTaken'));

      let cover = imageUrl;
      if (file) {
        const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const path = `${user.id}/${Date.now()}-${finalSlug.slice(0, 40)}.${ext}`;
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) throw new Error(`${t('errors.upload')} ${uploadError.message}`);
        cover = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }

      const record: Record<string, unknown> = {
        title: tidyLine(title),
        slug: finalSlug,
        excerpt: tidyLine(excerpt),
        content: tidyText(content),
        cover_image_url: cover,
        category_id: categoryId || null,
        status,
        // Publishing (again) puts it at the top of the site; re-saving a published post keeps its time.
        published_at: status !== 'published' ? original?.published_at ?? null : original?.status === 'published' ? original.published_at ?? new Date().toISOString() : new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      if (hasExtras) {
        record.question = tidyLine(question) || null;
        record.statement = tidyLine(statement) || null;
      }
      if (hasAuthor) record.author_name = tidyLine(byline) || null;
      if (hasSeo) {
        record.meta_description = tidyLine(metaDescription) || null;
        // Alt text and caption describe the photo, so they go when the photo goes.
        record.cover_alt = cover ? tidyLine(coverAlt) || null : null;
        record.cover_caption = cover ? tidyLine(coverCaption) || null : null;
      }

      const res = id
        ? await supabase.from('articles').update(record).eq('id', id).select('id')
        : await supabase.from('articles').insert({ ...record, author_id: user.id }).select('id');
      if (res.error) throw new Error(res.error.code === '23505' ? t('errors.slugTaken') : res.error.message);
      if (!res.data?.length) throw new Error(t('errors.notAllowed'));
      const savedId = (res.data[0] as { id: string }).id;

      if (original?.cover_image_url && original.cover_image_url !== cover) await removeImage(supabase, original.cover_image_url);
      // Readers see it (or stop seeing it): update the site now.
      if (isAdmin && (status === 'published' || original?.status === 'published')) await refreshSite(supabase);
      let flash = t(`notice.saved.${status}`);
      // After the refresh, so the article is there when readers tap the notification.
      if (isAdmin && notify && status === 'published') {
        const sent = await sendPush(supabase, savedId);
        flash += ` ${sent.ok ? t('push.done', { count: sent.sent }) : sent.error === 'already-sent' ? t('push.alreadySent') : t('push.failed')}`;
      }
      setDirty(false);
      sessionStorage.setItem('admin-flash', flash);
      router.push('/admin');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errors.generic'));
      setSaving(null);
    }
  }

  async function remove() {
    if (!id || !original || !confirm(t('confirmDelete', { title: original.title }))) return;
    setSaving('draft');
    const { data, error } = await supabase.from('articles').delete().eq('id', id).select('id');
    if (error || !data?.length) {
      setError(error?.message ?? t('errors.deleteNotAllowed'));
      setSaving(null);
      return;
    }
    await removeImage(supabase, original.cover_image_url);
    if (original.status === 'published') await refreshSite(supabase);
    setDirty(false);
    sessionStorage.setItem('admin-flash', t('notice.deleted'));
    router.push('/admin');
  }

  if (!loaded) {
    return (
      <div className="grid place-items-center py-24 text-muted">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }
  if (notFound) {
    return (
      <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
        <p className="font-semibold">{t('editor.notFound')}</p>
        <Link href="/admin" className="btn-outline mt-5">
          <ArrowLeft className="size-4" /> {t('editor.back')}
        </Link>
      </div>
    );
  }

  const paragraphs = content.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const words = wordCount(content);
  const current = original?.status;
  const published = current === 'published';
  // Writers submit for approval; admins publish.
  const primary: { status: Status; label: string } = isAdmin
    ? { status: 'published', label: published ? t('editor.update') : current === 'review' ? t('editor.approve') : t('editor.publish') }
    : { status: 'review', label: current === 'review' ? t('editor.updateSubmission') : t('editor.submit') };
  const secondary = published ? t('editor.unpublishSave') : current === 'review' ? (isAdmin ? t('editor.sendBack') : t('editor.backToDraft')) : t('editor.saveDraft');
  saveRef.current = () => {
    if (!saving && !locked && !published) save('draft');
  };
  const checks: { field: FieldName; label: string }[] = [
    { field: 'title', label: t('check.title') },
    { field: 'excerpt', label: t('check.excerpt') },
    { field: 'content', label: t('check.content') },
    ...(hasAuthor ? [{ field: 'author' as const, label: t('check.author') }] : []),
    { field: 'category', label: t('check.category') },
    { field: 'image', label: t('check.image') },
    ...(hasSeo && preview ? [{ field: 'coverAlt' as const, label: t('check.coverAlt') }] : []),
  ];
  const ready = checks.every((c) => !checklist[c.field]);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!locked) save(primary.status);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <ArrowLeft className="size-4" /> {t('editor.back')}
          </Link>
          <h1 className="headline mt-2 flex flex-wrap items-center gap-3 text-3xl">
            {id ? t('editor.editTitle') : t('nav.new')}
            {original && <StatusBadge status={original.status} />}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {published && original && (
            <Link href={`/article/${original.slug}`} target="_blank" className="btn h-10 px-4 text-muted hover:bg-subtle hover:text-ink">
              <ExternalLink className="size-4" /> {t('actions.view')}
            </Link>
          )}
          <button type="button" disabled={!!saving || locked} onClick={() => save('draft')} className="btn-outline h-10 px-4 disabled:opacity-60">
            {saving === 'draft' && <Loader2 className="size-4 animate-spin" />}
            {secondary}
          </button>
          <button type="submit" disabled={!!saving || locked} className="btn-primary h-10 px-5 disabled:opacity-60">
            {saving === primary.status && <Loader2 className="size-4 animate-spin" />}
            {primary.label}
          </button>
        </div>
      </div>

      {locked && (
        <p className="mt-5 flex items-center gap-2 rounded-xl bg-subtle px-4 py-3 text-sm text-muted">
          <Lock className="size-4 shrink-0" /> {t('editor.publishedLocked')}
        </p>
      )}
      {!isAdmin && current === 'review' && (
        <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">{t('editor.inReview')}</p>
      )}
      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-accent-soft px-4 py-3 text-sm font-medium text-accent">
          {error}
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-6">
          <section className="space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <Field label={t('editor.title')} hint={t('editor.titleHint', { min: LIMITS.title.min, max: LIMITS.title.max })} count={tidyLine(title).length} min={LIMITS.title.min} max={LIMITS.title.max} error={msg(shown.title)}>
              <input
                id="field-title"
                value={title}
                onChange={(e) => onTitle(e.target.value)}
                aria-invalid={Boolean(shown.title)}
                className={clsx(inputClass, 'h-12 font-serif text-lg font-semibold', invalid(msg(shown.title)))}
                placeholder={t('editor.titlePlaceholder')}
              />
            </Field>
            <Field label={t('editor.slug')} hint={t('editor.slugHint')} error={msg(shown.slug)}>
              <div className={clsx('flex items-center rounded-xl border border-line bg-canvas focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15', invalid(msg(shown.slug)))}>
                <span className="pl-3.5 text-sm text-faint">/article/</span>
                <input
                  id="field-slug"
                  aria-invalid={Boolean(shown.slug)}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    change(setSlug)(e.target.value.toLowerCase());
                  }}
                  onBlur={() => setSlug((s) => slugify(s) || s)}
                  className="h-10 min-w-0 flex-1 bg-transparent pr-3.5 text-sm outline-none"
                  spellCheck={false}
                />
              </div>
            </Field>
            <Field label={t('editor.excerpt')} hint={t('editor.excerptHint', { min: LIMITS.excerpt.min, max: LIMITS.excerpt.max })} count={tidyLine(excerpt).length} min={LIMITS.excerpt.min} max={LIMITS.excerpt.max} error={msg(shown.excerpt)}>
              <textarea
                id="field-excerpt"
                value={excerpt}
                onChange={(e) => change(setExcerpt)(e.target.value)}
                rows={3}
                aria-invalid={Boolean(shown.excerpt)}
                className={clsx(inputClass, 'block resize-y py-2.5 leading-relaxed', invalid(msg(shown.excerpt)))}
              />
            </Field>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <span className="flex flex-wrap items-baseline gap-x-3 text-sm font-medium">
                  {t('editor.content')}
                  <span className={clsx('text-xs tabular-nums', words > 0 && words < LIMITS.contentWords ? 'text-accent' : 'text-faint')}>
                    {t('editor.words', { count: words, min: LIMITS.contentWords })}
                  </span>
                </span>
                <div role="tablist" className="inline-flex rounded-full border border-line p-0.5">
                  {(['write', 'preview'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={tab === k}
                      onClick={() => setTab(k)}
                      className={clsx('h-7 cursor-pointer rounded-full px-3 text-xs font-semibold transition-colors', tab === k ? 'bg-ink text-canvas' : 'text-muted hover:text-ink')}
                    >
                      {t(`editor.${k}`)}
                    </button>
                  ))}
                </div>
              </div>
              {tab === 'write' ? (
                <textarea
                  id="field-content"
                  value={content}
                  onChange={(e) => change(setContent)(e.target.value)}
                  rows={12}
                  aria-label={t('editor.content')}
                  aria-invalid={Boolean(shown.content)}
                  className={clsx(inputClass, 'block resize-y py-3 font-serif text-[1.05rem] leading-relaxed', invalid(msg(shown.content)))}
                />
              ) : (
                <div className="prose max-w-none min-h-80 rounded-xl border border-line bg-canvas px-5 py-4 font-serif text-ink prose-p:text-ink/90">
                  {paragraphs.length ? paragraphs.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>) : <p className="text-faint">{t('editor.previewEmpty')}</p>}
                </div>
              )}
              {shown.content ? (
                <p role="alert" className="mt-1.5 text-xs font-medium text-accent">
                  {msg(shown.content)}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-faint">{t('editor.contentHint', { count: paragraphs.length })}</p>
              )}
            </div>
          </section>

          {hasSeo && (
            <SearchPreview
              title={tidyLine(title)}
              slug={slug || slugify(title)}
              description={tidyLine(metaDescription) || tidyLine(excerpt)}
              usesSummary={!tidyLine(metaDescription)}
            >
              <Field
                label={t('seo.metaLabel')}
                hint={t('seo.metaHint', { min: LIMITS.metaDescription.min, max: LIMITS.metaDescription.max })}
                count={tidyLine(metaDescription).length}
                min={LIMITS.metaDescription.min}
                max={LIMITS.metaDescription.max}
                error={msg(shown.metaDescription)}
              >
                <textarea
                  id="field-metaDescription"
                  value={metaDescription}
                  onChange={(e) => change(setMetaDescription)(e.target.value)}
                  rows={2}
                  aria-invalid={Boolean(shown.metaDescription)}
                  className={clsx(inputClass, 'block resize-y py-2.5 leading-relaxed', invalid(msg(shown.metaDescription)))}
                />
              </Field>
            </SearchPreview>
          )}
        </div>

        <aside className="space-y-6">
          <Panel title={ready ? t('check.ready') : t('check.heading')}>
            <ul className="space-y-2 text-sm">
              {checks.map((c) => {
                const ok = !checklist[c.field];
                return (
                  <li key={c.field} className={clsx('flex items-start gap-2', ok ? 'text-ink' : 'text-muted')}>
                    {ok ? <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 size-4 shrink-0 text-faint" />}
                    <span>
                      {c.label}
                      {!ok && <span className="block text-xs text-faint">{msg(checklist[c.field])}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>

          {isAdmin && (
            <Panel title={t('push.title')} icon={<Bell className="size-4 text-accent" />}>
              <PushPanel push={push} published={published} checked={notify} onChange={setNotify} disabled={!!saving} />
            </Panel>
          )}

          {hasAuthor ? (
            <Panel title={t('editor.author')} icon={<PenLine className="size-4 text-accent" />}>
              <Field label={t('editor.authorLabel')} hint={isAdmin ? t('editor.authorHint') : displayName ? t('editor.authorHintWriter') : t('editor.authorNoName')} error={msg(shown.author)}>
                <input
                  id="field-author"
                  value={byline}
                  readOnly={!isAdmin}
                  onChange={(e) => change(setAuthor)(e.target.value)}
                  aria-invalid={Boolean(shown.author)}
                  className={clsx(inputClass, 'h-11', !isAdmin && 'cursor-default bg-subtle', invalid(msg(shown.author)))}
                />
              </Field>
            </Panel>
          ) : (
            isAdmin && (
              <p className="flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                {t('editor.authorMissing')}
              </p>
            )
          )}

          <Panel title={t('editor.category')}>
            <select
              id="field-category"
              value={categoryId}
              onChange={(e) => change(setCategoryId)(e.target.value)}
              aria-label={t('editor.category')}
              aria-invalid={Boolean(shown.category)}
              className={clsx(inputClass, 'h-11', invalid(msg(shown.category)))}
            >
              <option value="">{t('editor.chooseCategory')}</option>
              {/* Hidden categories can't be picked, but an article already in one keeps it. */}
              {categories.filter((c) => !c.hidden || c.id === categoryId).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.hidden ? `${c.name} (${t('editor.hiddenCategory')})` : c.name}
                </option>
              ))}
            </select>
            {shown.category && (
              <p role="alert" className="text-xs font-medium text-accent">
                {msg(shown.category)}
              </p>
            )}
          </Panel>

          <Panel title={t('editor.image')}>
            {preview ? (
              <div className="relative overflow-hidden rounded-2xl bg-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview / any host */}
                <img src={preview} alt="" className="aspect-[16/9] w-full object-cover" />
                <div className="absolute top-2 right-2 flex gap-1.5">
                  <button type="button" onClick={() => fileInput.current?.click()} className="grid size-9 cursor-pointer place-items-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80" aria-label={t('editor.replaceImage')} title={t('editor.replaceImage')}>
                    <ImagePlus className="size-4" />
                  </button>
                  <button type="button" onClick={clearImage} className="grid size-9 cursor-pointer place-items-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80" aria-label={t('editor.removeImage')} title={t('editor.removeImage')}>
                    <X className="size-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                id="field-image"
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pickFile(e.dataTransfer.files[0]);
                }}
                className={clsx(
                  'flex aspect-[16/9] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-sm text-muted transition-colors',
                  dragging ? 'border-accent bg-accent-soft' : shown.image ? 'border-accent text-accent' : 'border-line hover:border-ink/40 hover:text-ink',
                )}
              >
                <ImagePlus className="size-6" />
                <span className="font-semibold">{t('editor.addImage')}</span>
                <span className="text-xs text-faint">{t('editor.imageHint')}</span>
              </button>
            )}
            <input ref={fileInput} type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" tabIndex={-1} onChange={(e) => pickFile(e.target.files?.[0])} />
            {hasSeo && preview && (
              <>
                <Field label={t('seo.altLabel')} hint={t('seo.altHint')} count={tidyLine(coverAlt).length} max={LIMITS.coverAlt} error={msg(shown.coverAlt)}>
                  <textarea
                    id="field-coverAlt"
                    value={coverAlt}
                    onChange={(e) => change(setCoverAlt)(e.target.value)}
                    rows={2}
                    placeholder={t('seo.altPlaceholder')}
                    aria-invalid={Boolean(shown.coverAlt)}
                    className={clsx(inputClass, 'block resize-y py-2 text-sm', invalid(msg(shown.coverAlt)))}
                  />
                </Field>
                <Field label={t('seo.captionLabel')} hint={t('seo.captionHint')} count={tidyLine(coverCaption).length} max={LIMITS.coverCaption} error={msg(shown.coverCaption)}>
                  <input
                    id="field-coverCaption"
                    value={coverCaption}
                    onChange={(e) => change(setCoverCaption)(e.target.value)}
                    placeholder={t('seo.captionPlaceholder')}
                    aria-invalid={Boolean(shown.coverCaption)}
                    className={clsx(inputClass, 'h-10 text-sm', invalid(msg(shown.coverCaption)))}
                  />
                </Field>
              </>
            )}
          </Panel>

          <Panel title={t('editor.conversation')} icon={<MessageCircle className="size-4 text-accent" />}>
            {!hasExtras && (
              <p className="flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                {t('editor.extrasMissing')}
              </p>
            )}
            <Field label={t('editor.question')} hint={t('editor.questionHint')} count={question.length} max={LIMITS.question} error={msg(shown.question)}>
              <textarea id="field-question" value={question} disabled={!hasExtras} onChange={(e) => change(setQuestion)(e.target.value)} rows={2} className={clsx(inputClass, 'block resize-y py-2.5')} />
            </Field>
            <Field label={t('editor.statement')} hint={t('editor.statementHint')} count={statement.length} max={LIMITS.statement} error={msg(shown.statement)}>
              <div className="relative">
                <Vote className="pointer-events-none absolute top-3 left-3 size-4 text-faint" />
                <textarea id="field-statement" value={statement} disabled={!hasExtras} onChange={(e) => change(setStatement)(e.target.value)} rows={2} className={clsx(inputClass, 'block resize-y py-2.5 pl-9')} />
              </div>
            </Field>
          </Panel>

          {id && !locked && (
            <button type="button" disabled={!!saving} onClick={remove} className="btn w-full border border-accent/30 text-accent hover:bg-accent-soft disabled:opacity-60">
              <Trash2 className="size-4" /> {t('actions.delete')}
            </button>
          )}
        </aside>
      </div>
    </form>
  );
}

/** The admin's "notify readers" choice, or when it was already sent. */
function PushPanel({ push, published, checked, onChange, disabled }: { push: PushInfo | null; published: boolean; checked: boolean; onChange: (v: boolean) => void; disabled: boolean }) {
  const t = useTranslations('admin.push');
  const format = useFormatter();
  const note = (text: string) => (
    <p className="flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
      <Info className="mt-0.5 size-3.5 shrink-0" />
      {text}
    </p>
  );
  if (!push) return note(t('missing'));
  if (!PUSH_READY) return note(t('noKeys'));
  if (push.sent) {
    const date = format.dateTime(new Date(push.sent.sent_at), { dateStyle: 'medium', timeStyle: 'short' });
    return (
      <p className="flex items-start gap-2 text-sm">
        <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
        {push.sent.recipients === null ? t('sentAtNoCount', { date }) : t('sentAt', { date, count: push.sent.recipients })}
      </p>
    );
  }
  return (
    <>
      <label className="flex cursor-pointer items-start gap-3 text-sm font-medium">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--color-accent)]"
        />
        {t('label')}
      </label>
      <p className="text-xs leading-relaxed text-faint">
        {published ? t('hintUpdate') : t('hintNew')} {t('subscribers', { count: push.subscribers })}
      </p>
    </>
  );
}

/** How the article will look in Google results, above the description field. */
function SearchPreview({ title, slug, description, usesSummary, children }: { title: string; slug: string; description: string; usesSummary: boolean; children: React.ReactNode }) {
  const t = useTranslations('admin.seo');
  const host = site.url.replace(/^https?:\/\//, '');
  // Google cuts titles at about 60 characters and descriptions at about 160.
  const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  return (
    <section className="space-y-4 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-bold">
        <Search className="size-4 text-accent" /> {t('title')}
      </h2>
      <div className="rounded-2xl border border-line bg-white p-4 font-sans dark:bg-white" aria-label={t('previewLabel')}>
        <p className="truncate text-xs text-[#4d5156]">
          {host} › article › {slug || '…'}
        </p>
        <p className="mt-1 line-clamp-2 text-lg leading-snug text-[#1a0dab]">{title ? cut(`${title} | ${site.name}`, 70) : t('noTitle')}</p>
        <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-[#4d5156]">{description ? cut(description, 160) : t('noDescription')}</p>
      </div>
      {usesSummary && description && <p className="text-xs text-faint">{t('usesSummary')}</p>}
      {children}
    </section>
  );
}
