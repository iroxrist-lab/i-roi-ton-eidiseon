export function PageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  /** Shown above the title (a <Breadcrumbs />). */
  breadcrumbs?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="container-page pt-5 pb-10 sm:pb-12">
        {breadcrumbs && <div className="-ml-2">{breadcrumbs}</div>}
        <div className="mt-6 sm:mt-8">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="headline mt-2 text-3xl sm:text-4xl">{title}</h1>
          {description && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted">{description}</p>}
          {children}
        </div>
      </div>
    </header>
  );
}
