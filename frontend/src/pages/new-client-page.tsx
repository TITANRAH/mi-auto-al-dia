import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { FormAlert } from '../components/form-alert';
import { FormField } from '../components/form-field';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { clientSchema } from '../lib/account-schemas';
import { apiRequest, errorMessage } from '../lib/api-client';
import type { Client } from '../lib/client';

type RegisteredClient = {
  client: Client;
  linkedExisting: boolean;
  emailSent: boolean | null;
};

function noticeFor({ linkedExisting, emailSent }: RegisteredClient): string {
  if (linkedExisting) {
    const linked = 'Este cliente ya tenía una cuenta. Se vinculó a tu taller.';
    return emailSent === false
      ? `${linked} No pudimos enviar la invitación.`
      : linked;
  }
  return emailSent
    ? 'Cliente registrado. Le enviamos la invitación a su correo.'
    : 'Cliente registrado, pero no pudimos enviar la invitación';
}

export function NewClientPage() {
  const navigate = useNavigate();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(clientSchema),
    defaultValues: { name: '', email: '', phone: '' },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (body) => {
    try {
      const result = await apiRequest<RegisteredClient>('/clients', {
        method: 'POST',
        body,
      });
      await navigate(`/taller/clientes/${result.client.id}`, {
        replace: true,
        state: { notice: noticeFor(result) },
      });
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <TextLink to="/taller/clientes">Volver a clientes</TextLink>
      <h1 className="text-2xl font-semibold">Registrar cliente</h1>
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormField
          label="Nombre"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <FormField
          label="Correo"
          type="email"
          autoComplete="off"
          hint="Le enviaremos una invitación para crear su contraseña"
          error={errors.email?.message}
          {...register('email')}
        />
        <FormField
          label="Teléfono (opcional)"
          type="tel"
          autoComplete="off"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <FormAlert>{errors.root?.message}</FormAlert>
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Registrando…' : 'Registrar cliente'}
        </Button>
      </form>
    </section>
  );
}
