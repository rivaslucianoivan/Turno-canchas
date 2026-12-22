import type { Sport } from '@/lib/types';

/** Líneas reales de cada cancha, vistas desde arriba. Es decorativo. */
export function CourtLines({ sport }: { sport: Sport }) {
  return (
    <svg viewBox="0 0 200 100" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="1" y="1" width="198" height="98" />
      <path d="M100 1v98" />
      {sport === 'football' ? (
        <>
          <circle cx="100" cy="50" r="15" />
          <path d="M1 20a30 30 0 0 1 30 30 30 30 0 0 1-30 30M199 20a30 30 0 0 0-30 30 30 30 0 0 0 30 30" />
        </>
      ) : (
        <path d="M30.5 1v98M169.5 1v98M30.5 50h139" />
      )}
    </svg>
  );
}
