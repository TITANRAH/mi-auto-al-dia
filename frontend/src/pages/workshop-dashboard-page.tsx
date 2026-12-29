import { LoadState } from '../components/load-state';
import { Pagination } from '../components/pagination';
import { TextLink } from '../components/text-link';
import { formatDateTime, type OrderSummary } from '../lib/order';
import { useApiData } from '../lib/use-api-data';
import { useListParams } from '../lib/use-list-params';

type OrdersResponse = {
  items: OrderSummary[];
  total: number;
  page: number;
  pageSize: number;
};

export function WorkshopDashboardPage() {
  const { page, goTo } = useListParams();
  const { data, error, retry } = useApiData<OrdersResponse>(
    `/orders?page=${page}`,
  );

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Panel del taller</h1>
      <h2 className="text-lg font-semibold">Órdenes abiertas</h2>
      {!data && <LoadState error={error} onRetry={retry} />}
      {data?.total === 0 && (
        <p role="status">
          No tienes órdenes abiertas. Regístralas desde la ficha de un vehículo.
        </p>
      )}
      {data && data.total > 0 && (
        <>
          <ul className="divide-y rounded-lg border">
            {data.items.map((order) => (
              <li
                key={order.id}
                className="grid gap-1 p-3 text-sm sm:grid-cols-[1.5fr_1fr_3fr_2fr_2fr] sm:items-center sm:gap-4"
              >
                <TextLink to={`/taller/ordenes/${order.id}`}>
                  {`Orden N.º ${order.id}`}
                </TextLink>
                <span>{order.vehicle.plate}</span>
                <span className="min-w-0 break-words">{order.client.name}</span>
                <span>{order.status.name}</span>
                <span>{formatDateTime(order.receivedAt)}</span>
              </li>
            ))}
          </ul>
          <Pagination {...data} onPage={(next) => goTo('', next)} />
        </>
      )}
    </section>
  );
}
