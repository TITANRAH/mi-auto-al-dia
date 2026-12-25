export const PLATE_PATTERN = /^([A-Z]{4}\d{2}|[A-Z]{2}\d{4})$/;

export const PLATE_MESSAGE =
  'Ingresa una patente válida, por ejemplo KXTR21 o BB1234';

export function normalizePlate(text: string): string {
  return text.replace(/[\s.-]/g, '').toUpperCase();
}
