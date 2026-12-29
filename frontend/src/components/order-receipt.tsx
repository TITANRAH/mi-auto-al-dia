import { formatPrice } from '../lib/diagnostic-type';
import { formatDateTime, formatMileage, type Order } from '../lib/order';

const MISSING = 'No informado';

export function OrderReceipt({ order }: { order: Order }) {
  const { workshop, client, vehicle, diagnostic } = order;
  const rows = [
    ['Fecha de ingreso', formatDateTime(order.receivedAt)],
    ['Cliente', client.name],
    ['Teléfono del cliente', client.phone ?? MISSING],
    ['Patente', vehicle.plate],
    ['Vehículo', `${vehicle.brand} ${vehicle.model} ${vehicle.year}`],
    ['Color', vehicle.color ?? MISSING],
    ['Kilometraje', formatMileage(order.mileage)],
    ['Diagnóstico', `${diagnostic.name}: ${formatPrice(diagnostic.value)}`],
    ['Problema informado', order.reportedProblem],
    ['Estado de recepción', order.receptionNotes ?? 'Sin observaciones'],
  ];

  return (
    <div className="hidden text-sm print:block">
      <p className="text-lg font-semibold">{workshop.name}</p>
      <p>{`RUT ${workshop.rut}`}</p>
      <p>{workshop.address}</p>
      <p>{`Teléfono ${workshop.phone}`}</p>
      <h2 className="mt-6 text-xl font-semibold">
        {`Orden de trabajo N.º ${order.id}`}
      </h2>
      <table className="mt-4 w-full table-fixed border-collapse text-left align-top">
        <tbody>
          {rows.map(([term, value]) => (
            <tr key={term} className="border-y">
              <th scope="row" className="w-1/3 py-2 pr-4 align-top font-medium">
                {term}
              </th>
              <td className="py-2 break-words whitespace-pre-line">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-20 grid break-inside-avoid grid-cols-2 gap-12 text-center">
        <p className="border-t border-foreground pt-2">Firma del cliente</p>
        <p className="border-t border-foreground pt-2">Firma del taller</p>
      </div>
    </div>
  );
}
