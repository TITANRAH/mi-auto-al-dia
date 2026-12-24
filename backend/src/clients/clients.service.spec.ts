import { hashAccessCode } from '../auth/access-code.js';
import type { AccessTokenRepository } from '../auth/access-token.repository.js';
import { TokenType, UserRole, UserStatus } from '../generated/prisma/client.js';
import type { NotificationService } from '../notifications/notification.service.js';
import type {
  Client,
  ClientsRepository,
  ExistingAccount,
} from './clients.repository.js';
import { ClientsService } from './clients.service.js';

const WORKSHOP_ID = 10;
const NOW = new Date('2027-01-05T12:00:00Z');
const IN_SEVEN_DAYS = new Date('2027-01-12T12:00:00Z');

const newClient = {
  name: 'Ana Díaz',
  email: 'ana@prueba.example',
  phone: '+56912345678',
};

const invited: Client = { id: 7, ...newClient, status: UserStatus.INVITADO };
const active: Client = { ...invited, status: UserStatus.ACTIVO };

function createService() {
  const findAccountByEmail = vi
    .fn<() => Promise<ExistingAccount | null>>()
    .mockResolvedValue(null);
  const isLinked = vi.fn().mockResolvedValue(false);
  const createInvited = vi.fn().mockResolvedValue(invited);
  const link = vi.fn().mockResolvedValue(invited);
  const findById = vi
    .fn<() => Promise<Client | null>>()
    .mockResolvedValue(invited);
  const update = vi.fn().mockResolvedValue(invited);
  const repository = {
    findAccountByEmail,
    isLinked,
    createInvited,
    link,
    findById,
    update,
  } as unknown as ClientsRepository;
  const replace = vi.fn().mockResolvedValue(undefined);
  const accessTokens = { replace } as unknown as AccessTokenRepository;
  const sendInvitation = vi
    .fn<(to: string, name: string, code: string) => Promise<boolean>>()
    .mockResolvedValue(true);
  const notifications = { sendInvitation } as unknown as NotificationService;

  return {
    findAccountByEmail,
    isLinked,
    createInvited,
    link,
    findById,
    update,
    replace,
    sendInvitation,
    service: new ClientsService(repository, accessTokens, notifications),
  };
}

function invitationFor(sendInvitation: { mock: { calls: string[][] } }) {
  return {
    tokenHash: hashAccessCode(sendInvitation.mock.calls[0][2]),
    expiresAt: IN_SEVEN_DAYS,
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ClientsService.register', () => {
  it('RF-10: crea la cuenta invitada en el taller y envía la invitación de 7 días', async () => {
    const { createInvited, sendInvitation, service } = createService();

    const result = await service.register(WORKSHOP_ID, newClient);

    expect(result).toEqual({
      client: invited,
      linkedExisting: false,
      emailSent: true,
    });
    expect(sendInvitation).toHaveBeenCalledWith(
      newClient.email,
      newClient.name,
      expect.stringMatching(/^[0-9a-f]{64}$/),
    );
    expect(createInvited).toHaveBeenCalledWith(
      WORKSHOP_ID,
      newClient,
      invitationFor(sendInvitation),
    );
  });

  it('RF-10: si el correo no se pudo enviar, el cliente queda registrado', async () => {
    const { sendInvitation, service } = createService();
    sendInvitation.mockResolvedValue(false);

    await expect(
      service.register(WORKSHOP_ID, newClient),
    ).resolves.toMatchObject({ client: invited, emailSent: false });
  });

  it('RF-10: vincula a un cliente activo de otro taller sin enviarle un correo', async () => {
    const { findAccountByEmail, createInvited, link, sendInvitation, service } =
      createService();
    findAccountByEmail.mockResolvedValue({ ...active, role: UserRole.CLIENTE });
    link.mockResolvedValue(active);

    const result = await service.register(WORKSHOP_ID, newClient);

    expect(result).toEqual({
      client: active,
      linkedExisting: true,
      emailSent: null,
    });
    expect(link).toHaveBeenCalledWith(WORKSHOP_ID, 7, null);
    expect(createInvited).not.toHaveBeenCalled();
    expect(sendInvitation).not.toHaveBeenCalled();
  });

  it('RF-10: vincula a un cliente que sigue invitado y le envía otra invitación', async () => {
    const { findAccountByEmail, link, sendInvitation, service } =
      createService();
    findAccountByEmail.mockResolvedValue({
      ...invited,
      role: UserRole.CLIENTE,
    });

    const result = await service.register(WORKSHOP_ID, newClient);

    expect(result).toMatchObject({ linkedExisting: true, emailSent: true });
    expect(link).toHaveBeenCalledWith(
      WORKSHOP_ID,
      7,
      invitationFor(sendInvitation),
    );
  });

  it.each([
    [
      'ya está en el taller',
      UserRole.CLIENTE,
      true,
      'Este cliente ya está registrado en tu taller',
    ],
    [
      'es un usuario de un taller',
      UserRole.TALLER,
      false,
      'No se puede registrar este correo como cliente',
    ],
  ])(
    'RF-10: responde 409 si %s',
    async (_reason, role, alreadyLinked, message) => {
      const { findAccountByEmail, isLinked, link, sendInvitation, service } =
        createService();
      findAccountByEmail.mockResolvedValue({ ...active, role });
      isLinked.mockResolvedValue(alreadyLinked);

      await expect(
        service.register(WORKSHOP_ID, newClient),
      ).rejects.toMatchObject({ status: 409, message });
      expect(link).not.toHaveBeenCalled();
      expect(sendInvitation).not.toHaveBeenCalled();
    },
  );
});

describe('ClientsService.getById', () => {
  it('RF-11: responde 404 si el cliente no es del taller', async () => {
    const { findById, service } = createService();
    findById.mockResolvedValue(null);

    await expect(service.getById(WORKSHOP_ID, 7)).rejects.toMatchObject({
      status: 404,
      message: 'El cliente no existe',
    });
    expect(findById).toHaveBeenCalledWith(WORKSHOP_ID, 7);
  });
});

describe('ClientsService.update', () => {
  it.each([
    ['no se envía', undefined],
    ['es el mismo', newClient.email],
  ])(
    'RF-12: edita a un cliente activo sin tocar el correo si %s',
    async (_reason, email) => {
      const { findById, update, sendInvitation, service } = createService();
      findById.mockResolvedValue(active);
      const changes = { name: 'Ana Rojas', phone: null };
      update.mockResolvedValue({ ...active, ...changes });

      const result = await service.update(WORKSHOP_ID, 7, {
        ...changes,
        email,
      });

      expect(result).toEqual({
        client: { ...active, ...changes },
        emailSent: null,
      });
      expect(update).toHaveBeenCalledWith(WORKSHOP_ID, 7, changes, null);
      expect(sendInvitation).not.toHaveBeenCalled();
    },
  );

  it('RF-12: al corregir el correo de un invitado, envía la invitación al correo nuevo', async () => {
    const { update, sendInvitation, service } = createService();
    const email = 'ana.diaz@prueba.example';
    const changes = { name: 'Ana Díaz', phone: null };
    update.mockResolvedValue({ ...invited, ...changes, email });

    const result = await service.update(WORKSHOP_ID, 7, { ...changes, email });

    expect(result.emailSent).toBe(true);
    expect(sendInvitation.mock.calls[0][0]).toBe(email);
    expect(update).toHaveBeenCalledWith(WORKSHOP_ID, 7, changes, {
      email,
      invitation: invitationFor(sendInvitation),
    });
  });

  it('RF-12: rechaza cambiar el correo de un cliente que ya activó su cuenta', async () => {
    const { findById, update, service } = createService();
    findById.mockResolvedValue(active);

    await expect(
      service.update(WORKSHOP_ID, 7, {
        name: 'Ana',
        email: 'otro@prueba.example',
      }),
    ).rejects.toMatchObject({
      status: 409,
      message:
        'No se puede cambiar el correo de un cliente que ya activó su cuenta',
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('RF-12: rechaza un correo que ya usa otra cuenta', async () => {
    const { findAccountByEmail, update, service } = createService();
    findAccountByEmail.mockResolvedValue({
      ...active,
      id: 8,
      role: UserRole.CLIENTE,
    });

    await expect(
      service.update(WORKSHOP_ID, 7, {
        name: 'Ana',
        email: 'otro@prueba.example',
      }),
    ).rejects.toMatchObject({
      status: 409,
      message: 'Ese correo ya está en uso',
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('RF-12: responde 404 y no cambia nada si el cliente no es del taller', async () => {
    const { findById, update, service } = createService();
    findById.mockResolvedValue(null);

    await expect(
      service.update(WORKSHOP_ID, 7, { name: 'Ana' }),
    ).rejects.toMatchObject({ status: 404 });
    expect(update).not.toHaveBeenCalled();
  });
});

describe('ClientsService.resendInvitation', () => {
  it('RF-13: reemplaza el enlace por uno nuevo de 7 días y lo envía', async () => {
    const { replace, sendInvitation, service } = createService();

    await expect(service.resendInvitation(WORKSHOP_ID, 7)).resolves.toEqual({
      emailSent: true,
    });

    expect(replace).toHaveBeenCalledWith({
      userId: 7,
      type: TokenType.INVITACION,
      ...invitationFor(sendInvitation),
    });
  });

  it.each<[string, Client | null, number]>([
    ['el cliente ya activó su cuenta', active, 409],
    ['el cliente no es del taller', null, 404],
  ])('RF-13: no reenvía si %s', async (_reason, client, status) => {
    const { findById, replace, sendInvitation, service } = createService();
    findById.mockResolvedValue(client);

    await expect(
      service.resendInvitation(WORKSHOP_ID, 7),
    ).rejects.toMatchObject({ status });
    expect(replace).not.toHaveBeenCalled();
    expect(sendInvitation).not.toHaveBeenCalled();
  });
});
