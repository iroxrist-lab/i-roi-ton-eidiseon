import type { LucideIcon } from 'lucide-react';

export function InfoCards({ items }: { items: { icon: LucideIcon; title: string; text: string }[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {items.map(({ icon: Icon, title, text }) => (
        <li key={title} className="rounded-2xl border border-line bg-surface p-6">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand-ink">
            <Icon className="size-5" />
          </span>
          <h2 className="mt-4 headline text-lg">{title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
        </li>
      ))}
    </ul>
  );
}
