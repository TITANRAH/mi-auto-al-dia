import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AuthRepository } from '../src/auth/auth.repository.js';
import { ClientsRepository } from '../src/clients/clients.repository.js';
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

const vehicle = {
  id: 3,
  plate: 'KXTR21',
  year: 2018,
  color: 'Rojo',
  brand: { id: 1, name: 'Toyota' },
  model: { id: 2, name: 'Yaris' },
  client: { id: 7, name: 'Camila Soto' },
  hasOrders: false,
};
const body = { plate: 'kxtr-21', modelId: 2, year: 2018, color: ' Rojo ' };
const saved = { plate: 'KXTR21', modelId: 2, year: 2018, color: 'Rojo' };

const PLATE_MESSAGE = 'Ingresa una patente válida, por ejemplo KXTR21 o BB1234';
const MODEL_MESSAGE = 'Elige un modelo de la lista';
const YEAR_MESSAGE = `Ingresa un año entre 1950 y ${new Date().getFullYear() + 1}`;
const COLOR_MESSAGE = 'El color debe tener como máximo 30 caracteres';

describe('Vehículos (e2e)', () => {
  const create = vi.fn().mockResolvedValue(vehicle);
  const update = vi.fn().mockResolvedValue(vehicle);
  const findPage = vi.fn().mockResolvedValue({ items: [vehicle], total: 1 });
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
        .overrideProvider(ClientsRepository)
        .useValue({
          findById: (workshopId: number, id: number) =>
            onlyFor(workshopId, id, 7, vehicle.client),
        })
        .overrideProvider(VehiclesRepository)
        .useValue({
          modelExists: () => Promise.resolve(true),
          findByClient: () => Promise.resolve([vehicle]),
          findById: (workshopId: number, id: number) =>
            onlyFor(workshopId, id, 3, vehicle),
          findPage,
          create,
          update,
        }),
    );
    jwt = app.get(JwtService, { strict: false });
  });

  beforeEach(() => {
    create.mockClear();
    update.mockClear();
    findPage.mockClear();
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

  it('RF-01, RF-02: registra con la patente corregida', async () => {
    const response = await send('post', '/clients/7/vehicles', body);

    expect(response.status).toBe(201);
    expect(response.body).toEqual(vehicle);
    expect(create).toHaveBeenCalledWith(7, saved);
  });

  it.each([{ color: '' }, { color: undefined }])(
    'RF-01: el color es opcional (%j)',
    async (color) => {
      const response = await send('post', '/clients/7/vehicles', {
        ...body,
        ...color,
      });

      expect(response.status).toBe(201);
    },
  );

  it.each([
    ['la patente "HOLA"', { plate: 'HOLA' }, PLATE_MESSAGE],
    ['la patente vacía', { plate: '' }, PLATE_MESSAGE],
    ['sin patente', { plate: undefined }, PLATE_MESSAGE],
    ['sin modelo', { modelId: undefined }, MODEL_MESSAGE],
    ['el modelo vacío', { modelId: '' }, MODEL_MESSAGE],
    ['el año vacío', { year: '' }, YEAR_MESSAGE],
    ['el año 1949', { year: 1949 }, YEAR_MESSAGE],
    ['un color de 31 letras', { color: 'a'.repeat(31) }, COLOR_MESSAGE],
    [
      'otro dueño en los datos',
      { clientId: 8 },
      'El campo "clientId" no está permitido',
    ],
  ])('RF-01 a RF-05: responde 400 con %s', async (_reason, change, message) => {
    const response = await send('post', '/clients/7/vehicles', {
      ...body,
      ...change,
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ message: [message] });
    expect(create).not.toHaveBeenCalled();
  });

  it('RF-06: muestra los vehículos de un cliente', async () => {
    const response = await send('get', '/clients/7/vehicles');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([vehicle]);
  });

  it('RF-06: lista y busca con el taller de la sesión', async () => {
    const response = await send('get', '/vehicles?search=%20kxtr-21%20&page=2');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      items: [vehicle],
      total: 1,
      page: 2,
      pageSize: 20,
    });
    expect(findPage).toHaveBeenCalledWith(10, 'kxtr-21', 2, 20);
  });

  it('RF-06: responde 400 con la página 0', async () => {
    const response = await send('get', '/vehicles?page=0');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: ['La página no es válida'],
    });
  });

  it('RF-06, RF-07: muestra y edita un vehículo propio', async () => {
    const shown = await send('get', '/vehicles/3');
    const edited = await send('patch', '/vehicles/3', body);

    expect(shown.body).toEqual(vehicle);
    expect(edited.status).toBe(200);
    expect(update).toHaveBeenCalledWith(10, 3, saved, false);
  });

  it.each([
    ['get', '/clients/7/vehicles', 'El cliente no existe'],
    ['post', '/clients/7/vehicles', 'El cliente no existe'],
    ['get', '/vehicles/3', 'El vehículo no existe'],
    ['patch', '/vehicles/3', 'El vehículo no existe'],
  ] as const)(
    'RF-01, RF-06, RF-07: %s %s responde 404 si es de otro taller',
    async (method, path, message) => {
      const response = await send(
        method,
        path,
        method === 'get' ? undefined : body,
        OTHER_WORKSHOP_USER,
      );

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ message });
      expect(create).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['get', '/clients/7/vehicles'],
    ['post', '/clients/7/vehicles'],
    ['get', '/vehicles'],
    ['get', '/vehicles/3'],
    ['patch', '/vehicles/3'],
  ] as const)(
    'RF-12: %s %s responde 403 a un cliente y 401 sin sesión',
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
