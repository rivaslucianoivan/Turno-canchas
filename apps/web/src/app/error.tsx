'use client';

/** Se muestra si una página falla, por ejemplo cuando la API está caída. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <h1>No pudimos cargar esta página</h1>
      <p style={{ marginBlock: '1rem 1.5rem' }}>
        Es un problema nuestro. Probá de nuevo en unos minutos.
      </p>
      <button type="button" className="button" onClick={() => retry()}>
        Reintentar
      </button>
    </>
  );
}
