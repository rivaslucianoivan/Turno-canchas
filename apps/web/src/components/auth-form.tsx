'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { login, register } from '@/actions/auth';
import styles from './auth-form.module.css';
import { Field } from './field';
import { SubmitButton } from './submit-button';

export function AuthForm({ mode, next }: { mode: 'login' | 'register'; next: string }) {
  const isRegister = mode === 'register';
  const [state, action] = useActionState(isRegister ? register : login, {});
  const query = `?next=${encodeURIComponent(next)}`;

  return (
    <section className={styles.panel}>
      <h1>{isRegister ? 'Creá tu cuenta' : 'Ingresá'}</h1>
      <form action={action} className={styles.form}>
        {state.error && (
          <p className="notice error" role="alert">
            {state.error}
          </p>
        )}
        <input type="hidden" name="next" value={next} />
        {isRegister && (
          <Field
            label="Nombre y apellido"
            name="fullName"
            autoComplete="name"
            maxLength={100}
            defaultValue={state.values?.fullName}
            required
          />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          defaultValue={state.values?.email}
          required
        />
        <Field
          label="Contraseña"
          name="password"
          type="password"
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          hint={isRegister ? 'Al menos 8 caracteres.' : undefined}
          minLength={8}
          maxLength={128}
          required
        />
        <SubmitButton pendingText={isRegister ? 'Creando cuenta…' : 'Ingresando…'}>
          {isRegister ? 'Crear cuenta' : 'Ingresar'}
        </SubmitButton>
      </form>
      {isRegister ? (
        <p>
          ¿Ya tenés cuenta? <Link href={`/ingresar${query}`}>Ingresá</Link>
        </p>
      ) : (
        <p>
          ¿Es tu primera vez? <Link href={`/registrarse${query}`}>Creá tu cuenta</Link>
        </p>
      )}
    </section>
  );
}
