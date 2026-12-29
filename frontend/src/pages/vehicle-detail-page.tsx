import { useState } from 'react';
import { useParams } from 'react-router';
import { FormAlert } from '../components/form-alert';
import { LoadState } from '../components/load-state';
import { TextLink } from '../components/text-link';
import { VehicleForm } from '../components/vehicle-form';
import { VehicleOrders } from '../components/vehicle-orders';
import { apiRequest } from '../lib/api-client';
import { useApiData } from '../lib/use-api-data';
import type { Brand, Vehicle } from '../lib/vehicle';

export function VehicleDetailPage() {
  const { id } = useParams();
  const vehicle = useApiData<Vehicle>(`/vehicles/${id}`);
  const brands = useApiData<Brand[]>('/brands');

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <TextLink to="/taller/vehiculos">Volver a vehículos</TextLink>
      {vehicle.data && brands.data ? (
        <VehicleEditor
          key={vehicle.data.id}
          initialVehicle={vehicle.data}
          brands={brands.data}
        />
      ) : (
        <LoadState
          error={vehicle.error ?? brands.error}
          onRetry={() => {
            vehicle.retry();
            brands.retry();
          }}
        />
      )}
    </section>
  );
}

type VehicleEditorProps = { initialVehicle: Vehicle; brands: Brand[] };

function VehicleEditor({ initialVehicle, brands }: VehicleEditorProps) {
  const [vehicle, setVehicle] = useState(initialVehicle);
  const [notice, setNotice] = useState('');

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">{vehicle.plate}</h1>
        <p className="text-muted-foreground">
          Cliente:{' '}
          <TextLink to={`/taller/clientes/${vehicle.client.id}`}>
            {vehicle.client.name}
          </TextLink>
        </p>
      </div>
      <FormAlert tone="info">{notice}</FormAlert>
      <VehicleForm
        brands={brands}
        vehicle={vehicle}
        submitLabel="Guardar cambios"
        onSave={async (body) => {
          setNotice('');
          setVehicle(
            await apiRequest<Vehicle>(`/vehicles/${vehicle.id}`, {
              method: 'PATCH',
              body,
            }),
          );
          setNotice('Datos guardados.');
        }}
      />
      <VehicleOrders vehicleId={vehicle.id} />
    </>
  );
}
