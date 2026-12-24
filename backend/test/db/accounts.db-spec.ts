import { randomInt, randomUUID } from 'node:crypto';
import { Test, type TestingModule } from '@nestjs/testing';
import { hash } from 'bcryptjs';
import { AppModule } from '../../src/app.module.js';
import { hashAccessCode } from '../../src/auth/access-code.js';
import { AuthService } from '../../src/auth/auth.service.js';
import { ProfileService } from '../../src/auth/profile.service.js';
import { ClientsService } from '../../src/clients/clients.service.js';
import {
  TokenType,
  UserRole,
  UserStatus,
} from '../../src/generated/prisma/client.js';
import { NotificationService } from '../../src/notifications/notification.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

const OLD_PASSWORD = 'clave-anterior-1';
const NEW_PASSWORD = 'clave-nueva-2';
const INVALID_LINK = 'El enlace no es válido o ya venció';

describe('Cuentas contra la base de datos (spec 004)', () => {
  const createdUserIds: number[] = [];
  const createdWorkshopIds: number[] = [];
  const sentCodes = new Map<string, string[]>();
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let auth: AuthService;
  let profiles: ProfileService;
  let clients: ClientsService;

  function saveCode(to: string, _name: string, code: string) {
    sentCodes.set(to, [...(sentCodes.get(to) ?? []), code]);
    return Promise.resolve(true);
  }

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(NotificationService)
      .useValue({ sendPasswordRecovery: saveCode, sendInvitation: saveCode })
      .compile();
    prisma = moduleRef.get(PrismaService);
    auth = moduleRef.get(AuthService, { strict: false });
    profiles = moduleRef.get(ProfileService, { strict: false });
    clients = moduleRef.get(ClientsService, { strict: false });
  });

  afterAll(async () => {
    await prisma.workshopClient.deleteMany({
      where: { workshopId: { in: createdWorkshopIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.workshop.deleteMany({
      where: { id: { in: createdWorkshopIds } },
    });
    await moduleRef.close();
  });

  async function createActiveUser() {
    const user = await prisma.user.create({
      data: {
        email: `cuenta-${randomUUID()}@prueba.example`,
        name: 'Cuenta de prueba',
        role: UserRole.CLIENTE,
        status: UserStatus.ACTIVO,
        passwordHash: await hash(OLD_PASSWORD, 4),
      },
    });
    createdUserIds.push(user.id);
    return user;
  }

  async function requestCode(email: string): Promise<string> {
    await auth.requestPasswordRecovery(email);
    return sentCodes.get(email)!.at(-1)!;
  }

  it('RF-05, RF-06: con el enlace se cambia la contraseña y el enlace no sirve otra vez', async () => {
    const user = await createActiveUser();
    const code = await requestCode(user.email);
    await expect(auth.checkLink(code, TokenType.RECUPERACION)).resolves.toEqual(
      { valid: true },
    );

    await auth.resetPassword(code, NEW_PASSWORD);

    const session = await auth.login(user.email, NEW_PASSWORD);
    expect(session.user.id).toBe(user.id);
    await expect(auth.login(user.email, OLD_PASSWORD)).rejects.toMatchObject({
      status: 401,
    });
    await expect(auth.checkLink(code, TokenType.RECUPERACION)).resolves.toEqual(
      { valid: false },
    );
    await expect(auth.resetPassword(code, 'otra-clave-3')).rejects.toThrow(
      INVALID_LINK,
    );
  });

  it('RF-05: en la base queda el hash del código, no el código', async () => {
    const user = await createActiveUser();
    const code = await requestCode(user.email);

    const tokens = await prisma.accessToken.findMany({
      where: { userId: user.id },
    });

    expect(tokens).toHaveLength(1);
    expect(tokens[0].tokenHash).toBe(hashAccessCode(code));
  });

  it('RF-05: un enlace nuevo reemplaza al anterior', async () => {
    const user = await createActiveUser();
    const first = await requestCode(user.email);
    const second = await requestCode(user.email);

    await expect(auth.resetPassword(first, NEW_PASSWORD)).rejects.toThrow(
      INVALID_LINK,
    );
    await expect(
      auth.resetPassword(second, NEW_PASSWORD),
    ).resolves.toBeUndefined();
  });

  it('RF-05: si se piden dos enlaces a la vez, queda uno solo', async () => {
    const user = await createActiveUser();

    await Promise.all([
      auth.requestPasswordRecovery(user.email),
      auth.requestPasswordRecovery(user.email),
    ]);

    await expect(
      prisma.accessToken.count({ where: { userId: user.id } }),
    ).resolves.toBe(1);
  });

  it('RF-06: si se usa el mismo enlace dos veces a la vez, solo uno funciona', async () => {
    const user = await createActiveUser();
    const code = await requestCode(user.email);
    const passwords = ['primera-clave-1', 'segunda-clave-2'];

    const results = await Promise.allSettled(
      passwords.map((password) => auth.resetPassword(code, password)),
    );

    const statuses = results.map((result) => result.status);
    expect([...statuses].sort()).toEqual(['fulfilled', 'rejected']);
    const winner = passwords[statuses.indexOf('fulfilled')];
    await expect(auth.login(user.email, winner)).resolves.toBeDefined();
  });

  it('RF-06: un enlace vencido o de otro tipo no cambia la contraseña', async () => {
    const user = await createActiveUser();
    const expired = `vencido-${randomUUID()}`;
    const invitation = `invitacion-${randomUUID()}`;
    await prisma.accessToken.createMany({
      data: [
        {
          userId: user.id,
          type: TokenType.RECUPERACION,
          tokenHash: hashAccessCode(expired),
          expiresAt: new Date(Date.now() - 1000),
        },
        {
          userId: user.id,
          type: TokenType.INVITACION,
          tokenHash: hashAccessCode(invitation),
          expiresAt: new Date(Date.now() + 60_000),
        },
      ],
    });

    for (const code of [expired, invitation]) {
      await expect(
        auth.checkLink(code, TokenType.RECUPERACION),
      ).resolves.toEqual({ valid: false });
      await expect(auth.resetPassword(code, NEW_PASSWORD)).rejects.toThrow(
        INVALID_LINK,
      );
    }
    await expect(auth.login(user.email, OLD_PASSWORD)).resolves.toBeDefined();
  });

  async function createInvitedUser() {
    const code = `invitacion-${randomUUID()}`;
    const user = await prisma.user.create({
      data: {
        email: `cuenta-${randomUUID()}@prueba.example`,
        name: 'Cuenta invitada',
        role: UserRole.CLIENTE,
        accessTokens: {
          create: {
            type: TokenType.INVITACION,
            tokenHash: hashAccessCode(code),
            expiresAt: new Date(Date.now() + 60_000),
          },
        },
      },
    });
    createdUserIds.push(user.id);
    return { user, code };
  }

  it('RF-14: la invitación activa la cuenta una sola vez y queda la fecha de uso', async () => {
    const { user, code } = await createInvitedUser();

    await auth.activateAccount(code, NEW_PASSWORD);

    const session = await auth.login(user.email, NEW_PASSWORD);
    expect(session.user.id).toBe(user.id);
    const saved = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      include: { accessTokens: true },
    });
    expect(saved.status).toBe(UserStatus.ACTIVO);
    expect(saved.accessTokens[0].usedAt).toBeInstanceOf(Date);
    await expect(auth.activateAccount(code, 'otra-clave-3')).rejects.toThrow(
      INVALID_LINK,
    );
  });

  it('RF-14: un enlace de recuperación no sirve como invitación', async () => {
    const user = await createActiveUser();
    const code = await requestCode(user.email);

    await expect(auth.activateAccount(code, NEW_PASSWORD)).rejects.toThrow(
      INVALID_LINK,
    );
    await expect(auth.login(user.email, OLD_PASSWORD)).resolves.toBeDefined();
  });

  it('RF-14: una invitación vencida no activa la cuenta', async () => {
    const { user, code } = await createInvitedUser();
    await prisma.accessToken.updateMany({
      where: { userId: user.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    await expect(auth.activateAccount(code, NEW_PASSWORD)).rejects.toThrow(
      INVALID_LINK,
    );
    const saved = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
    });
    expect(saved.status).toBe(UserStatus.INVITADO);
    expect(saved.passwordHash).toBeNull();
  });

  it('RF-08, RF-09: cada usuario cambia solo su propia cuenta', async () => {
    const user = await createActiveUser();
    const other = await createActiveUser();

    await profiles.updateProfile(user.id, {
      name: 'Nombre nuevo',
      phone: '+56912345678',
    });
    await profiles.changePassword(user.id, OLD_PASSWORD, NEW_PASSWORD);

    const session = await auth.login(user.email, NEW_PASSWORD);
    expect(session.user).toMatchObject({
      name: 'Nombre nuevo',
      phone: '+56912345678',
    });
    const otherSession = await auth.login(other.email, OLD_PASSWORD);
    expect(otherSession.user).toMatchObject({
      name: 'Cuenta de prueba',
      phone: null,
    });
  });

  async function createWorkshop(): Promise<number> {
    const commune = await prisma.commune.findFirstOrThrow();
    const workshop = await prisma.workshop.create({
      data: {
        communeId: commune.id,
        name: 'Taller de prueba',
        rut: `${randomInt(10_000_000, 99_999_999)}-K`,
        address: 'Calle de prueba 123',
        phone: '+56911111111',
        email: 'taller@prueba.example',
      },
    });
    createdWorkshopIds.push(workshop.id);
    return workshop.id;
  }

  async function register(
    workshopId: number,
    name: string,
    email = `cuenta-${randomUUID()}@prueba.example`,
  ) {
    const result = await clients.register(workshopId, { name, email });
    createdUserIds.push(result.client.id);
    return result;
  }

  it('RF-10, RF-14: el cliente registrado activa su cuenta con la invitación', async () => {
    const workshopId = await createWorkshop();
    const { client, linkedExisting } = await register(workshopId, 'Ana Díaz');

    expect(client.status).toBe(UserStatus.INVITADO);
    expect(linkedExisting).toBe(false);
    await auth.activateAccount(sentCodes.get(client.email)![0], NEW_PASSWORD);

    await expect(clients.getById(workshopId, client.id)).resolves.toMatchObject(
      { status: UserStatus.ACTIVO },
    );
    await expect(
      clients.resendInvitation(workshopId, client.id),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('RF-10: otro taller vincula la misma cuenta sin cambiar sus datos', async () => {
    const [first, second] = [await createWorkshop(), await createWorkshop()];
    const { client } = await register(first, 'Ana Díaz');

    const linked = await register(second, 'Otro nombre', client.email);

    expect(linked.linkedExisting).toBe(true);
    expect(linked.client).toEqual(client);
    const [oldCode, newCode] = sentCodes.get(client.email)!;
    await expect(
      auth.checkLink(oldCode, TokenType.INVITACION),
    ).resolves.toEqual({ valid: false });
    await expect(
      auth.checkLink(newCode, TokenType.INVITACION),
    ).resolves.toEqual({ valid: true });
    await expect(
      register(second, 'Ana Díaz', client.email),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('RF-11 (RN01): un taller no ve, no edita ni invita a los clientes de otro', async () => {
    const [own, foreign] = [await createWorkshop(), await createWorkshop()];
    const { client } = await register(own, 'Ana Díaz');

    await expect(clients.list(foreign, '', 1)).resolves.toMatchObject({
      items: [],
      total: 0,
    });
    for (const attempt of [
      () => clients.getById(foreign, client.id),
      () => clients.update(foreign, client.id, { name: 'Cambiado' }),
      () => clients.resendInvitation(foreign, client.id),
    ]) {
      await expect(attempt()).rejects.toMatchObject({ status: 404 });
    }
    await expect(clients.getById(own, client.id)).resolves.toEqual(client);
  });

  it('RF-11: ordena en español, busca sin distinguir mayúsculas y separa en páginas de 20', async () => {
    const workshopId = await createWorkshop();
    const names = ['Zoe', 'ana', 'Ñusta', 'Ángela', 'Bruno', 'Oscar'];
    for (const name of names) await register(workshopId, name);

    const all = await clients.list(workshopId, '', 1);
    expect(all.items.map((client) => client.name)).toEqual([
      'ana',
      'Ángela',
      'Bruno',
      'Ñusta',
      'Oscar',
      'Zoe',
    ]);

    const found = await clients.list(workshopId, 'ÁNGEL', 1);
    expect(found.items.map((client) => client.name)).toEqual(['Ángela']);
    const byEmail = await clients.list(workshopId, all.items[2].email, 1);
    expect(byEmail.items).toEqual([all.items[2]]);
    await expect(clients.list(workshopId, '%', 1)).resolves.toMatchObject({
      total: 0,
    });

    const extra = await prisma.user.createManyAndReturn({
      data: Array.from({ length: 15 }, (_, index) => ({
        email: `cuenta-${randomUUID()}@prueba.example`,
        name: `Cliente ${String(index).padStart(2, '0')}`,
        role: UserRole.CLIENTE,
      })),
      select: { id: true },
    });
    createdUserIds.push(...extra.map(({ id }) => id));
    await prisma.workshopClient.createMany({
      data: extra.map(({ id }) => ({ workshopId, clientId: id })),
    });

    const first = await clients.list(workshopId, '', 1);
    const second = await clients.list(workshopId, '', 2);
    expect(first).toMatchObject({ total: 21, page: 1, pageSize: 20 });
    expect(first.items).toHaveLength(20);
    expect(second.items.map((client) => client.name)).toEqual(['Zoe']);
  });

  it('RF-12: al corregir el correo de un invitado, solo sirve la invitación nueva', async () => {
    const workshopId = await createWorkshop();
    const { client } = await register(workshopId, 'Ana Díaz');
    const email = `cuenta-${randomUUID()}@prueba.example`;

    const result = await clients.update(workshopId, client.id, {
      name: 'Ana Rojas',
      phone: '+56912345678',
      email,
    });

    expect(result.client).toEqual({
      ...client,
      name: 'Ana Rojas',
      phone: '+56912345678',
      email,
    });
    await expect(
      auth.checkLink(sentCodes.get(client.email)![0], TokenType.INVITACION),
    ).resolves.toEqual({ valid: false });
    await expect(
      auth.checkLink(sentCodes.get(email)![0], TokenType.INVITACION),
    ).resolves.toEqual({ valid: true });
  });
});
