import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { errorMessage } from '../lib/api-client';
import type { DiagnosticType } from '../lib/diagnostic-type';
import { diagnosticTypeSchema } from '../lib/workshop-schemas';
import { FormAlert } from './form-alert';
import { FormField } from './form-field';
import { Button } from './ui/button';

type DiagnosticTypeFormProps = {
  diagnosticType?: DiagnosticType;
  submitLabel: string;
  onSave: (data: { name: string; price: number }) => Promise<void>;
};

export function DiagnosticTypeForm({
  diagnosticType,
  submitLabel,
  onSave,
}: DiagnosticTypeFormProps) {
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(diagnosticTypeSchema),
    defaultValues: {
      name: diagnosticType?.name ?? '',
      price: String(diagnosticType?.price ?? ''),
    },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (data) => {
    try {
      await onSave(data);
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormField
        label="Nombre"
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <FormField
        label="Precio"
        inputMode="numeric"
        autoComplete="off"
        hint="En pesos, solo números. Por ejemplo: 15000"
        error={errors.price?.message}
        {...register('price')}
      />
      <FormAlert>{errors.root?.message}</FormAlert>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Guardando…' : submitLabel}
      </Button>
    </form>
  );
}
