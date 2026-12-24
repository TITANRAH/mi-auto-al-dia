export const PHONE_PATTERN = /^\+569\d{8}$/;

export const PHONE_MESSAGE =
  'Ingresa un celular válido, por ejemplo +56912345678';

export function normalizePhone(text: string): string | null {
  const compact = text.replace(/\s/g, '');

  if (compact === '') return null;

  if (/^9\d{8}$/.test(compact)) return `+56${compact}`;

  if (/^569\d{8}$/.test(compact)) return `+${compact}`;

  return compact;
}
