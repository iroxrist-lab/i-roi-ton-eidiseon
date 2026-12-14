import { clsx } from 'clsx';
import { LogoMark } from './logo';

// Full class strings so Tailwind can detect them at build time.
const palette = [
  'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
  'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200',
  'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
  'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
  'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase())
    .join('');

const colorFor = (name: string) => palette[[...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % palette.length];

export function Avatar({ name, newsroom, className = 'size-9' }: { name: string; newsroom?: boolean; className?: string }) {
  if (newsroom) return <LogoMark className={clsx('shrink-0', className)} />;
  return (
    <span aria-hidden className={clsx('inline-grid shrink-0 place-items-center rounded-full text-xs font-bold', colorFor(name), className)}>
      {initials(name)}
    </span>
  );
}
