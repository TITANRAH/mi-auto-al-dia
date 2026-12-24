import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Navigate } from 'react-router';
import { FormAlert } from '../components/form-alert';
import { FormField } from '../components/form-field';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { loginSchema } from '../lib/account-schemas';
import { errorMessage } from '../lib/api-client';
import { useNotice } from '../lib/use-notice';
import { homePathFor } from '../routes/home-path';
import { useAuth, useSession } from '../session/session-context';

export function LoginPage() {
  const session = useSession();
  const notice = useNotice();
  const { login, sessionExpired } = useAuth();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const { errors, isSubmitting } = formState;

  if (session) return <Navigate to={homePathFor(session.role)} replace />;

  const submit = handleSubmit(async ({ email, password }) => {
    try {
      await login(email, password);
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <h1 className="text-2xl font-semibold">Iniciar sesión</h1>
      {sessionExpired && (
        <FormAlert tone="info">
          Tu sesión expiró. Inicia sesión nuevamente.
        </FormAlert>
      )}
      <FormAlert tone="info">{notice}</FormAlert>
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormField
          label="Correo"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <FormField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormAlert>{errors.root?.message}</FormAlert>
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Ingresando…' : 'Ingresar'}
        </Button>
      </form>
      <TextLink to="/recuperar-contrasena">¿Olvidaste tu contraseña?</TextLink>
    </section>
  );
}
