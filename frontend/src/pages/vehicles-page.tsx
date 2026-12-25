import { LoadState } from '../components/load-state';
import { Pagination } from '../components/pagination';
import { SearchForm } from '../components/search-form';
import { TextLink } from '../components/text-link';
import { useApiData } from '../lib/use-api-data';
import { useListParams } from '../lib/use-list-params';
import type { Vehicle } from '../lib/vehicle';

type VehiclesResponse = {
  items: Vehicle[];
  total: number;
  page: number;
  pageSize: number;
};

export function VehiclesPage() {
  const { search, query, goTo } = useListParams();
  const { data, error, retry } = useApiData<VehiclesResponse>(
    `/vehicles?${query}`,
  );

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Vehículos</h1>
      <SearchForm
        label="Buscar por patente o cliente"
        search={search}
        onSearch={(text) => goTo(text, 1)}
      />
      {!data && <LoadState error={error} onRetry={retry} />}
      {data?.total === 0 && (
        <p role="status">
          {search
            ? 'No encontramos vehículos con esa búsqueda'
            : 'Aún no tienes vehículos registrados. Regístralos desde la ficha de un cliente.'}
        </p>
      )}
      {data && data.total > 0 && (
        <>
          <ul className="divide-y rounded-lg border">
            {data.items.map((vehicle) => (
              <li
                key={vehicle.id}
                className="grid gap-1 p-3 text-sm sm:grid-cols-[1fr_3fr_1fr_1fr_3fr] sm:items-center sm:gap-4"
              >
                <TextLink to={`/taller/vehiculos/${vehicle.id}`}>
                  {vehicle.plate}
                </TextLink>
                <span>
                  {vehicle.brand.name} {vehicle.model.name}
                </span>
                <span>{vehicle.year}</span>
                <span className="break-words">
                  {vehicle.color ?? 'Sin color'}
                </span>
                <span className="break-words">{vehicle.client.name}</span>
              </li>
            ))}
          </ul>
          <Pagination {...data} onPage={(page) => goTo(search, page)} />
        </>
      )}
    </section>
  );
}
