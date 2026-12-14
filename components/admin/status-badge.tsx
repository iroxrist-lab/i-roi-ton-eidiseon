import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import type { Status } from './data';

export function StatusBadge({ status }: { status: Status }) {
  const t = useTranslations('admin.filter');
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-bold',
        status === 'published' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-subtle text-muted',
      )}
    >
      <span aria-hidden className={clsx('size-1.5 rounded-full', status === 'published' ? 'bg-emerald-500' : 'bg-faint')} />
      {status === 'published' ? t('published') : t('draft')}
    </span>
  );
}
