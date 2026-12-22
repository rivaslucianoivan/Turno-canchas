import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const SPORTS = ['football', 'padel'] as const;
export type Sport = (typeof SPORTS)[number];

export const SLOT_MINUTES = [60, 90, 120];

// PostgreSQL devuelve '10:00:00'; la API usa '10:00'.
const hourAndMinute = {
  to: (value?: string) => value,
  from: (value: string) => value.slice(0, 5),
};

@Entity('courts')
export class Court {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text' })
  sport: Sport;

  /** Texto y no número, para no perder precisión. @example 40000.00 */
  @Column({ name: 'base_price', type: 'numeric', precision: 10, scale: 2 })
  basePrice: string;

  @Column({ name: 'opens_at', type: 'time', transformer: hourAndMinute })
  opensAt: string;

  @Column({ name: 'closes_at', type: 'time', transformer: hourAndMinute })
  closesAt: string;

  @Column({ name: 'slot_minutes', type: 'integer' })
  slotMinutes: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
