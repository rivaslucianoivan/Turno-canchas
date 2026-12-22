import Link from 'next/link';
import { logout } from '@/actions/auth';
import type { User } from '@/lib/types';
import { NavLink } from './nav-link';
import styles from './site-header.module.css';

export function SiteHeader({ user }: { user: User | null }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          TurnoCancha
        </Link>
        <nav className={styles.nav} aria-label="Principal">
          <NavLink href="/">Turnos</NavLink>
          {user && <NavLink href="/mis-reservas">Mis reservas</NavLink>}
          {user?.role === 'admin' && (
            <>
              <NavLink href="/admin">Agenda</NavLink>
              <NavLink href="/admin/canchas">Canchas</NavLink>
            </>
          )}
        </nav>
        {user ? (
          <form action={logout} className={styles.account}>
            <span className={styles.name}>{user.fullName}</span>
            <button type="submit">Salir</button>
          </form>
        ) : (
          <div className={styles.account}>
            <NavLink href="/ingresar">Ingresar</NavLink>
          </div>
        )}
      </div>
    </header>
  );
}
