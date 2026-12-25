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
