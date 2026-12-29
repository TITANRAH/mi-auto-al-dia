import { formatNumber } from './utils';

export const RECEIVED_STATUS_ID = 1;
export const DELIVERED_STATUS_ID = 7;

export type OrderSummary = {
  id: number;
  receivedAt: string;
  status: { id: number; name: string };
  vehicle: { id: number; plate: string };
  client: { id: number; name: string };
};

export type Order = {
  id: number;
  receivedAt: string;
  status: { id: number; name: string };
  mileage: number;
  reportedProblem: string;
  receptionNotes: string | null;
  diagnostic: { name: string; value: number };
  vehicle: {
    id: number;
    plate: string;
    brand: string;
    model: string;
    year: number;
    color: string | null;
  };
  client: { id: number; name: string; phone: string | null };
  workshop: { name: string; rut: string; address: string; phone: string };
};

const chileDateTime = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function formatDateTime(isoDate: string): string {
  return chileDateTime.format(new Date(isoDate));
}

export function formatMileage(mileage: number): string {
  return `${formatNumber(mileage)} km`;
}
