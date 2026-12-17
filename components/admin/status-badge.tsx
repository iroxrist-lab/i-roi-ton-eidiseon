import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import type { Status } from './data';

const styles: Record<Status, { badge: string; dot: string }> = {
  published: { badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', dot: 'bg-emerald-500' },
  review: { badge: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200', dot: 'bg-amber-500' },
  draft: { badge: 'bg-subtle text-muted', dot: 'bg-faint' },
};

export function StatusBadge({ status }: { status: Status }) {
  const t = useTranslations('admin.status');
  const s = styles[status] ?? styles.draft;
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-bold', s.badge)}>
      <span aria-hidden className={clsx('size-1.5 rounded-full', s.dot)} />
      {t(status)}
    </span>
  );
}
