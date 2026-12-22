import Link from 'next/link';

export default function NotFound() {
  return (
    <>
      <h1>No encontramos esa página</h1>
      <p style={{ marginBlock: '1rem 1.5rem' }}>Puede que el enlace esté incompleto o sea viejo.</p>
      <Link href="/" className="button">
        Ver turnos libres
      </Link>
    </>
  );
}
