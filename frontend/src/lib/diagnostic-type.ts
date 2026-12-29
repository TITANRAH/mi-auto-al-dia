import { formatNumber } from './utils';

export type DiagnosticType = {
  id: number;
  name: string;
  price: number;
  active: boolean;
};

export function formatPrice(price: number): string {
  return `$${formatNumber(price)}`;
}

export function sortDiagnosticTypes(types: DiagnosticType[]): DiagnosticType[] {
  return [...types].sort(
    (a, b) =>
      Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, 'es'),
  );
}
