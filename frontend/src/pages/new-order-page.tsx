import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import { FormAlert } from '../components/form-alert';
import { FormSelect } from '../components/form-select';
import { LoadState } from '../components/load-state';
import { OrderFields } from '../components/order-fields';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { apiRequest, errorMessage } from '../lib/api-client';
import { formatPrice, type DiagnosticType } from '../lib/diagnostic-type';
import type { Order } from '../lib/order';
import { orderSchema } from '../lib/order-schemas';
import { useApiData } from '../lib/use-api-data';
import type { Vehicle } from '../lib/vehicle';

export function NewOrderPage() {
  const { id } = useParams();
  const vehicle = useApiData<Vehicle>(`/vehicles/${id}`);
  const types = useApiData<DiagnosticType[]>('/diagnostic-types');

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <TextLink to={`/taller/vehiculos/${id}`}>Volver al vehículo</TextLink>
      <h1 className="text-2xl font-semibold">Registrar orden</h1>
      {vehicle.data && types.data ? (
        <>
          <VehicleSummary vehicle={vehicle.data} />
          <OrderForm
            vehicleId={vehicle.data.id}
            diagnosticTypes={types.data.filter(({ active }) => active)}
          />
        </>
      ) : (
        <LoadState
          error={vehicle.error ?? types.error}
          onRetry={() => {
            vehicle.retry();
            types.retry();
          }}
        />
      )}
    </section>
  );
}

function VehicleSummary({ vehicle }: { vehicle: Vehicle }) {
  return (
    <div className="space-y-1 rounded-lg border bg-muted p-4">
      <p className="text-3xl font-bold tracking-widest">{vehicle.plate}</p>
      <p>{`${vehicle.brand.name} ${vehicle.model.name} ${vehicle.year}`}</p>
      <p className="break-words">{`Cliente: ${vehicle.client.name}`}</p>
    </div>
  );
}

type OrderFormProps = { vehicleId: number; diagnosticTypes: DiagnosticType[] };

function OrderForm({ vehicleId, diagnosticTypes }: OrderFormProps) {
  const navigate = useNavigate();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      diagnosticTypeId: '',
      mileage: '',
      reportedProblem: '',
      receptionNotes: '',
    },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (body) => {
    try {
      const order = await apiRequest<Order>(`/vehicles/${vehicleId}/orders`, {
        method: 'POST',
        body,
      });
      await navigate(`/taller/ordenes/${order.id}`, {
        replace: true,
        state: { notice: 'Orden registrada.' },
      });
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  if (diagnosticTypes.length === 0) {
    return (
      <div className="space-y-2">
        <p>Necesitas al menos un diagnóstico activo para registrar órdenes</p>
        <TextLink to="/taller/diagnosticos">Ir a mis diagnósticos</TextLink>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormSelect
        label="Tipo de diagnóstico"
        placeholder="Elige un diagnóstico"
        options={diagnosticTypes.map(({ id, name, price }) => ({
          id,
          name: `${name}: ${formatPrice(price)}`,
        }))}
        error={errors.diagnosticTypeId?.message}
        {...register('diagnosticTypeId')}
      />
      <OrderFields
        mileage={register('mileage')}
        reportedProblem={register('reportedProblem')}
        receptionNotes={register('receptionNotes')}
        errors={errors}
      />
      <FormAlert>{errors.root?.message}</FormAlert>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Guardando…' : 'Registrar orden'}
      </Button>
    </form>
  );
}
