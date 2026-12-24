import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { FormAlert } from '../components/form-alert';
import { LoadState } from '../components/load-state';
import { NewPasswordFields } from '../components/new-password-fields';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { newPasswordSchema } from '../lib/account-schemas';
import { CONNECTION_ERROR, apiRequest, errorMessage } from '../lib/api-client';
import { useAccessLink } from '../lib/use-access-link';
import { useAuth } from '../session/session-context';

export function NewPasswordPage() {
  const { token, status, retry } = useAccessLink('RECUPERACION');

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <h1 className="text-2xl font-semibold">Crear contraseña nueva</h1>
      {status === 'valid' && <NewPasswordForm token={token} />}
      {status === 'invalid' && (
        <>
          <FormAlert>El enlace no es válido o ya venció</FormAlert>
          <RequestAnotherLink />
        </>
      )}
      {status === 'checking' && <LoadState onRetry={retry} />}
      {status === 'unreachable' && (
        <LoadState error={CONNECTION_ERROR} onRetry={retry} />
      )}
    </section>
  );
}

function RequestAnotherLink() {
  return <TextLink to="/recuperar-contrasena">Pedir otro enlace</TextLink>;
}

function NewPasswordForm({ token }: { token: string }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirmation: '' },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async ({ password }) => {
    try {
      await apiRequest('/auth/password-reset', {
        method: 'POST',
        body: { token, password },
        auth: false,
      });
      logout();
      await navigate('/iniciar-sesion', {
        replace: true,
        state: { notice: 'Contraseña guardada. Ya puedes iniciar sesión.' },
      });
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <NewPasswordFields
        label="Contraseña nueva"
        password={register('password')}
        confirmation={register('confirmation')}
        passwordError={errors.password?.message}
        confirmationError={errors.confirmation?.message}
      />
      {errors.root && (
        <>
          <FormAlert>{errors.root.message}</FormAlert>
          <RequestAnotherLink />
        </>
      )}
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? 'Guardando…' : 'Guardar contraseña'}
      </Button>
    </form>
  );
}
