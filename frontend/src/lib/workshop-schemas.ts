import { z } from 'zod';

const MIN_YEAR = 1950;

const optionId = (message: string) =>
  z.string().min(1, message).transform(Number);

export const vehicleSchema = z.object({
  plate: z
    .string()
    .transform((text) => text.replace(/[\s.-]/g, '').toUpperCase())
    .refine((plate) => /^([A-Z]{4}\d{2}|[A-Z]{2}\d{4})$/.test(plate), {
      message: 'Ingresa una patente válida, por ejemplo KXTR21 o BB1234',
    }),
  brandId: optionId('Elige una marca'),
  modelId: optionId('Elige un modelo de la lista'),
  year: z
    .string()
    .trim()
    .refine(isVehicleYear, {
      error: () => `Ingresa un año entre ${MIN_YEAR} y ${maxYear()}`,
    })
    .transform(Number),
  color: z
    .string()
    .trim()
    .max(30, 'El color debe tener como máximo 30 caracteres')
    .transform((color) => color || null),
});

export const diagnosticTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa un nombre de 1 a 80 caracteres')
    .max(80, 'Ingresa un nombre de 1 a 80 caracteres'),
  price: z
    .string()
    .trim()
    .regex(
      /^\d{1,7}$/,
      'Ingresa un precio entre $0 y $9.999.999, sin decimales',
    )
    .transform(Number),
});

function maxYear(): number {
  return new Date().getFullYear() + 1;
}

function isVehicleYear(text: string): boolean {
  const year = Number(text);
  return /^\d{4}$/.test(text) && year >= MIN_YEAR && year <= maxYear();
}
