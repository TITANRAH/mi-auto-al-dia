import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Ingresa un correo válido'));

export const passwordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña debe tener como máximo 72 caracteres')
  .regex(/\p{L}/u, 'La contraseña debe tener al menos una letra')
  .regex(/\d/, 'La contraseña debe tener al menos un número');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Ingresa tu contraseña'),
});

const PHONE_PATTERN = /^\+569\d{8}$/;

const nameSchema = z
  .string()
  .trim()
  .min(1, 'Ingresa un nombre de 1 a 100 caracteres')
  .max(100, 'Ingresa un nombre de 1 a 100 caracteres');

const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .refine((phone) => phone === null || PHONE_PATTERN.test(phone), {
    message: 'Ingresa un celular válido, por ejemplo +56912345678',
  });

export const profileSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
});

export const clientSchema = profileSchema.extend({
  email: emailSchema.pipe(
    z.string().max(120, 'El correo debe tener como máximo 120 caracteres'),
  ),
});

export const recoverySchema = z.object({ email: emailSchema });

const newPasswordFields = z.object({
  password: passwordSchema,
  confirmation: z.string(),
});

const samePasswords = {
  path: ['confirmation'],
  message: 'Las contraseñas no coinciden',
};

export const newPasswordSchema = newPasswordFields.refine(
  (data) => data.password === data.confirmation,
  samePasswords,
);

export const activationSchema = newPasswordFields
  .extend({
    acceptsDataUse: z
      .boolean()
      .refine(
        (accepted) => accepted,
        'Debes aceptar el uso de tus datos para crear la cuenta',
      ),
  })
  .refine((data) => data.password === data.confirmation, samePasswords);

export const changePasswordSchema = newPasswordFields
  .extend({
    currentPassword: z.string().min(1, 'Ingresa tu contraseña actual'),
  })
  .refine((data) => data.password === data.confirmation, samePasswords);

function normalizePhone(text: string): string | null {
  const compact = text.replace(/\s/g, '');
  if (compact === '') return null;
  if (/^9\d{8}$/.test(compact)) return `+56${compact}`;
  if (/^569\d{8}$/.test(compact)) return `+${compact}`;
  return compact;
}
