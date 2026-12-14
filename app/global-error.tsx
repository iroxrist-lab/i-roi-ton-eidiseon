'use client';

// Last-resort boundary when the root layout itself fails (no providers available here).
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="el">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, textAlign: 'center' }}>
        <div>
          <h1>Κάτι πήγε στραβά · Something went wrong</h1>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: '10px 20px', borderRadius: 999, border: '1px solid #ccc', cursor: 'pointer' }}>
            Δοκιμάστε ξανά · Try again
          </button>
        </div>
      </body>
    </html>
  );
}
