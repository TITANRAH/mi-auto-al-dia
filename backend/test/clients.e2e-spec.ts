import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AccessTokenRepository } from '../src/auth/access-token.repository.js';
import { AuthRepository } from '../src/auth/auth.repository.js';
import { ClientsRepository } from '../src/clients/clients.repository.js';
import { NotificationService } from '../src/notifications/notification.service.js';
import { createTestApp } from './utils/create-test-app.js';

const WORKSHOP_USER = 1;
const CLIENT_USER = 2;
const OTHER_WORKSHOP_USER = 3;

const accesses = [
  { id: WORKSHOP_USER, role: 'TALLER', status: 'ACTIVO', workshopId: 10 },
  { id: CLIENT_USER, role: 'CLIENTE', status: 'ACTIVO', workshopId: null },
  { id: OTHER_WORKSHOP_USER, role: 'TALLER', status: 'ACTIVO', workshopId: 20 },
];

const client = {
  id: 7,
  name: 'Ana Díaz',
  email: 'ana@prueba.example',
  phone: '+56912345678',
  status: 'INVITADO',
};

describe('/api/clients (e2e)', () => {
  const createInvited = vi.fn().mockResolvedValue(client);
  const update = vi.fn().mockResolvedValue(client);
  const findPage = vi.fn().mockResolvedValue({ items: [client], total: 1 });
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
        .overrideProvider(ClientsRepository)
        .useValue({
          findAccountByEmail: () => Promise.resolve(null),
          findById: (workshopId: number, id: number) =>
            Promise.resolve(
              workshopId === 10 && id === client.id ? client : null,
            ),
          createInvited,
          update,
          findPage,
        })
        .overrideProvider(AccessTokenRepository)
        .useValue({ replace: () => Promise.resolve() })
        .overrideProvider(NotificationService)
        .useValue({ sendInvitation: () => Promise.resolve(true) }),
    );
    jwt = app.get(JwtService, { strict: false });
  });

  beforeEach(() => {
    createInvited.mockClear();
    update.mockClear();
    findPage.mockClear();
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
      [method](`/api/clients${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  }

  it('RF-10: registra con el taller de la sesión y no devuelve el código ni el hash', async () => {
    const response = await send('post', '', {
      name: ' Ana Díaz ',
      email: ' Ana@Prueba.Example ',
      phone: '9 1234 5678',
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      client,
      linkedExisting: false,
      emailSent: true,
    });
    expect(createInvited).toHaveBeenCalledWith(
      10,
      {
        name: 'Ana Díaz',
        email: 'ana@prueba.example',
        phone: '+56912345678',
      },
      expect.anything(),
    );
  });

  it.each([
    [
      'un correo mal escrito',
      { name: 'Ana', email: 'ana' },
      'Ingresa un correo válido',
    ],
    [
      'un correo de más de 120 caracteres',
      {
        name: 'Ana',
        email: `ana@${'a'.repeat(60)}.${'b'.repeat(60)}.example`,
      },
      'El correo debe tener como máximo 120 caracteres',
    ],
    [
      'el nombre vacío',
      { name: ' ', email: 'ana@prueba.example' },
      'Ingresa un nombre de 1 a 100 caracteres',
    ],
    [
      'un teléfono no válido',
      { name: 'Ana', email: 'ana@prueba.example', phone: '123' },
      'Ingresa un celular válido, por ejemplo +56912345678',
    ],
    [
      'el id de otro taller',
      { name: 'Ana', email: 'ana@prueba.example', workshopId: 20 },
      'El campo "workshopId" no está permitido',
    ],
  ])('RF-10: responde 400 con %s', async (_reason, body, message) => {
    const response = await send('post', '', body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ message: [message] });
    expect(createInvited).not.toHaveBeenCalled();
  });

  it('RF-11: lista los clientes del taller de la sesión', async () => {
    const response = await send('get', '?search=%20ana%20&page=2');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      items: [client],
      total: 1,
      page: 2,
      pageSize: 20,
    });
    expect(findPage).toHaveBeenCalledWith(10, 'ana', 2, 20);
  });

  it('RF-11: sin búsqueda ni página, muestra la primera página completa', async () => {
    await send('get', '');

    expect(findPage).toHaveBeenCalledWith(10, '', 1, 20);
  });

  it.each(['0', '-1', 'abc', '1.5', '99999999999'])(
    'RF-11: responde 400 con la página "%s"',
    async (page) => {
      const response = await send('get', `?page=${page}`);

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        message: ['La página no es válida'],
      });
    },
  );

  it('RF-11: muestra un cliente propio y responde 404 si es de otro taller', async () => {
    const own = await send('get', '/7');
    const foreign = await send('get', '/7', undefined, OTHER_WORKSHOP_USER);

    expect(own.status).toBe(200);
    expect(own.body).toEqual(client);
    expect(foreign.status).toBe(404);
    expect(foreign.body).toMatchObject({ message: 'El cliente no existe' });
  });

  it('RF-12: edita un cliente propio', async () => {
    const response = await send('patch', '/7', {
      name: 'Ana Rojas',
      phone: '',
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ client, emailSent: null });
    expect(update).toHaveBeenCalledWith(
      10,
      7,
      { name: 'Ana Rojas', phone: null },
      null,
    );
  });

  it('RF-12, RF-13: responde 404 al editar o invitar a un cliente de otro taller', async () => {
    const edited = await send(
      'patch',
      '/7',
      { name: 'Ana' },
      OTHER_WORKSHOP_USER,
    );
    const resent = await send(
      'post',
      '/7/invitation',
      undefined,
      OTHER_WORKSHOP_USER,
    );

    expect([edited.status, resent.status]).toEqual([404, 404]);
    expect(update).not.toHaveBeenCalled();
  });

  it('RF-13: reenvía la invitación', async () => {
    const response = await send('post', '/7/invitation');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ emailSent: true });
  });

  it.each([
    ['get', ''],
    ['post', ''],
    ['get', '/7'],
    ['patch', '/7'],
    ['post', '/7/invitation'],
  ] as const)(
    'RF-04: %s /clients%s responde 403 a un cliente y 401 sin sesión',
    async (method, path) => {
      const asClient = await send(method, path, {}, CLIENT_USER);
      const anonymous = await request(app.getHttpServer())[method](
        `/api/clients${path}`,
      );

      expect(asClient.status).toBe(403);
      expect(anonymous.status).toBe(401);
    },
  );
});
