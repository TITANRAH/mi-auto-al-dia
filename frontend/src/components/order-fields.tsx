import type { UseFormRegisterReturn } from 'react-hook-form';
import { FormField } from './form-field';
import { FormTextarea } from './form-textarea';

type FieldError = { message?: string };

type OrderFieldsProps = {
  mileage: UseFormRegisterReturn;
  reportedProblem: UseFormRegisterReturn;
  receptionNotes: UseFormRegisterReturn;
  errors: {
    mileage?: FieldError;
    reportedProblem?: FieldError;
    receptionNotes?: FieldError;
  };
};

export function OrderFields({
  mileage,
  reportedProblem,
  receptionNotes,
  errors,
}: OrderFieldsProps) {
  return (
    <>
      <FormField
        label="Kilometraje"
        inputMode="numeric"
        autoComplete="off"
        hint="Solo números. Por ejemplo: 85000"
        error={errors.mileage?.message}
        {...mileage}
      />
      <FormTextarea
        label="Problema informado"
        error={errors.reportedProblem?.message}
        {...reportedProblem}
      />
      <FormTextarea
        label="Estado de recepción (opcional)"
        error={errors.receptionNotes?.message}
        {...receptionNotes}
      />
    </>
  );
}
