'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { clsx } from 'clsx';
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, FolderPlus, Info, Loader2, Tags, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { categoryPalette, defaultCategoryColor } from '@/lib/category-style';
import { SLUG_PATTERN, slugify } from '@/lib/slugify';
import { useAdmin, inputClass } from './admin-gate';
import { loadCategories, refreshSite, type ManagedCategory } from './data';
import { tidyLine } from './validation';

const NAME_MIN = 2;
const NAME_MAX = 40;

type Notice = { tone: 'ok' | 'error'; text: string };

/** Admins only: the site's categories, their colour, menu order, and whether they show on the site. */
export function Categories() {
  const t = useTranslations('admin.categories');
  const { supabase, role } = useAdmin();
  const [rows, setRows] = useState<ManagedCategory[] | null>(null);
  const [counts, setCounts] = useState<Map<string, number>>(new Map());
  const [missing, setMissing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [cats, arts] = await Promise.all([loadCategories(supabase), supabase.from('articles').select('category_id')]);
    if (cats.error) setNotice({ tone: 'error', text: cats.error.message });
    setMissing(!cats.managed);
    setRows(cats.managed ? (cats.rows as ManagedCategory[]) : cats.rows.map((c, i) => ({ ...c, color: defaultCategoryColor, position: i, hidden: false })));
    const next = new Map<string, number>();
    for (const a of arts.data ?? []) if (a.category_id) next.set(a.category_id, (next.get(a.category_id) ?? 0) + 1);
    setCounts(next);
  }, [supabase]);

  useEffect(() => {
    if (role === 'admin') refresh();
  }, [refresh, role]);

  /** Runs a change, shows the result, and reloads the list. */
  async function run(key: string, change: () => Promise<string | null>, ok: string) {
    setBusy(key);
    setNotice(null);
    const error = await change();
    const live = !error && (await refreshSite(supabase));
    setNotice(error ? { tone: 'error', text: error } : { tone: 'ok', text: `${ok} ${live ? t('notice.liveNow') : t('notice.live')}` });
    await refresh();
    setBusy(null);
    return !error;
  }

  /** Turns the database's error codes into a sentence. */
  function explain(error: { code?: string; message: string }) {
    if (error.code === '23505') return t('errors.slugTaken');
    if (error.code === '42501') return t('errors.noPermission');
    if (error.code === '23514') return t('errors.invalid');
    return error.message;
  }

  /** Checks a name (and a new category's address) against the rules and the other categories. */
  function problem(name: string, id: string | null, slug?: string) {
    const clean = tidyLine(name);
    if (clean.length < NAME_MIN) return t('errors.nameShort', { min: NAME_MIN });
    if (clean.length > NAME_MAX) return t('errors.nameLong', { max: NAME_MAX });
    const others = (rows ?? []).filter((c) => c.id !== id);
    if (others.some((c) => c.name.toLocaleLowerCase('el') === clean.toLocaleLowerCase('el'))) return t('errors.nameTaken');
    if (slug !== undefined) {
      if (!SLUG_PATTERN.test(slug)) return t('errors.slugInvalid');
      if (others.some((c) => c.slug === slug)) return t('errors.slugTaken');
    }
    return null;
  }

  const save = (c: ManagedCategory, name: string, color: string) =>
    run(
      c.id,
      async () => {
        const invalid = problem(name, c.id);
        if (invalid) return invalid;
        const { error } = await supabase.from('categories').update({ name: tidyLine(name), color }).eq('id', c.id);
        return error && explain(error);
      },
      t('notice.saved', { name: tidyLine(name) }),
    );

  const toggleHidden = (c: ManagedCategory) =>
    run(
      c.id,
      async () => {
        const { error } = await supabase.from('categories').update({ hidden: !c.hidden }).eq('id', c.id);
        return error && explain(error);
      },
      c.hidden ? t('notice.shown', { name: c.name }) : t('notice.hidden', { name: c.name }),
    );

  const remove = (c: ManagedCategory) =>
    run(
      c.id,
      async () => {
        // The database refuses to delete a category that articles use; nothing comes back then.
        const { data, error } = await supabase.from('categories').delete().eq('id', c.id).select('id');
        if (error) return explain(error);
        return data?.length ? null : t('errors.inUse');
      },
      t('notice.deleted', { name: c.name }),
    );

  /** Moves a category one place up or down, then numbers the whole list 10, 20, 30… */
  const move = (index: number, by: -1 | 1) =>
    run(
      'order',
      async () => {
        const list = [...(rows ?? [])];
        const [item] = list.splice(index, 1);
        list.splice(index + by, 0, item);
        const changed = list.map((c, i) => ({ c, position: (i + 1) * 10 })).filter(({ c, position }) => c.position !== position);
        const results = await Promise.all(changed.map(({ c, position }) => supabase.from('categories').update({ position }).eq('id', c.id)));
        const failed = results.find((r) => r.error)?.error;
        return failed ? explain(failed) : null;
      },
      t('notice.reordered'),
    );

  const add = (name: string, slug: string, color: string) =>
    run(
      'new',
      async () => {
        const invalid = problem(name, null, slug);
        if (invalid) return invalid;
        const last = Math.max(0, ...(rows ?? []).map((c) => c.position));
        const { error } = await supabase.from('categories').insert({ name: tidyLine(name), slug, color, position: last + 10 });
        return error && explain(error);
      },
      t('notice.added', { name: tidyLine(name) }),
    );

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
            <Tags className="size-4 text-accent" /> {t('list')}
            <span className="ml-auto text-xs font-medium text-faint">{t('orderHint')}</span>
          </h2>
          {rows === null ? (
            <div className="grid place-items-center py-16 text-muted">
              <Loader2 className="size-6 animate-spin" />
            </div>
          ) : rows.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">{t('empty')}</p>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((c, i) => (
                <CategoryRow
                  key={`${c.id}-${c.name}-${c.color}-${c.hidden}`}
                  category={c}
                  count={counts.get(c.id) ?? 0}
                  first={i === 0}
                  last={i === rows.length - 1}
                  busy={busy === c.id || busy === 'order'}
                  readOnly={missing}
                  onMove={(by) => move(i, by)}
                  onSave={(name, color) => save(c, name, color)}
                  onToggle={() => toggleHidden(c)}
                  onDelete={() => remove(c)}
                />
              ))}
            </ul>
          )}
        </section>

        <AddCategory busy={busy === 'new'} disabled={missing || rows === null} onAdd={add} />
      </div>
    </>
  );
}

function ColorPicker({ value, onChange, disabled }: { value: string; onChange: (color: string) => void; disabled?: boolean }) {
  const t = useTranslations('admin.categories');
  return (
    <div role="radiogroup" aria-label={t('color')} className="flex flex-wrap gap-1.5">
      {categoryPalette.map((color) => {
        const selected = color.toLowerCase() === value.toLowerCase();
        return (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={color}
            title={color}
            disabled={disabled}
            onClick={() => onChange(color)}
            className={clsx('grid size-7 place-items-center rounded-full ring-offset-2 ring-offset-surface transition-shadow disabled:opacity-40', selected ? 'ring-2 ring-ink' : 'hover:ring-2 hover:ring-line')}
            style={{ backgroundColor: color }}
          >
            {selected && <Check className="size-3.5 text-white" strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}

function CategoryRow({
  category: c,
  count,
  first,
  last,
  busy,
  readOnly,
  onMove,
  onSave,
  onToggle,
  onDelete,
}: {
  category: ManagedCategory;
  count: number;
  first: boolean;
  last: boolean;
  busy: boolean;
  readOnly: boolean;
  onMove: (by: -1 | 1) => void;
  onSave: (name: string, color: string) => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('admin.categories');
  const [name, setName] = useState(c.name);
  const [color, setColor] = useState(c.color);
  const [picking, setPicking] = useState(false);
  const changed = tidyLine(name) !== c.name || color !== c.color;
  const iconBtn = 'grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent';

  return (
    <li className={clsx('p-4', busy && 'opacity-60', c.hidden && 'bg-subtle/50')}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="flex flex-col">
            <button type="button" className={iconBtn} disabled={first || busy || readOnly} onClick={() => onMove(-1)} aria-label={t('moveUp', { name: c.name })} title={t('moveUp', { name: c.name })}>
              <ArrowUp className="size-4" />
            </button>
            <button type="button" className={iconBtn} disabled={last || busy || readOnly} onClick={() => onMove(1)} aria-label={t('moveDown', { name: c.name })} title={t('moveDown', { name: c.name })}>
              <ArrowDown className="size-4" />
            </button>
          </div>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => setPicking((p) => !p)}
            aria-expanded={picking}
            aria-label={t('changeColor', { name: c.name })}
            title={t('changeColor', { name: c.name })}
            className="size-6 shrink-0 rounded-full ring-2 ring-surface ring-offset-1 ring-offset-line transition-transform hover:scale-110 disabled:hover:scale-100"
            style={{ backgroundColor: color }}
          />
          <div className="min-w-0 flex-1">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={readOnly}
              maxLength={NAME_MAX + 10}
              aria-label={t('name')}
              className={clsx(inputClass, 'h-10 font-semibold')}
            />
            <p className="mt-1.5 truncate text-xs text-faint">
              /category/{c.slug} · {t('articles', { count })}
              {c.hidden && <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">{t('hiddenTag')}</span>}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 pl-10 sm:pl-0">
          {changed && (
            <button type="button" disabled={busy || readOnly} onClick={() => onSave(name, color)} className="btn-primary h-10 px-4 disabled:opacity-40">
              {t('save')}
            </button>
          )}
          <button
            type="button"
            disabled={busy || readOnly}
            onClick={onToggle}
            className="btn h-10 px-3 text-sm text-muted hover:bg-subtle hover:text-ink disabled:opacity-40"
            title={c.hidden ? t('showHint') : t('hideHint')}
          >
            {c.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            {c.hidden ? t('show') : t('hide')}
          </button>
          <button
            type="button"
            disabled={busy || readOnly || count > 0}
            onClick={() => confirm(t('confirmDelete', { name: c.name })) && onDelete()}
            className="btn h-10 px-3 text-sm text-muted hover:bg-accent-soft hover:text-accent disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted"
            aria-label={t('delete', { name: c.name })}
            title={count > 0 ? t('deleteBlocked') : t('delete', { name: c.name })}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      {picking && !readOnly && (
        <div className="mt-3 pl-10">
          <ColorPicker value={color} onChange={setColor} disabled={busy} />
        </div>
      )}
    </li>
  );
}

function AddCategory({ busy, disabled, onAdd }: { busy: boolean; disabled: boolean; onAdd: (name: string, slug: string, color: string) => Promise<boolean> }) {
  const t = useTranslations('admin.categories');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [color, setColor] = useState<string>(categoryPalette[0]);
  const shownSlug = slugEdited ? slug : slugify(name);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await onAdd(name, shownSlug, color)) {
      setName('');
      setSlug('');
      setSlugEdited(false);
    }
  }

  return (
    <form onSubmit={submit} className="h-fit space-y-4 rounded-3xl border border-line bg-surface p-5 shadow-card">
      <h2 className="flex items-center gap-2 text-sm font-bold">
        <FolderPlus className="size-4 text-accent" /> {t('add')}
      </h2>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{t('name')}</span>
        <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX + 10} placeholder={t('namePlaceholder')} className={clsx(inputClass, 'h-11')} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{t('slug')}</span>
        <div className="flex items-center rounded-xl border border-line bg-canvas focus-within:border-ink/30">
          <span className="pl-3 text-sm text-faint">/category/</span>
          <input
            value={shownSlug}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(e.target.value.toLowerCase());
            }}
            className="h-11 min-w-0 flex-1 bg-transparent pr-3 text-sm outline-none"
          />
        </div>
        <span className="mt-1.5 block text-xs leading-relaxed text-faint">{t('slugHint')}</span>
      </label>
      <div>
        <span className="mb-1.5 block text-sm font-medium">{t('color')}</span>
        <ColorPicker value={color} onChange={setColor} />
      </div>
      <button type="submit" disabled={busy || disabled} className="btn-primary w-full disabled:opacity-60">
        {busy && <Loader2 className="size-4 animate-spin" />} {t('addSubmit')}
      </button>
    </form>
  );
}
