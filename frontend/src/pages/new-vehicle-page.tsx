import { useNavigate, useParams } from 'react-router';
import { LoadState } from '../components/load-state';
import { TextLink } from '../components/text-link';
import { VehicleForm } from '../components/vehicle-form';
import { apiRequest } from '../lib/api-client';
import type { Client } from '../lib/client';
import { useApiData } from '../lib/use-api-data';
import type { Brand } from '../lib/vehicle';

export function NewVehiclePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const clientPage = `/taller/clientes/${id}`;
  const client = useApiData<Client>(`/clients/${id}`);
  const brands = useApiData<Brand[]>('/brands');

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <TextLink to={clientPage}>Volver al cliente</TextLink>
      <div>
        <h1 className="text-2xl font-semibold">Registrar vehículo</h1>
        {client.data && (
          <p className="break-words text-muted-foreground">
            Cliente: {client.data.name}
          </p>
        )}
      </div>
      {client.data && brands.data ? (
        <VehicleForm
          brands={brands.data}
          submitLabel="Registrar vehículo"
          onSave={async (body) => {
            await apiRequest(`/clients/${id}/vehicles`, {
              method: 'POST',
              body,
            });
            await navigate(clientPage, {
              replace: true,
              state: { notice: 'Vehículo registrado.' },
            });
          }}
        />
      ) : (
        <LoadState
          error={client.error ?? brands.error}
          onRetry={() => {
            client.retry();
            brands.retry();
          }}
        />
      )}
    </section>
  );
}
