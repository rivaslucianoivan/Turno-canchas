'use client';

import { useActionState } from 'react';
import { saveCourt } from '@/actions/courts';
import type { Court } from '@/lib/types';
import styles from './court-form.module.css';
import { Field, SelectField } from './field';
import { SubmitButton } from './submit-button';

const SPORTS = [
  { value: 'football', label: 'Fútbol' },
  { value: 'padel', label: 'Pádel' },
];
const DURATIONS = ['60', '90', '120'].map((value) => ({ value, label: `${value} minutos` }));

/** Horarios cada media hora, más el actual de la cancha si no coincide con ninguno. */
function timeOptions(from: number, to: number, current?: string) {
  const times = Array.from({ length: to - from + 1 }, (_, index) => {
    const halfHours = from + index;
    const hours = String(Math.floor(halfHours / 2)).padStart(2, '0');
    return `${hours}:${halfHours % 2 ? '30' : '00'}`;
  });
  if (current && !times.includes(current)) times.push(current);
  return times.sort().map((value) => ({ value, label: value }));
}

/** Sirve para crear una cancha o para modificar una existente. */
export function CourtForm({ court }: { court?: Court }) {
  const [state, action] = useActionState(saveCourt, {});
  const value = (name: keyof Court, fallback = '') =>
    state.values?.[name] ?? String(court?.[name] ?? fallback);

  return (
    <form action={action} className={styles.form}>
      {court && <input type="hidden" name="id" value={court.id} />}
      <div className={styles.fields}>
        <Field label="Nombre" name="name" maxLength={100} defaultValue={value('name')} required />
        <SelectField
          label="Deporte"
          name="sport"
          options={SPORTS}
          defaultValue={value('sport', 'football')}
          key={`sport-${value('sport')}`}
        />
        <Field
          label="Precio base"
          name="basePrice"
          type="number"
          min="0"
          max="99999999"
          step="0.01"
          defaultValue={value('basePrice')}
          required
        />
        <SelectField
          label="Duración del turno"
          name="slotMinutes"
          options={DURATIONS}
          defaultValue={value('slotMinutes', '60')}
          key={`slotMinutes-${value('slotMinutes')}`}
        />
        <SelectField
          label="Abre"
          name="opensAt"
          options={timeOptions(0, 47, court?.opensAt)}
          defaultValue={value('opensAt', '10:00')}
          key={`opensAt-${value('opensAt')}`}
        />
        <SelectField
          label="Cierra"
          name="closesAt"
          options={timeOptions(1, 48, court?.closesAt)}
          defaultValue={value('closesAt', '23:00')}
          key={`closesAt-${value('closesAt')}`}
        />
      </div>
      {court && (
        <label className={styles.check}>
          <input type="checkbox" name="isActive" defaultChecked={value('isActive') === 'true'} />
          Se puede reservar
        </label>
      )}
      {state.error && (
        <p className="notice error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && <output className="notice">{state.success}</output>}
      <SubmitButton pendingText="Guardando…">
        {court ? 'Guardar cambios' : 'Agregar cancha'}
      </SubmitButton>
    </form>
  );
}
