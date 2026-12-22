/** Lo que una acción le devuelve a su formulario. */
export interface FormState {
  error?: string;
  success?: string;
  /** Lo que escribió el usuario, para no obligarlo a repetirlo si hubo un error. */
  values?: Record<string, string>;
}

export function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}
