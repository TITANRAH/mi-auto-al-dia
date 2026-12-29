import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useParams } from 'react-router';
import { FormAlert } from '../components/form-alert';
import { LoadState } from '../components/load-state';
import { OrderFields } from '../components/order-fields';
import { OrderReceipt } from '../components/order-receipt';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { apiRequest, errorMessage } from '../lib/api-client';
import { formatPrice } from '../lib/diagnostic-type';
import {
  RECEIVED_STATUS_ID,
  formatDateTime,
  formatMileage,
  type Order,
} from '../lib/order';
import { updateOrderSchema } from '../lib/order-schemas';
import { useApiData } from '../lib/use-api-data';
import { useNotice } from '../lib/use-notice';

export function OrderDetailPage() {
  const { id } = useParams();
  const { data, error, retry } = useApiData<Order>(`/orders/${id}`);

  return (
    <section className="mx-auto max-w-sm print:max-w-none">
      {data ? (
        <OrderView key={data.id} initialOrder={data} />
      ) : (
        <LoadState error={error} onRetry={retry} />
      )}
    </section>
  );
}

function OrderView({ initialOrder }: { initialOrder: Order }) {
  const [order, setOrder] = useState(initialOrder);
  const [notice, setNotice] = useState(useNotice() ?? '');
  const [correcting, setCorrecting] = useState(false);

  return (
    <>
      <OrderReceipt order={order} />
      <div className="space-y-6 print:hidden">
        <TextLink to={`/taller/vehiculos/${order.vehicle.id}`}>
          Volver al vehículo
        </TextLink>
        <h1 className="text-2xl font-semibold">{`Orden N.º ${order.id}`}</h1>
        <FormAlert tone="info">{notice}</FormAlert>
        {correcting ? (
          <CorrectionForm
            order={order}
            onCancel={() => setCorrecting(false)}
            onSaved={(saved) => {
              setOrder(saved);
              setCorrecting(false);
              setNotice('Datos guardados.');
            }}
          />
        ) : (
          <>
            <OrderData order={order} />
            <div className="flex gap-2">
              <Button onClick={() => window.print()}>Imprimir</Button>
              {order.status.id === RECEIVED_STATUS_ID && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setNotice('');
                    setCorrecting(true);
                  }}
                >
                  Corregir orden
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}

function OrderData({ order }: { order: Order }) {
  const { vehicle, client, diagnostic } = order;

  return (
    <dl className="space-y-4">
      <Datum term="Estado">{order.status.name}</Datum>
      <Datum term="Ingreso">{formatDateTime(order.receivedAt)}</Datum>
      <Datum term="Cliente">{client.name}</Datum>
      <Datum term="Vehículo">
        {[
          vehicle.plate,
          `${vehicle.brand} ${vehicle.model} ${vehicle.year}`,
          vehicle.color,
        ]
          .filter(Boolean)
          .join(', ')}
      </Datum>
      <Datum term="Kilometraje">{formatMileage(order.mileage)}</Datum>
      <Datum term="Diagnóstico">
        {`${diagnostic.name}: ${formatPrice(diagnostic.value)}`}
      </Datum>
      <Datum term="Problema informado">{order.reportedProblem}</Datum>
      <Datum term="Estado de recepción">
        {order.receptionNotes ?? 'Sin observaciones'}
      </Datum>
    </dl>
  );
}

function Datum({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="break-words whitespace-pre-line">{children}</dd>
    </div>
  );
}

type CorrectionFormProps = {
  order: Order;
  onSaved: (order: Order) => void;
  onCancel: () => void;
};

function CorrectionForm({ order, onSaved, onCancel }: CorrectionFormProps) {
  const { register, handleSubmit, setError, setFocus, formState } = useForm({
    resolver: zodResolver(updateOrderSchema),
    defaultValues: {
      mileage: String(order.mileage),
      reportedProblem: order.reportedProblem,
      receptionNotes: order.receptionNotes ?? '',
    },
  });
  const { errors, isSubmitting } = formState;

  useEffect(() => setFocus('mileage'), [setFocus]);

  const submit = handleSubmit(async (body) => {
    try {
      onSaved(
        await apiRequest<Order>(`/orders/${order.id}`, {
          method: 'PATCH',
          body,
        }),
      );
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <OrderFields
        mileage={register('mileage')}
        reportedProblem={register('reportedProblem')}
        receptionNotes={register('receptionNotes')}
        errors={errors}
      />
      <FormAlert>{errors.root?.message}</FormAlert>
      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
