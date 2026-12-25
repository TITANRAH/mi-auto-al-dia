import { Link } from 'react-router';
import { useApiData } from '../lib/use-api-data';
import type { Vehicle } from '../lib/vehicle';
import { LoadState } from './load-state';
import { TextLink } from './text-link';
import { Button } from './ui/button';

export function ClientVehicles({ clientId }: { clientId: number }) {
  const { data, error, retry } = useApiData<Vehicle[]>(
    `/clients/${clientId}/vehicles`,
  );

  return (
    <div className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-semibold">Vehículos</h2>
      {!data && <LoadState error={error} onRetry={retry} />}
      {data?.length === 0 && (
        <p className="text-sm">Este cliente aún no tiene vehículos</p>
      )}
      {data && data.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {data.map((vehicle) => (
            <li key={vehicle.id} className="grid gap-1 p-3 text-sm">
              <TextLink to={`/taller/vehiculos/${vehicle.id}`}>
                {vehicle.plate}
              </TextLink>
              <span className="break-words">
                {vehicle.brand.name} {vehicle.model.name}, {vehicle.year}
                {vehicle.color && `, ${vehicle.color}`}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Button asChild variant="outline">
        <Link to={`/taller/clientes/${clientId}/vehiculos/nuevo`}>
          Registrar vehículo
        </Link>
      </Button>
    </div>
  );
}
