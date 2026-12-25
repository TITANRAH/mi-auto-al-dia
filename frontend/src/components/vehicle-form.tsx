import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { errorMessage } from '../lib/api-client';
import type { Brand, Vehicle } from '../lib/vehicle';
import { vehicleSchema } from '../lib/workshop-schemas';
import { FormAlert } from './form-alert';
import { FormField } from './form-field';
import { FormSelect } from './form-select';
import { Button } from './ui/button';

export type VehicleData = {
  plate: string;
  modelId: number;
  year: number;
  color: string | null;
};

type VehicleFormProps = {
  brands: Brand[];
  vehicle?: Vehicle;
  submitLabel: string;
  onSave: (data: VehicleData) => Promise<void>;
};

export function VehicleForm({
  brands,
  vehicle,
  submitLabel,
  onSave,
}: VehicleFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    reset,
    control,
    formState,
  } = useForm({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      plate: vehicle?.plate ?? '',
      brandId: String(vehicle?.brand.id ?? ''),
      modelId: String(vehicle?.model.id ?? ''),
      year: String(vehicle?.year ?? ''),
      color: vehicle?.color ?? '',
    },
  });
  const { errors, isSubmitting } = formState;
  const brandId = useWatch({ control, name: 'brandId' });
  const brand = brands.find(({ id }) => String(id) === brandId);

  const submit = handleSubmit(async ({ brandId: savedBrandId, ...data }) => {
    try {
      await onSave(data);
      reset({
        plate: data.plate,
        brandId: String(savedBrandId),
        modelId: String(data.modelId),
        year: String(data.year),
        color: data.color ?? '',
      });
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {vehicle?.hasOrders ? (
        <FormField
          label="Patente"
          hint="El vehículo ya tiene órdenes: la patente no se puede cambiar"
          defaultValue={vehicle.plate}
          disabled
        />
      ) : (
        <FormField
          label="Patente"
          autoComplete="off"
          autoCapitalize="characters"
          hint="Por ejemplo: KXTR21 o BB1234"
          error={errors.plate?.message}
          {...register('plate')}
        />
      )}
      <FormSelect
        label="Marca"
        placeholder="Elige una marca"
        options={brands}
        error={errors.brandId?.message}
        {...register('brandId', {
          onChange: () => setValue('modelId', ''),
        })}
      />
      <FormSelect
        label="Modelo"
        placeholder="Elige un modelo"
        options={brand?.models ?? []}
        error={errors.modelId?.message}
        disabled={!brand}
        {...register('modelId')}
      />
      <FormField
        label="Año"
        inputMode="numeric"
        autoComplete="off"
        error={errors.year?.message}
        {...register('year')}
      />
      <FormField
        label="Color (opcional)"
        autoComplete="off"
        error={errors.color?.message}
        {...register('color')}
      />
      <FormAlert>{errors.root?.message}</FormAlert>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Guardando…' : submitLabel}
      </Button>
    </form>
  );
}
