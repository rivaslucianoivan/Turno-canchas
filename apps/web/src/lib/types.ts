/** Datos que devuelve la API. Los precios son texto para no perder precisión. */

export type Sport = 'football' | 'padel';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'customer' | 'admin';
}

export interface Session {
  accessToken: string;
  user: User;
}

export interface Court {
  id: string;
  name: string;
  sport: Sport;
  basePrice: string;
  opensAt: string;
  closesAt: string;
  slotMinutes: number;
  isActive: boolean;
}

export interface Slot {
  startsAt: string;
  endsAt: string;
  isAvailable: boolean;
  price: string;
}

export interface Booking {
  id: string;
  court: Pick<Court, 'id' | 'name' | 'sport'>;
  startsAt: string;
  endsAt: string;
  totalPrice: string;
  status: 'confirmed' | 'cancelled';
  cancelledAt: string | null;
}

export interface AdminBooking extends Booking {
  customer: Pick<User, 'fullName' | 'email'>;
}
