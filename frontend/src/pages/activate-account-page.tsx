import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { FormAlert } from '../components/form-alert';
import { LoadState } from '../components/load-state';
import { NewPasswordFields } from '../components/new-password-fields';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import { Label } from '../components/ui/label';
import { activationSchema } from '../lib/account-schemas';
import { CONNECTION_ERROR, apiRequest, errorMessage } from '../lib/api-client';
import { useAccessLink } from '../lib/use-access-link';
import { useAuth } from '../session/session-context';

export function ActivateAccountPage() {
  const { token, status, retry } = useAccessLink('INVITACION');

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <h1 className="text-2xl font-semibold">Crear tu cuenta</h1>
      {status === 'valid' && <ActivationForm token={token} />}
      {status === 'invalid' && (
        <FormAlert>
          El enlace no es válido o ya venció. Pide a tu taller que te envíe otra
          invitación.
        </FormAlert>
      )}
      {status === 'checking' && <LoadState onRetry={retry} />}
      {status === 'unreachable' && (
        <LoadState error={CONNECTION_ERROR} onRetry={retry} />
      )}
    </section>
  );
}

function ActivationForm({ token }: { token: string }) {
  const consentId = useId();
  const consentErrorId = `${consentId}-error`;
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { control, register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(activationSchema),
    defaultValues: { password: '', confirmation: '', acceptsDataUse: false },
  });
  const { errors, isSubmitting } = formState;
  const consentError = errors.acceptsDataUse?.message;

  const submit = handleSubmit(async ({ password, acceptsDataUse }) => {
    try {
      await apiRequest('/auth/account-activation', {
        method: 'POST',
        body: { token, password, acceptsDataUse },
        auth: false,
      });
      logout();
      await navigate('/iniciar-sesion', {
        replace: true,
        state: { notice: 'Cuenta creada. Ya puedes iniciar sesión.' },
      });
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <NewPasswordFields
        label="Contraseña"
        password={register('password')}
        confirmation={register('confirmation')}
        passwordError={errors.password?.message}
        confirmationError={errors.confirmation?.message}
      />
      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <Controller
            control={control}
            name="acceptsDataUse"
            render={({ field }) => (
              <Checkbox
                id={consentId}
                ref={field.ref}
                checked={field.value}
                onBlur={field.onBlur}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                aria-invalid={Boolean(consentError)}
                aria-describedby={consentError ? consentErrorId : undefined}
              />
            )}
          />
          <Label htmlFor={consentId} className="leading-snug">
            Acepto que mi taller use mis datos personales para informarme sobre
            mis vehículos y órdenes
          </Label>
        </div>
        {consentError && (
          <p id={consentErrorId} className="text-sm text-destructive">
            {consentError}
          </p>
        )}
      </div>
      <FormAlert>{errors.root?.message}</FormAlert>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? 'Creando…' : 'Crear cuenta'}
      </Button>
    </form>
  );
}
