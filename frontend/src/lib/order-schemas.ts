import { z } from 'zod';

const MAX_TEXT_LENGTH = 1000;
const PROBLEM_MESSAGE =
  'Ingresa el problema informado, con un máximo de 1.000 caracteres';

export const updateOrderSchema = z.object({
  mileage: z
    .string()
    .trim()
    .regex(
      /^\d{1,6}$/,
      'Ingresa un kilometraje entre 0 y 999.999, sin decimales',
    )
    .transform(Number),
  reportedProblem: z
    .string()
    .trim()
    .min(1, PROBLEM_MESSAGE)
    .max(MAX_TEXT_LENGTH, PROBLEM_MESSAGE),
  receptionNotes: z
    .string()
    .trim()
    .max(
      MAX_TEXT_LENGTH,
      'El estado de recepción debe tener como máximo 1.000 caracteres',
    )
    .transform((notes) => notes || null),
});

export const orderSchema = updateOrderSchema.extend({
  diagnosticTypeId: z
    .string()
    .min(1, 'Elige un diagnóstico de la lista')
    .transform(Number),
});
