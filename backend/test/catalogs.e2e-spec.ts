import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AuthRepository } from '../src/auth/auth.repository.js';
import { BrandsRepository } from '../src/catalogs/brands.repository.js';
import { DiagnosticTypesRepository } from '../src/catalogs/diagnostic-types.repository.js';
import { createTestApp } from './utils/create-test-app.js';

const WORKSHOP_USER = 1;
const CLIENT_USER = 2;
const OTHER_WORKSHOP_USER = 3;

const accesses = [
  { id: WORKSHOP_USER, role: 'TALLER', status: 'ACTIVO', workshopId: 10 },
  { id: CLIENT_USER, role: 'CLIENTE', status: 'ACTIVO', workshopId: null },
  { id: OTHER_WORKSHOP_USER, role: 'TALLER', status: 'ACTIVO', workshopId: 20 },
];

const general = {
  id: 5,
  name: 'Diagnóstico general',
  price: 15000,
  active: true,
};
const toyota = { id: 1, name: 'Toyota', models: [{ id: 2, name: 'Yaris' }] };

const NAME_MESSAGE = 'Ingresa un nombre de 1 a 80 caracteres';
const PRICE_MESSAGE = 'Ingresa un precio entre $0 y $9.999.999, sin decimales';

describe('Catálogos (e2e)', () => {
  const create = vi.fn().mockResolvedValue(general);
  const update = vi.fn().mockResolvedValue(general);
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    app = await createTestApp((builder) =>
      builder
        .overrideProvider(AuthRepository)
        .useValue({
          findAccess: (id: number) =>
            Promise.resolve(accesses.find((access) => access.id === id)),
        })
        .overrideProvider(DiagnosticTypesRepository)
        .useValue({
          findAll: (workshopId: number) =>
            Promise.resolve(workshopId === 10 ? [general] : []),
          findById: (workshopId: number, id: number) =>
            Promise.resolve(
              workshopId === 10 && id === general.id ? general : null,
            ),
          create,
          update,
        })
        .overrideProvider(BrandsRepository)
        .useValue({ findAll: () => Promise.resolve([toyota]) }),
    );
    jwt = app.get(JwtService, { strict: false });
  });

  beforeEach(() => {
    create.mockClear();
    update.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  function send(
    method: 'get' | 'post' | 'patch',
    path: string,
    body?: object,
    userId = WORKSHOP_USER,
  ) {
    const token = jwt.sign({ sub: userId }, { expiresIn: '8h' });
    return request(app.getHttpServer())
      [method](`/api${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  }

  it('RF-04: entrega las marcas con sus modelos', async () => {
    const response = await send('get', '/brands');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([toyota]);
  });

  it('RF-09: cada taller ve solo sus diagnósticos', async () => {
    const own = await send('get', '/diagnostic-types');
    const other = await send(
      'get',
      '/diagnostic-types',
      undefined,
      OTHER_WORKSHOP_USER,
    );

    expect(own.body).toEqual([general]);
    expect(other.body).toEqual([]);
  });

  it('RF-08: crea con el taller de la sesión y el nombre sin espacios', async () => {
    const response = await send('post', '/diagnostic-types', {
      name: ' Escáner ',
      price: 20000,
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(general);
    expect(create).toHaveBeenCalledWith(10, { name: 'Escáner', price: 20000 });
  });

  it.each([
    ['el nombre vacío', { name: ' ', price: 1 }, NAME_MESSAGE],
    [
      'un nombre de 81 caracteres',
      { name: 'a'.repeat(81), price: 1 },
      NAME_MESSAGE,
    ],
    ['un precio negativo', { name: 'Escáner', price: -1 }, PRICE_MESSAGE],
    ['un precio con decimales', { name: 'Escáner', price: 1.5 }, PRICE_MESSAGE],
    [
      'un precio mayor al máximo',
      { name: 'Escáner', price: 10_000_000 },
      PRICE_MESSAGE,
    ],
    ['un precio en texto', { name: 'Escáner', price: '100' }, PRICE_MESSAGE],
    ['el precio vacío', { name: 'Escáner', price: '' }, PRICE_MESSAGE],
    [
      'el id de otro taller',
      { name: 'Escáner', price: 1, workshopId: 20 },
      'El campo "workshopId" no está permitido',
    ],
  ])('RF-08: responde 400 con %s', async (_reason, body, message) => {
    const response = await send('post', '/diagnostic-types', body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ message: [message] });
    expect(create).not.toHaveBeenCalled();
  });

  it('RF-10: muestra y edita un diagnóstico propio', async () => {
    const changes = { name: 'Diagnóstico general', price: 18000 };

    const shown = await send('get', '/diagnostic-types/5');
    const edited = await send('patch', '/diagnostic-types/5', changes);

    expect(shown.body).toEqual(general);
    expect(edited.status).toBe(200);
    expect(update).toHaveBeenCalledWith(10, 5, changes);
  });

  it('RF-11: cambia el estado y rechaza un valor que no es verdadero o falso', async () => {
    const path = '/diagnostic-types/5/status';

    const changed = await send('patch', path, { active: false });
    const invalid = await send('patch', path, { active: 'no' });

    expect(changed.status).toBe(200);
    expect(update).toHaveBeenCalledExactlyOnceWith(10, 5, { active: false });
    expect(invalid.status).toBe(400);
    expect(invalid.body).toMatchObject({ message: ['El estado no es válido'] });
  });

  it.each([
    ['get', '/diagnostic-types/5', undefined],
    ['patch', '/diagnostic-types/5', { name: 'Otro', price: 1 }],
    ['patch', '/diagnostic-types/5/status', { active: false }],
  ] as const)(
    'RF-10, RF-11: %s %s responde 404 si es de otro taller',
    async (method, path, body) => {
      const response = await send(method, path, body, OTHER_WORKSHOP_USER);

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({
        message: 'El diagnóstico no existe',
      });
      expect(update).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['get', '/brands'],
    ['get', '/diagnostic-types'],
    ['post', '/diagnostic-types'],
    ['get', '/diagnostic-types/5'],
    ['patch', '/diagnostic-types/5'],
    ['patch', '/diagnostic-types/5/status'],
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
