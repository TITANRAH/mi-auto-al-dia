import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AuthRepository } from '../src/auth/auth.repository.js';
import { DiagnosticTypesRepository } from '../src/catalogs/diagnostic-types.repository.js';
import { OrdersRepository } from '../src/orders/orders.repository.js';
import { VehiclesRepository } from '../src/vehicles/vehicles.repository.js';
import { createTestApp } from './utils/create-test-app.js';

const WORKSHOP_USER = 1;
const CLIENT_USER = 2;
const OTHER_WORKSHOP_USER = 3;

const accesses = [
  { id: WORKSHOP_USER, role: 'TALLER', status: 'ACTIVO', workshopId: 10 },
  { id: CLIENT_USER, role: 'CLIENTE', status: 'ACTIVO', workshopId: null },
  { id: OTHER_WORKSHOP_USER, role: 'TALLER', status: 'ACTIVO', workshopId: 20 },
];

const order = {
  id: 25,
  receivedAt: '2026-12-28T15:30:00.000Z',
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
    rut: '76123456-7',
    address: 'Av. La Florida 1234',
    phone: '+56911111111',
  },
};
const summary = {
  id: 25,
  receivedAt: order.receivedAt,
  status: order.status,
  vehicle: { id: 3, plate: 'KXTR21' },
  client: { id: 7, name: 'Camila Soto' },
};
const diagnosticTypes = [
  { id: 4, name: 'Diagnóstico general', price: 15000, active: true },
  { id: 5, name: 'Escáner', price: 20000, active: false },
];
const corrections = {
  mileage: 85000,
  reportedProblem: ' Ruido al frenar\nen bajada ',
  receptionNotes: '   ',
};
const savedCorrections = {
  mileage: 85000,
  reportedProblem: 'Ruido al frenar\nen bajada',
  receptionNotes: null,
};
const body = { ...corrections, diagnosticTypeId: 4 };

const MILEAGE_MESSAGE =
  'Ingresa un kilometraje entre 0 y 999.999, sin decimales';
const PROBLEM_MESSAGE =
  'Ingresa el problema informado, con un máximo de 1.000 caracteres';
const NOTES_MESSAGE =
  'El estado de recepción debe tener como máximo 1.000 caracteres';
const DIAGNOSTIC_MESSAGE = 'Elige un diagnóstico de la lista';

describe('Órdenes de trabajo (e2e)', () => {
  const create = vi.fn();
  const update = vi.fn();
  const findOpenPage = vi.fn();
  let app: INestApplication;
  let jwt: JwtService;

  const onlyFor = <T>(workshopId: number, id: number, ownId: number, item: T) =>
    Promise.resolve(workshopId === 10 && id === ownId ? item : null);

  beforeAll(async () => {
    app = await createTestApp((builder) =>
      builder
        .overrideProvider(AuthRepository)
        .useValue({
          findAccess: (id: number) =>
            Promise.resolve(accesses.find((access) => access.id === id)),
        })
        .overrideProvider(VehiclesRepository)
        .useValue({
          findById: (workshopId: number, id: number) =>
            onlyFor(workshopId, id, 3, order.vehicle),
        })
        .overrideProvider(DiagnosticTypesRepository)
        .useValue({
          findById: (workshopId: number, id: number) =>
            Promise.resolve(
              workshopId === 10
                ? (diagnosticTypes.find((type) => type.id === id) ?? null)
                : null,
            ),
        })
        .overrideProvider(OrdersRepository)
        .useValue({
          findById: (workshopId: number, id: number) =>
            onlyFor(workshopId, id, 25, order),
          findByVehicle: () => Promise.resolve([summary]),
          findOpenPage,
          create,
          update,
        }),
    );
    jwt = app.get(JwtService, { strict: false });
  });

  beforeEach(() => {
    create.mockReset().mockResolvedValue(order);
    update.mockReset().mockResolvedValue(order);
    findOpenPage.mockReset().mockResolvedValue({ items: [summary], total: 1 });
  });

  afterAll(async () => {
    await app.close();
  });

  function send(
    method: 'get' | 'post' | 'patch',
    path: string,
    data?: object,
    userId = WORKSHOP_USER,
  ) {
    const token = jwt.sign({ sub: userId }, { expiresIn: '8h' });
    return request(app.getHttpServer())
      [method](`/api${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(data);
  }

  it('RF-01, RF-03, RF-04: registra con el taller, el usuario y el precio del servidor', async () => {
    const response = await send('post', '/vehicles/3/orders', body);

    expect(response.status).toBe(201);
    expect(response.body).toEqual(order);
    expect(create).toHaveBeenCalledWith(10, WORKSHOP_USER, 3, {
      ...savedCorrections,
      diagnosticTypeId: 4,
      diagnosticValue: 15000,
    });
  });

  it.each([
    ['kilometraje 0', { mileage: 0 }],
    ['kilometraje 999.999', { mileage: 999_999 }],
    ['un problema de 1.000 letras', { reportedProblem: 'a'.repeat(1000) }],
    ['sin estado de recepción', { receptionNotes: undefined }],
  ])('RF-01, RF-02: acepta %s', async (_case, change) => {
    const response = await send('post', '/vehicles/3/orders', {
      ...body,
      ...change,
    });

    expect(response.status).toBe(201);
  });

  const invalidCorrections: [string, object, string][] = [
    ['sin kilometraje', { mileage: undefined }, MILEAGE_MESSAGE],
    ['el kilometraje vacío', { mileage: '' }, MILEAGE_MESSAGE],
    ['el kilometraje -1', { mileage: -1 }, MILEAGE_MESSAGE],
    ['el kilometraje 10,5', { mileage: 10.5 }, MILEAGE_MESSAGE],
    ['el kilometraje 1.000.000', { mileage: 1_000_000 }, MILEAGE_MESSAGE],
    ['sin problema', { reportedProblem: undefined }, PROBLEM_MESSAGE],
    ['un problema con espacios', { reportedProblem: '  ' }, PROBLEM_MESSAGE],
    [
      'un problema de 1.001 letras',
      { reportedProblem: 'a'.repeat(1001) },
      PROBLEM_MESSAGE,
    ],
    [
      'un estado de recepción de 1.001 letras',
      { receptionNotes: 'a'.repeat(1001) },
      NOTES_MESSAGE,
    ],
    [
      'otro estado de la orden',
      { currentStatusId: 5 },
      'El campo "currentStatusId" no está permitido',
    ],
    [
      'otro valor de diagnóstico',
      { diagnosticValue: 1 },
      'El campo "diagnosticValue" no está permitido',
    ],
  ];

  it.each([
    ...invalidCorrections,
    ['sin diagnóstico', { diagnosticTypeId: undefined }, DIAGNOSTIC_MESSAGE],
    ['el diagnóstico vacío', { diagnosticTypeId: '' }, DIAGNOSTIC_MESSAGE],
  ])(
    'RF-01, RF-02, RF-04: al registrar responde 400 con %s',
    async (_reason, change, message) => {
      const response = await send('post', '/vehicles/3/orders', {
        ...body,
        ...change,
      });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ message: [message] });
      expect(create).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['inactivo', 5],
    ['de otro taller', 99],
  ])('RF-03: rechaza un diagnóstico %s', async (_case, diagnosticTypeId) => {
    const response = await send('post', '/vehicles/3/orders', {
      ...body,
      diagnosticTypeId,
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ message: DIAGNOSTIC_MESSAGE });
    expect(create).not.toHaveBeenCalled();
  });

  it('RF-05: responde 409 si el vehículo ya tiene una orden abierta', async () => {
    create.mockResolvedValue(null);

    const response = await send('post', '/vehicles/3/orders', body);

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({
      message: 'Este vehículo ya tiene una orden abierta',
    });
  });

  it('RF-06, RF-08: muestra una orden y las de un vehículo', async () => {
    const shown = await send('get', '/orders/25');
    const ofVehicle = await send('get', '/vehicles/3/orders');

    expect(shown.status).toBe(200);
    expect(shown.body).toEqual(order);
    expect(ofVehicle.status).toBe(200);
    expect(ofVehicle.body).toEqual([summary]);
  });

  it('RF-08: lista las órdenes abiertas con el taller de la sesión', async () => {
    const first = await send('get', '/orders');
    await send('get', '/orders?page=2');

    expect(first.status).toBe(200);
    expect(first.body).toEqual({
      items: [summary],
      total: 1,
      page: 1,
      pageSize: 20,
    });
    expect(findOpenPage.mock.calls).toEqual([
      [10, 1, 20],
      [10, 2, 20],
    ]);
  });

  it('RF-08: responde 400 con la página 0', async () => {
    const response = await send('get', '/orders?page=0');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: ['La página no es válida'],
    });
  });

  it('RF-07: corrige los datos permitidos', async () => {
    const response = await send('patch', '/orders/25', corrections);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(order);
    expect(update).toHaveBeenCalledWith(10, 25, savedCorrections);
  });

  it.each([
    ...invalidCorrections,
    [
      'otro diagnóstico',
      { diagnosticTypeId: 4 },
      'El campo "diagnosticTypeId" no está permitido',
    ],
    [
      'otro vehículo',
      { vehicleId: 4 },
      'El campo "vehicleId" no está permitido',
    ],
  ])(
    'RF-02, RF-07: al corregir responde 400 con %s',
    async (_reason, change, message) => {
      const response = await send('patch', '/orders/25', {
        ...corrections,
        ...change,
      });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ message: [message] });
      expect(update).not.toHaveBeenCalled();
    },
  );

  it('RF-07: responde 409 si la orden ya no está en Recibido', async () => {
    update.mockResolvedValue(null);

    const response = await send('patch', '/orders/25', corrections);

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({
      message: 'Solo se puede corregir una orden en estado Recibido',
    });
  });

  it.each([
    ['post', '/vehicles/3/orders', 'El vehículo no existe', body],
    ['get', '/vehicles/3/orders', 'El vehículo no existe', undefined],
    ['get', '/orders/25', 'La orden no existe', undefined],
    ['patch', '/orders/25', 'La orden no existe', corrections],
  ] as const)(
    'RF-01, RF-06, RF-07 (RN01): %s %s responde 404 si es de otro taller',
    async (method, path, message, data) => {
      const response = await send(method, path, data, OTHER_WORKSHOP_USER);

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ message });
      expect(create).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['post', '/vehicles/3/orders'],
    ['get', '/vehicles/3/orders'],
    ['get', '/orders'],
    ['get', '/orders/25'],
    ['patch', '/orders/25'],
  ] as const)(
    'RF-10: %s %s responde 403 a un cliente y 401 sin sesión',
    async (method, path) => {
      const asClient = await send(method, path, {}, CLIENT_USER);
      const anonymous = await request(app.getHttpServer())[method](
        `/api${path}`,
      );

      expect(asClient.status).toBe(403);
      expect(anonymous.status).toBe(401);
    },
  );
});
