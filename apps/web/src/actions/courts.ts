'use server';

import { revalidatePath } from 'next/cache';
import { errorMessageOrLogin } from '@/lib/action-error';
import { api, type CourtData } from '@/lib/api';
import { readText, type FormState } from '@/lib/form-state';
import type { Sport } from '@/lib/types';

const PAGE = '/admin/canchas';

function readCourt(formData: FormData): CourtData {
  return {
    name: readText(formData, 'name'),
    // La API verifica que sea un deporte válido.
    sport: readText(formData, 'sport') as Sport,
    basePrice: readText(formData, 'basePrice'),
    opensAt: readText(formData, 'opensAt'),
    closesAt: readText(formData, 'closesAt'),
    slotMinutes: Number(readText(formData, 'slotMinutes')),
  };
}

export async function saveCourt(_state: FormState, formData: FormData): Promise<FormState> {
  const id = readText(formData, 'id');
  const court = readCourt(formData);
  const isActive = formData.get('isActive') === 'on';
  try {
    if (id) {
      await api.updateCourt(id, { ...court, isActive });
    } else {
      await api.createCourt(court);
    }
  } catch (error) {
    const values = { ...court, slotMinutes: String(court.slotMinutes), isActive: String(isActive) };
    return { error: errorMessageOrLogin(error, PAGE), values };
  }
  revalidatePath(PAGE);
  return { success: id ? 'Cambios guardados.' : `Agregaste ${court.name}.` };
}
