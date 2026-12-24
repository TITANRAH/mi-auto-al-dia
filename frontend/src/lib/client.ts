export type Client = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: 'INVITADO' | 'ACTIVO' | 'INACTIVO';
};

export const CLIENT_STATUS: Record<Client['status'], string> = {
  INVITADO: 'Invitado',
  ACTIVO: 'Activo',
  INACTIVO: 'Inactivo',
};
