import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useParams } from 'react-router';
import { ClientVehicles } from '../components/client-vehicles';
import { FormAlert } from '../components/form-alert';
import { FormField } from '../components/form-field';
import { LoadState } from '../components/load-state';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { clientSchema } from '../lib/account-schemas';
import { apiRequest, errorMessage } from '../lib/api-client';
import { CLIENT_STATUS, type Client } from '../lib/client';
import { useApiData } from '../lib/use-api-data';
import { useNotice } from '../lib/use-notice';

type UpdatedClient = { client: Client; emailSent: boolean | null };

function savedNotice(emailSent: boolean | null): string {
  if (emailSent === null) return 'Datos guardados.';
  return emailSent
    ? 'Datos guardados. Enviamos la invitación al correo nuevo.'
    : 'Datos guardados, pero no pudimos enviar la invitación.';
}

export function ClientDetailPage() {
  const { id } = useParams();
  const { data, error, retry } = useApiData<Client>(`/clients/${id}`);

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <TextLink to="/taller/clientes">Volver a clientes</TextLink>
      {data ? (
        <ClientForm key={data.id} initialClient={data} />
      ) : (
        <LoadState error={error} onRetry={retry} />
      )}
    </section>
  );
}

function ClientForm({ initialClient }: { initialClient: Client }) {
  const [client, setClient] = useState(initialClient);
  const [notice, setNotice] = useState(useNotice() ?? '');
  const { register, handleSubmit, setError, reset, formState } = useForm({
    resolver: zodResolver(clientSchema),
    defaultValues: formValues(initialClient),
  });
  const { errors, isSubmitting } = formState;
  const isInvited = client.status === 'INVITADO';

  const submit = handleSubmit(async ({ name, phone, email }) => {
    setNotice('');
    try {
      const { client: saved, emailSent } = await apiRequest<UpdatedClient>(
        `/clients/${client.id}`,
        {
          method: 'PATCH',
          body: isInvited ? { name, phone, email } : { name, phone },
        },
      );
      setClient(saved);
      reset(formValues(saved));
      setNotice(savedNotice(emailSent));
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold break-words">{client.name}</h1>
        <p className="text-muted-foreground">
          Cuenta: {CLIENT_STATUS[client.status]}
        </p>
      </div>
      <FormAlert tone="info">{notice}</FormAlert>
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormField
          label="Nombre"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        {isInvited ? (
          <FormField
            key="editable"
            label="Correo"
            type="email"
            autoComplete="off"
            hint="Si lo cambias, enviaremos una invitación nueva"
            error={errors.email?.message}
            {...register('email')}
          />
        ) : (
          <FormField
            key="bloqueado"
            label="Correo"
            type="email"
            hint="El cliente ya activó su cuenta: el correo no se puede cambiar"
            defaultValue={client.email}
            disabled
          />
        )}
        <FormField
          label="Teléfono (opcional)"
          type="tel"
          autoComplete="off"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <FormAlert>{errors.root?.message}</FormAlert>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </form>
      {isInvited && <ResendInvitation clientId={client.id} />}
      <ClientVehicles clientId={client.id} />
    </>
  );
}

function ResendInvitation({ clientId }: { clientId: number }) {
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function resend() {
    setSending(true);
    setNotice('');
    setError('');
    try {
      const { emailSent } = await apiRequest<{ emailSent: boolean }>(
        `/clients/${clientId}/invitation`,
        { method: 'POST' },
      );
      if (emailSent) setNotice('Invitación enviada.');
      else setError('No pudimos enviar la invitación. Intenta nuevamente.');
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-3 border-t pt-6">
      <p className="text-sm text-muted-foreground">
        Este cliente aún no crea su contraseña.
      </p>
      <FormAlert>{error}</FormAlert>
      <FormAlert tone="info">{notice}</FormAlert>
      <Button variant="outline" onClick={resend} disabled={sending}>
        {sending ? 'Enviando…' : 'Reenviar invitación'}
      </Button>
    </div>
  );
}

function formValues(client: Client) {
  return {
    name: client.name,
    email: client.email,
    phone: client.phone ?? '',
  };
}
