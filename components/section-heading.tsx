import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function SectionHeading({ title, href, linkLabel, description }: { title: string; href?: string; linkLabel?: string; description?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <h2 className="headline flex items-center gap-3 text-2xl sm:text-[1.75rem]">
          <span aria-hidden className="h-6 w-1.5 rounded-full bg-accent" />
          {title}
        </h2>
        {description && <p className="mt-2 text-sm text-muted">{description}</p>}
      </div>
      {href && linkLabel && (
        <Link href={href} className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-muted transition-colors hover:text-accent">
          {linkLabel}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
