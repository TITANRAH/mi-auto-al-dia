export interface SeedOrderStatus {
  id_estado: number;
  nombre: string;
  posicion: number;
}

export interface SeedRegion {
  codigo_cut: string;
  nombre: string;
  comunas: string[];
}

export interface SeedBrand {
  nombre: string;
  modelos: string[];
}

export interface SeedWorkshop {
  nombre: string;
  rut: string;
  direccion: string;
  telefono: string;
  correo: string;
  comuna: string;
  region: string;
}

export interface SeedDiagnosticType {
  nombre: string;
  precio: number;
}

export interface SeedVehicle {
  patente: string;
  marca: string;
  modelo: string;
  anio: number;
  color: string | null;
}

export interface SeedUser {
  nombre: string;
  correo: string;
  telefono: string | null;
  rol: 'TALLER' | 'CLIENTE';
  estado: 'INVITADO' | 'ACTIVO' | 'INACTIVO';
  contrasena: 'SEED_PASSWORD' | null;
}

export interface SeedClient extends SeedUser {
  vehiculos: SeedVehicle[];
}

export interface SeedData {
  fuente_territorio: string;
  estado_orden: SeedOrderStatus[];
  regiones: SeedRegion[];
  marcas: SeedBrand[];
  taller: SeedWorkshop;
  tipo_diagnostico: SeedDiagnosticType[];
  usuarios_taller: SeedUser[];
  clientes_demo: SeedClient[];
}
