import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '../components/form-alert';
import { FormField } from '../components/form-field';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { recoverySchema } from '../lib/account-schemas';
import { apiRequest, errorMessage } from '../lib/api-client';

export function PasswordRecoveryPage() {
  const [notice, setNotice] = useState('');
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(recoverySchema),
    defaultValues: { email: '' },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (body) => {
    setNotice('');
    try {
      const { message } = await apiRequest<{ message: string }>(
        '/auth/password-recovery',
        { method: 'POST', body, auth: false },
      );
      setNotice(message);
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <h1 className="text-2xl font-semibold">Recuperar contraseña</h1>
      <p className="text-muted-foreground">
        Escribe tu correo y te enviaremos un enlace que dura 1 hora.
      </p>
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormField
          label="Correo"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <FormAlert>{errors.root?.message}</FormAlert>
        <FormAlert tone="info">{notice}</FormAlert>
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Enviando…' : 'Enviar enlace'}
        </Button>
      </form>
      <TextLink to="/iniciar-sesion">Volver al inicio de sesión</TextLink>
    </section>
  );
}
