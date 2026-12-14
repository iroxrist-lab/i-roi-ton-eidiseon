import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (configured) return children;
  // Without these settings the admin can't connect to Supabase; explain instead of crashing.
  return (
    <main className="container-page max-w-xl py-20">
      <div className="rounded-3xl border border-line bg-surface p-8 shadow-card">
        <p className="eyebrow">Admin</p>
        <h1 className="headline mt-2 text-3xl">Το Supabase δεν έχει ρυθμιστεί</h1>
        <p className="mt-3 leading-relaxed text-muted">
          Πρόσθεσε τα <code className="rounded bg-subtle px-1.5 py-0.5 text-sm">NEXT_PUBLIC_SUPABASE_URL</code> και{' '}
          <code className="rounded bg-subtle px-1.5 py-0.5 text-sm">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> στο <code className="rounded bg-subtle px-1.5 py-0.5 text-sm">.env.local</code> (τοπικά) ή στις
          ρυθμίσεις του Vercel και κάνε restart/redeploy.
        </p>
      </div>
    </main>
  );
}
