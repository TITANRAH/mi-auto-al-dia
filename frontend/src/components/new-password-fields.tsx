import type { UseFormRegisterReturn } from 'react-hook-form';
import { FormField } from './form-field';

type NewPasswordFieldsProps = {
  label: string;
  password: UseFormRegisterReturn;
  confirmation: UseFormRegisterReturn;
  passwordError?: string;
  confirmationError?: string;
};

export function NewPasswordFields({
  label,
  password,
  confirmation,
  passwordError,
  confirmationError,
}: NewPasswordFieldsProps) {
  return (
    <>
      <FormField
        label={label}
        type="password"
        autoComplete="new-password"
        hint="De 8 a 72 caracteres, con al menos una letra y un número"
        error={passwordError}
        {...password}
      />
      <FormField
        label="Repite la contraseña"
        type="password"
        autoComplete="new-password"
        error={confirmationError}
        {...confirmation}
      />
    </>
  );
}
