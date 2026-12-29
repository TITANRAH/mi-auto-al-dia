import { Link } from 'react-router';
import {
  DELIVERED_STATUS_ID,
  formatDateTime,
  type OrderSummary,
} from '../lib/order';
import { useApiData } from '../lib/use-api-data';
import { LoadState } from './load-state';
import { TextLink } from './text-link';
import { Button } from './ui/button';

export function VehicleOrders({ vehicleId }: { vehicleId: number }) {
  const { data, error, retry } = useApiData<OrderSummary[]>(
    `/vehicles/${vehicleId}/orders`,
  );
  const canRegister = data?.every(
    ({ status }) => status.id === DELIVERED_STATUS_ID,
  );

  return (
    <div className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-semibold">Órdenes</h2>
      {!data && <LoadState error={error} onRetry={retry} />}
      {data?.length === 0 && (
        <p className="text-sm">Este vehículo aún no tiene órdenes</p>
      )}
      {data && data.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {data.map((order) => (
            <li key={order.id} className="grid gap-1 p-3 text-sm">
              <TextLink to={`/taller/ordenes/${order.id}`}>
                {`Orden N.º ${order.id}`}
              </TextLink>
              <span>{order.status.name}</span>
              <span>{formatDateTime(order.receivedAt)}</span>
            </li>
          ))}
        </ul>
      )}
      {canRegister && (
        <Button asChild variant="outline">
          <Link to={`/taller/vehiculos/${vehicleId}/ordenes/nueva`}>
            Nueva orden
          </Link>
        </Button>
      )}
    </div>
  );
}
