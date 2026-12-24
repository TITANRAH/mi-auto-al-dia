import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '../components/form-alert';
import { FormField } from '../components/form-field';
import { LoadState } from '../components/load-state';
import { NewPasswordFields } from '../components/new-password-fields';
import { Button } from '../components/ui/button';
import { changePasswordSchema, profileSchema } from '../lib/account-schemas';
import { ApiError, apiRequest, errorMessage } from '../lib/api-client';
import { useApiData } from '../lib/use-api-data';

type Profile = { name: string; email: string; phone: string | null };

export function ProfilePage() {
  const { data, error, retry } = useApiData<Profile>('/auth/me');

  return (
    <section className="mx-auto max-w-sm space-y-8">
      <h1 className="text-2xl font-semibold">Mi perfil</h1>
      {data ? (
        <>
          <ProfileForm profile={data} />
          <ChangePasswordForm />
        </>
      ) : (
        <LoadState error={error} onRetry={retry} />
      )}
    </section>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const [notice, setNotice] = useState('');
  const { register, handleSubmit, setError, reset, formState } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: profile.name, phone: profile.phone ?? '' },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (body) => {
    setNotice('');
    try {
      const saved = await apiRequest<Profile>('/auth/me', {
        method: 'PATCH',
        body,
      });
      reset({ name: saved.name, phone: saved.phone ?? '' });
      setNotice('Datos guardados.');
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormField
        label="Nombre"
        autoComplete="name"
        error={errors.name?.message}
        {...register('name')}
      />
      <FormField
        label="Teléfono (opcional)"
        type="tel"
        autoComplete="tel"
        error={errors.phone?.message}
        {...register('phone')}
      />
      <FormField
        label="Correo"
        type="email"
        hint="El correo no se puede cambiar"
        defaultValue={profile.email}
        disabled
      />
      <FormAlert>{errors.root?.message}</FormAlert>
      <FormAlert tone="info">{notice}</FormAlert>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Guardando…' : 'Guardar datos'}
      </Button>
    </form>
  );
}

function ChangePasswordForm() {
  const [notice, setNotice] = useState('');
  const { register, handleSubmit, setError, reset, formState } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', password: '', confirmation: '' },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async ({ currentPassword, password }) => {
    setNotice('');
    try {
      await apiRequest('/auth/me/password', {
        method: 'PUT',
        body: { currentPassword, newPassword: password },
      });
      reset();
      setNotice('Contraseña cambiada.');
    } catch (error) {
      const wrongPassword = error instanceof ApiError && error.status === 400;
      setError(wrongPassword ? 'currentPassword' : 'root', {
        message: errorMessage(error),
      });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <h2 className="text-lg font-semibold">Contraseña</h2>
      <FormField
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <NewPasswordFields
        label="Contraseña nueva"
        password={register('password')}
        confirmation={register('confirmation')}
        passwordError={errors.password?.message}
        confirmationError={errors.confirmation?.message}
      />
      <FormAlert>{errors.root?.message}</FormAlert>
      <FormAlert tone="info">{notice}</FormAlert>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Cambiando…' : 'Cambiar contraseña'}
      </Button>
    </form>
  );
}
