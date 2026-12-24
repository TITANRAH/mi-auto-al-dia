import {
  Controller,
  Get,
  UseGuards,
  type INestApplication,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { hashSync } from 'bcryptjs';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { hashAccessCode } from '../src/auth/access-code.js';
import { AccessTokenRepository } from '../src/auth/access-token.repository.js';
import { AuthModule } from '../src/auth/auth.module.js';
import { AuthRepository, type Account } from '../src/auth/auth.repository.js';
import { CurrentUser } from '../src/common/decorators/current-user.decorator.js';
import { Roles } from '../src/common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/common/guards/roles.guard.js';
import type { AuthenticatedUser } from '../src/common/types/request-context.js';
import { UserRole, UserStatus } from '../src/generated/prisma/client.js';
import { NotificationService } from '../src/notifications/notification.service.js';
import { createTestApp, TEST_FRONTEND_URL } from './utils/create-test-app.js';

const PASSWORD = 'clave-de-prueba-1';

const account: Account = {
  id: 1,
  name: 'Taller de prueba',
  email: 'taller@prueba.example',
  phone: null,
  role: UserRole.TALLER,
  status: UserStatus.ACTIVO,
  passwordHash: hashSync(PASSWORD, 4),
};

describe('POST /api/auth/login (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp((builder) =>
      builder.overrideProvider(AuthRepository).useValue({
        findByEmail: (email: string) =>
          Promise.resolve(email === account.email ? account : null),
      }),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  function login(body: object) {
    return request(app.getHttpServer()).post('/api/auth/login').send(body);
  }

  it('RF-01: responde 200 con el token y el usuario, aunque el correo tenga mayúsculas y espacios', async () => {
    const response = await login({
      email: '  Taller@Prueba.Example ',
      password: PASSWORD,
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      accessToken: expect.stringMatching(/^[\w-]+\.[\w-]+\.[\w-]+$/),
      user: {
        id: 1,
        name: 'Taller de prueba',
        email: 'taller@prueba.example',
        phone: null,
        role: 'TALLER',
      },
    });
  });

  it.each([
    ['contraseña incorrecta', account.email, 'otra-clave-2'],
    ['correo inexistente', 'nadie@prueba.example', PASSWORD],
  ])('RF-01: responde 401 con %s', async (_reason, email, password) => {
    const response = await login({ email, password });

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({
      statusCode: 401,
      message: 'Correo o contraseña incorrectos',
      path: '/api/auth/login',
    });
  });

  it.each([
    ['sin datos', {}],
    ['con un correo mal escrito', { email: 'ana', password: PASSWORD }],
    ['con datos que no son texto', { email: 5, password: { a: 1 } }],
  ])('RF-01: responde 400 %s', async (_reason, body) => {
    const response = await login(body);

    expect(response.status).toBe(400);
  });

  it('RF-01: si no llegan datos, muestra un solo mensaje por campo', async () => {
    const response = await login({});

    expect(response.body).toMatchObject({
      message: ['Ingresa un correo válido', 'Ingresa tu contraseña'],
    });
  });
});

@Controller('test-workshop-only')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TALLER)
class WorkshopOnlyController {
  @Get()
  show(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}

describe('rutas privadas (e2e)', () => {
  const workshopUser = {
    id: 1,
    name: 'Taller de prueba',
    email: 'taller@prueba.example',
    phone: null,
    role: UserRole.TALLER,
  };
  const accesses = [
    { id: 1, role: 'TALLER', status: 'ACTIVO', workshopId: 10 },
    { id: 2, role: 'CLIENTE', status: 'ACTIVO', workshopId: null },
    { id: 3, role: 'CLIENTE', status: 'INACTIVO', workshopId: null },
  ];
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, AuthModule],
      controllers: [WorkshopOnlyController],
    })
      .overrideProvider(AuthRepository)
      .useValue({
        findAccess: (id: number) =>
          Promise.resolve(accesses.find((access) => access.id === id) ?? null),
        findProfile: (id: number) =>
          Promise.resolve(id === workshopUser.id ? workshopUser : null),
      })
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app, TEST_FRONTEND_URL);
    await app.init();
    jwt = app.get(JwtService, { strict: false });
  });

  afterAll(async () => {
    await app.close();
  });

  function get(path: string, token?: string) {
    const pending = request(app.getHttpServer()).get(path);
    return token ? pending.set('Authorization', `Bearer ${token}`) : pending;
  }

  function createToken(userId: number, expiresIn: '8h' | -1 = '8h') {
    return jwt.sign({ sub: userId }, { expiresIn });
  }

  function changeUserId(token: string, userId: number) {
    const [header, content, signature] = token.split('.');
    const payload = JSON.parse(
      Buffer.from(content, 'base64url').toString(),
    ) as object;
    const changed = Buffer.from(
      JSON.stringify({ ...payload, sub: userId }),
    ).toString('base64url');
    return [header, changed, signature].join('.');
  }

  it('RF-04, RF-08: GET /auth/me responde los datos del dueño del token', async () => {
    const response = await get('/api/auth/me', createToken(1));

    expect(response.status).toBe(200);
    expect(response.body).toEqual(workshopUser);
  });

  it.each<[string, () => string | undefined]>([
    ['sin token', () => undefined],
    ['con un token vencido', () => createToken(1, -1)],
    ['con el id del token cambiado', () => changeUserId(createToken(2), 1)],
    ['con una cuenta inactiva', () => createToken(3)],
  ])('RF-04: GET /auth/me responde 401 %s', async (_reason, getToken) => {
    const response = await get('/api/auth/me', getToken());

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({
      message: 'Tu sesión no es válida. Inicia sesión nuevamente.',
    });
  });

  it('RF-04: una ruta del taller recibe el id del taller desde la cuenta', async () => {
    const response = await get('/api/test-workshop-only', createToken(1));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      userId: 1,
      role: 'TALLER',
      workshopId: 10,
    });
  });

  it('RF-04: una ruta del taller responde 403 a un cliente y 401 sin token', async () => {
    const asClient = await get('/api/test-workshop-only', createToken(2));
    const anonymous = await get('/api/test-workshop-only');

    expect(asClient.status).toBe(403);
    expect(asClient.body).toMatchObject({
      message: 'No tienes permiso para realizar esta acción',
    });
    expect(anonymous.status).toBe(401);
  });
});

describe('recuperar la contraseña (e2e)', () => {
  const VALID_CODE = 'a'.repeat(64);
  const validHash = hashAccessCode(VALID_CODE);
  const sendPasswordRecovery = vi.fn().mockResolvedValue(true);
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp((builder) =>
      builder
        .overrideProvider(AuthRepository)
        .useValue({
          findByEmail: (email: string) =>
            Promise.resolve(email === account.email ? account : null),
        })
        .overrideProvider(AccessTokenRepository)
        .useValue({
          replace: () => Promise.resolve(),
          isValid: (tokenHash: string) =>
            Promise.resolve(tokenHash === validHash),
          resetPassword: (tokenHash: string) =>
            Promise.resolve(tokenHash === validHash),
        })
        .overrideProvider(NotificationService)
        .useValue({ sendPasswordRecovery }),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  function post(path: string, body: object) {
    return request(app.getHttpServer()).post(`/api/auth/${path}`).send(body);
  }

  it('RF-05: responde lo mismo exista o no el correo, y solo envía uno', async () => {
    const existing = await post('password-recovery', {
      email: ' Taller@Prueba.Example ',
    });
    const unknown = await post('password-recovery', {
      email: 'nadie@prueba.example',
    });

    expect(existing.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(existing.body).toEqual({
      message: 'Si el correo está registrado, te enviaremos un enlace.',
    });
    expect(unknown.body).toEqual(existing.body);
    expect(sendPasswordRecovery).toHaveBeenCalledTimes(1);
  });

  it('RF-05: responde 400 con un correo mal escrito', async () => {
    const response = await post('password-recovery', { email: 'ana' });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: ['Ingresa un correo válido'],
    });
  });

  it.each([
    ['vigente', VALID_CODE, true],
    ['cortado', 'abc', false],
  ])('RF-06: revisa un enlace %s', async (_reason, token, valid) => {
    const response = await post('links/check', { token, type: 'RECUPERACION' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ valid });
  });

  it('RF-06: responde 400 si el tipo de enlace no existe', async () => {
    const response = await post('links/check', {
      token: VALID_CODE,
      type: 'OTRO',
    });

    expect(response.status).toBe(400);
  });

  it('RF-06: responde 204 al cambiar la contraseña y 400 si el enlace no sirve', async () => {
    const changed = await post('password-reset', {
      token: VALID_CODE,
      password: 'clave-nueva-2',
    });
    const rejected = await post('password-reset', {
      token: 'abc',
      password: 'clave-nueva-2',
    });

    expect(changed.status).toBe(204);
    expect(rejected.status).toBe(400);
    expect(rejected.body).toMatchObject({
      message: 'El enlace no es válido o ya venció',
    });
  });

  it('RF-07: dice qué regla de la contraseña falta', async () => {
    const response = await post('password-reset', {
      token: VALID_CODE,
      password: 'solo-letras',
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: ['La contraseña debe tener al menos un número'],
    });
  });
});

describe('activar la cuenta (e2e)', () => {
  const VALID_CODE = 'b'.repeat(64);
  const activateAccount = vi.fn((tokenHash: string) =>
    Promise.resolve(tokenHash === hashAccessCode(VALID_CODE)),
  );
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp((builder) =>
      builder
        .overrideProvider(AccessTokenRepository)
        .useValue({ activateAccount }),
    );
  });

  beforeEach(() => {
    activateAccount.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  function activate(changes: object) {
    return request(app.getHttpServer())
      .post('/api/auth/account-activation')
      .send({
        token: VALID_CODE,
        password: 'clave-nueva-2',
        acceptsDataUse: true,
        ...changes,
      });
  }

  it('RF-14: responde 204 con una invitación vigente y el consentimiento', async () => {
    const response = await activate({});

    expect(response.status).toBe(204);
  });

  it.each([
    ['no lo marca', false],
    ['no lo envía', undefined],
    ['envía el texto "false"', 'false'],
    ['envía un texto', 'true'],
  ])(
    'RF-14: responde 400 y no activa la cuenta si %s',
    async (_reason, acceptsDataUse) => {
      const response = await activate({ acceptsDataUse });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        message: ['Debes aceptar el uso de tus datos para crear la cuenta'],
      });
      expect(activateAccount).not.toHaveBeenCalled();
    },
  );

  it('RF-14: responde 400 si la invitación no sirve', async () => {
    const response = await activate({ token: 'abc' });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message:
        'El enlace no es válido o ya venció. Pide a tu taller que te envíe otra invitación.',
    });
  });
});

describe('editar el perfil (e2e)', () => {
  const updateProfile = vi.fn((id: number, changes: object) =>
    Promise.resolve({ id, ...changes }),
  );
  const updatePassword = vi.fn().mockResolvedValue(undefined);
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    app = await createTestApp((builder) =>
      builder.overrideProvider(AuthRepository).useValue({
        findAccess: (id: number) =>
          Promise.resolve({
            id,
            role: 'CLIENTE',
            status: 'ACTIVO',
            workshopId: null,
          }),
        findPasswordHash: () => Promise.resolve(account.passwordHash),
        updateProfile,
        updatePassword,
      }),
    );
    token = app
      .get(JwtService, { strict: false })
      .sign({ sub: 2 }, { expiresIn: '8h' });
  });

  beforeEach(() => {
    updateProfile.mockClear();
    updatePassword.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  function patchProfile(body: object) {
    return request(app.getHttpServer())
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  }

  function putPassword(body: object) {
    return request(app.getHttpServer())
      .put('/api/auth/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  }

  it.each([
    ['9 1234 5678', '+56912345678'],
    ['', null],
    [null, null],
  ])(
    'RF-08: guarda el nombre sin espacios de más y el teléfono %j como %j',
    async (phone, saved) => {
      const response = await patchProfile({ name: '  Ana Díaz ', phone });

      expect(response.status).toBe(200);
      expect(updateProfile).toHaveBeenCalledWith(2, {
        name: 'Ana Díaz',
        phone: saved,
      });
    },
  );

  it.each([
    ['vacío', '   '],
    ['de 101 caracteres', 'a'.repeat(101)],
    ['ausente', undefined],
    ['nulo', null],
  ])('RF-08: responde 400 con un nombre %s', async (_reason, name) => {
    const response = await patchProfile({ name, phone: '' });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: ['Ingresa un nombre de 1 a 100 caracteres'],
    });
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('RF-08: responde 400 con un teléfono que no es un celular chileno', async () => {
    const response = await patchProfile({ name: 'Ana', phone: '221234567' });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: ['Ingresa un celular válido, por ejemplo +56912345678'],
    });
  });

  it.each([
    ['el id de otra cuenta', { id: 1 }],
    ['el correo', { email: 'otro@prueba.example' }],
    ['el perfil', { role: 'TALLER' }],
  ])('RF-08: no permite enviar %s', async (_reason, extra) => {
    const response = await patchProfile({ name: 'Ana', phone: '', ...extra });

    expect(response.status).toBe(400);
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('RF-09: cambia la contraseña de la cuenta de la sesión', async () => {
    const response = await putPassword({
      currentPassword: PASSWORD,
      newPassword: 'clave-nueva-2',
    });

    expect(response.status).toBe(204);
    expect(updatePassword).toHaveBeenCalledWith(2, expect.any(String));
  });

  it.each([
    [
      'la contraseña actual es incorrecta',
      { currentPassword: 'otra-clave-9', newPassword: 'clave-nueva-2' },
      'La contraseña actual no es correcta',
    ],
    [
      'falta la contraseña actual',
      { newPassword: 'clave-nueva-2' },
      ['Ingresa tu contraseña actual'],
    ],
    [
      'la nueva no cumple las reglas',
      { currentPassword: PASSWORD, newPassword: 'solo-letras' },
      ['La contraseña debe tener al menos un número'],
    ],
  ])('RF-09: responde 400 si %s', async (_reason, body, message) => {
    const response = await putPassword(body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ message });
    expect(updatePassword).not.toHaveBeenCalled();
  });

  it('RF-04: responde 401 sin sesión en las dos rutas', async () => {
    const server = app.getHttpServer();
    const responses = await Promise.all([
      request(server).patch('/api/auth/me').send({ name: 'Ana' }),
      request(server).put('/api/auth/me/password').send({}),
    ]);

    expect(responses.map((response) => response.status)).toEqual([401, 401]);
  });
});
