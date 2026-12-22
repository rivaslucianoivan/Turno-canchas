'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Enlace del menú que se marca cuando su página está abierta. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const isCurrent = usePathname() === href;
  return (
    <Link href={href} aria-current={isCurrent ? 'page' : undefined}>
      {children}
    </Link>
  );
}
