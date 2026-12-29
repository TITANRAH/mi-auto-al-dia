export const brands = [
  {
    id: 1,
    name: 'Chevrolet',
    models: [{ id: 10, name: 'Sail' }],
  },
  {
    id: 2,
    name: 'Toyota',
    models: [
      { id: 20, name: 'Corolla' },
      { id: 21, name: 'Yaris' },
    ],
  },
];

export const vehicle = {
  id: 3,
  plate: 'KXTR21',
  year: 2018,
  color: 'Rojo',
  brand: { id: 2, name: 'Toyota' },
  model: { id: 21, name: 'Yaris' },
  client: { id: 7, name: 'Camila Soto' },
  hasOrders: false,
};

export const camila = {
  id: 7,
  name: 'Camila Soto',
  email: 'camila@prueba.example',
  phone: null,
  status: 'ACTIVO',
};

export const diagnosticTypes = [
  { id: 4, name: 'Diagnóstico general', price: 15000, active: true },
  { id: 5, name: 'Escáner eléctrico', price: 25000, active: true },
  { id: 6, name: 'Revisión antigua', price: 9000, active: false },
];

export const order = {
  id: 41,
  receivedAt: '2026-12-28T18:30:00.000Z',
  status: { id: 1, name: 'Recibido' },
  mileage: 85000,
  reportedProblem: 'Ruido al frenar',
  receptionNotes: null,
  diagnostic: { name: 'Diagnóstico general', value: 15000 },
  vehicle: {
    id: 3,
    plate: 'KXTR21',
    brand: 'Toyota',
    model: 'Yaris',
    year: 2018,
    color: 'Rojo',
  },
  client: { id: 7, name: 'Camila Soto', phone: null },
  workshop: {
    name: 'TCcars',
    rut: '76.123.456-0',
    address: 'Av. La Florida 1234',
    phone: '+56912345678',
  },
};

export const orderSummary = {
  id: 41,
  receivedAt: '2026-12-28T18:30:00.000Z',
  status: { id: 1, name: 'Recibido' },
  vehicle: { id: 3, plate: 'KXTR21' },
  client: { id: 7, name: 'Camila Soto' },
};

export const deliveredOrder = {
  ...orderSummary,
  id: 12,
  receivedAt: '2026-11-03T13:05:00.000Z',
  status: { id: 7, name: 'Entregado' },
};
