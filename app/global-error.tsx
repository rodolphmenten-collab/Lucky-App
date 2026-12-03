'use client';

/**
 * Dernier filet : une exception survenue dans la mise en page elle-même
 * remplace tout le document, y compris <html> et <body>. Ce composant doit
 * donc les fournir à son tour, et ne dépendre d'aucun contexte de l'app.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="fr" translate="no">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          padding: '0 1.5rem',
          textAlign: 'center',
          background: '#0B0A08',
          color: '#F4EFE6',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <p style={{ fontSize: '1.25rem', fontStyle: 'italic' }}>Quelque chose a lâché</p>
        <p style={{ fontSize: '0.875rem', color: '#A79C8C', maxWidth: '24rem', lineHeight: 1.6 }}>
          La page n’a pas pu s’afficher. Si votre navigateur traduit ce site automatiquement,
          désactivez la traduction : elle empêche la page de fonctionner.
        </p>
        <button
          onClick={reset}
          style={{
            marginTop: '0.5rem',
            border: 'none',
            borderRadius: '999px',
            background: '#F4EFE6',
            color: '#0B0A08',
            padding: '0.75rem 1.5rem',
            fontSize: '0.875rem',
            fontWeight: 500,
          }}
        >
          Réessayer
        </button>
        {error.digest && (
          <p style={{ fontSize: '0.625rem', color: '#6E6456', fontFamily: 'monospace' }}>{error.digest}</p>
        )}
      </body>
    </html>
  );
}
