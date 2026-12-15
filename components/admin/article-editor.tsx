'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { ArrowLeft, ExternalLink, ImagePlus, Info, Loader2, MessageCircle, Trash2, Vote, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SLUG_PATTERN, slugify } from '@/lib/slugify';
import { useAdmin, inputClass } from './admin-gate';
import { BUCKET, IMAGE_TYPES, MAX_IMAGE_BYTES, loadArticles, removeImage, type AdminArticle, type Category, type Status } from './data';
import { StatusBadge } from './status-badge';

const LIMITS = { title: 180, excerpt: 300, content: 600, question: 200, statement: 200 };
const NO_ID = '00000000-0000-0000-0000-000000000000';

function Field({ label, hint, count, max, children }: { label: string; hint?: string; count?: number; max?: number; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-medium">
        {label}
        {max !== undefined && <span className={clsx('text-xs tabular-nums', (count ?? 0) > max ? 'text-accent' : 'text-faint')}>{count ?? 0}/{max}</span>}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-relaxed text-faint">{hint}</span>}
    </label>
  );
}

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
  const { supabase, user } = useAdmin();
  const fileInput = useRef<HTMLInputElement>(null);

  const [loaded, setLoaded] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [original, setOriginal] = useState<AdminArticle | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [hasExtras, setHasExtras] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [question, setQuestion] = useState('');
  const [statement, setStatement] = useState('');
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

  useEffect(() => {
    let alive = true;
    (async () => {
      const [{ rows, hasExtras }, cats] = await Promise.all([loadArticles(supabase, id ?? NO_ID), supabase.from('categories').select('id,name,slug').order('name')]);
      if (!alive) return;
      setHasExtras(hasExtras);
      setCategories((cats.data ?? []) as Category[]);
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
      }
      setLoaded(true);
    })();
    return () => {
      alive = false;
    };
  }, [supabase, id]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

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
    const finalSlug = slug.trim() || slugify(title);
    if (!title.trim()) return setError(t('errors.title'));
    if (!excerpt.trim()) return setError(t('errors.excerpt'));
    if (!content.trim()) return setError(t('errors.content'));
    if (!SLUG_PATTERN.test(finalSlug)) return setError(t('errors.slug'));
    if (title.length > LIMITS.title || excerpt.length > LIMITS.excerpt || content.trim().length > LIMITS.content || question.length > LIMITS.question || statement.length > LIMITS.statement) return setError(t('errors.tooLong'));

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
        title: title.trim(),
        slug: finalSlug,
        excerpt: excerpt.trim(),
        content: content.trim(),
        cover_image_url: cover,
        category_id: categoryId || null,
        status,
        // Keep the original publication time when re-saving a published post.
        published_at: status === 'published' ? original?.published_at ?? new Date().toISOString() : original?.published_at ?? null,
        updated_at: new Date().toISOString(),
      };
      if (hasExtras) {
        record.question = question.trim() || null;
        record.statement = statement.trim() || null;
      }

      const res = id
        ? await supabase.from('articles').update(record).eq('id', id).select('id')
        : await supabase.from('articles').insert({ ...record, author_id: user.id }).select('id');
      if (res.error) throw new Error(res.error.code === '23505' ? t('errors.slugTaken') : res.error.message);
      if (!res.data?.length) throw new Error(t('errors.notAllowed'));

      if (original?.cover_image_url && original.cover_image_url !== cover) await removeImage(supabase, original.cover_image_url);
      setDirty(false);
      sessionStorage.setItem('admin-flash', status === 'published' ? t('notice.savedPublished') : t('notice.savedDraft'));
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
  const published = original?.status === 'published';

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save('published');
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
          {published && (
            <Link href={`/article/${original.slug}`} target="_blank" className="btn h-10 px-4 text-muted hover:bg-subtle hover:text-ink">
              <ExternalLink className="size-4" /> {t('actions.view')}
            </Link>
          )}
          <button type="button" disabled={!!saving} onClick={() => save('draft')} className="btn-outline h-10 px-4 disabled:opacity-60">
            {saving === 'draft' && <Loader2 className="size-4 animate-spin" />}
            {published ? t('editor.unpublishSave') : t('editor.saveDraft')}
          </button>
          <button type="submit" disabled={!!saving} className="btn-primary h-10 px-5 disabled:opacity-60">
            {saving === 'published' && <Loader2 className="size-4 animate-spin" />}
            {published ? t('editor.update') : t('editor.publish')}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-accent-soft px-4 py-3 text-sm font-medium text-accent">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="space-y-6">
          <section className="space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <Field label={t('editor.title')} count={title.length} max={LIMITS.title}>
              <input value={title} onChange={(e) => onTitle(e.target.value)} className={clsx(inputClass, 'h-12 font-serif text-lg font-semibold')} placeholder={t('editor.titlePlaceholder')} />
            </Field>
            <Field label={t('editor.slug')} hint={t('editor.slugHint')}>
              <div className="flex items-center rounded-xl border border-line bg-canvas focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
                <span className="pl-3.5 text-sm text-faint">/article/</span>
                <input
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
            <Field label={t('editor.excerpt')} hint={t('editor.excerptHint')} count={excerpt.length} max={LIMITS.excerpt}>
              <textarea value={excerpt} onChange={(e) => change(setExcerpt)(e.target.value)} rows={3} className={clsx(inputClass, 'block resize-y py-2.5 leading-relaxed')} />
            </Field>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <span className="flex items-baseline gap-3 text-sm font-medium">
                  {t('editor.content')}
                  <span className={clsx('text-xs tabular-nums', content.length > LIMITS.content ? 'text-accent' : 'text-faint')}>
                    {content.length}/{LIMITS.content}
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
                  value={content}
                  onChange={(e) => change(setContent)(e.target.value)}
                  rows={9}
                  maxLength={LIMITS.content}
                  aria-label={t('editor.content')}
                  className={clsx(inputClass, 'block resize-y py-3 font-serif text-[1.05rem] leading-relaxed')}
                />
              ) : (
                <div className="prose max-w-none min-h-80 rounded-xl border border-line bg-canvas px-5 py-4 font-serif text-ink prose-p:text-ink/90">
                  {paragraphs.length ? paragraphs.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>) : <p className="text-faint">{t('editor.previewEmpty')}</p>}
                </div>
              )}
              <p className="mt-1.5 text-xs text-faint">{t('editor.contentHint', { count: paragraphs.length })}</p>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <Panel title={t('editor.category')}>
            <select value={categoryId} onChange={(e) => change(setCategoryId)(e.target.value)} aria-label={t('editor.category')} className={clsx(inputClass, 'h-11')}>
              <option value="">{t('editor.chooseCategory')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Panel>

          <Panel title={t('editor.image')}>
            {preview ? (
              <div className="relative overflow-hidden rounded-2xl bg-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview / any host */}
                <img src={preview} alt="" className="aspect-[16/10] w-full object-cover" />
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
                  'flex aspect-[16/10] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-sm text-muted transition-colors',
                  dragging ? 'border-accent bg-accent-soft' : 'border-line hover:border-ink/40 hover:text-ink',
                )}
              >
                <ImagePlus className="size-6" />
                <span className="font-semibold">{t('editor.addImage')}</span>
                <span className="text-xs text-faint">{t('editor.imageHint')}</span>
              </button>
            )}
            <input ref={fileInput} type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" tabIndex={-1} onChange={(e) => pickFile(e.target.files?.[0])} />
          </Panel>

          <Panel title={t('editor.conversation')} icon={<MessageCircle className="size-4 text-accent" />}>
            {!hasExtras && (
              <p className="flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                {t('editor.extrasMissing')}
              </p>
            )}
            <Field label={t('editor.question')} hint={t('editor.questionHint')} count={question.length} max={LIMITS.question}>
              <textarea value={question} disabled={!hasExtras} onChange={(e) => change(setQuestion)(e.target.value)} rows={2} className={clsx(inputClass, 'block resize-y py-2.5')} />
            </Field>
            <Field label={t('editor.statement')} hint={t('editor.statementHint')} count={statement.length} max={LIMITS.statement}>
              <div className="relative">
                <Vote className="pointer-events-none absolute top-3 left-3 size-4 text-faint" />
                <textarea value={statement} disabled={!hasExtras} onChange={(e) => change(setStatement)(e.target.value)} rows={2} className={clsx(inputClass, 'block resize-y py-2.5 pl-9')} />
              </div>
            </Field>
          </Panel>

          {id && (
            <button type="button" disabled={!!saving} onClick={remove} className="btn w-full border border-accent/30 text-accent hover:bg-accent-soft disabled:opacity-60">
              <Trash2 className="size-4" /> {t('actions.delete')}
            </button>
          )}
        </aside>
      </div>
    </form>
  );
}
