import { JwtService } from '@nestjs/jwt';
import { compare, hashSync } from 'bcryptjs';
import { TokenType, UserRole, UserStatus } from '../generated/prisma/client.js';
import type { NotificationService } from '../notifications/notification.service.js';
import { hashAccessCode } from './access-code.js';
import type { AccessTokenRepository } from './access-token.repository.js';
import type { Account, AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';

vi.mock('bcryptjs', { spy: true });

const PASSWORD = 'clave-de-prueba-1';
const EIGHT_HOURS_IN_SECONDS = 8 * 60 * 60;

const activeAccount: Account = {
  id: 7,
  name: 'Ana',
  email: 'ana@prueba.example',
  phone: '+56912345678',
  role: UserRole.CLIENTE,
  status: UserStatus.ACTIVO,
  passwordHash: hashSync(PASSWORD, 4),
};

function createService(account: Account | null) {
  const findByEmail = vi.fn().mockResolvedValue(account);
  const repository = { findByEmail } as unknown as AuthRepository;
  const jwt = new JwtService({ secret: 'secreto-ficticio-solo-para-pruebas' });
  const replace = vi.fn().mockResolvedValue(undefined);
  const isValid = vi.fn().mockResolvedValue(true);
  const resetPassword = vi.fn().mockResolvedValue(true);
  const activateAccount = vi.fn().mockResolvedValue(true);
  const accessTokens = {
    replace,
    isValid,
    resetPassword,
    activateAccount,
  } as unknown as AccessTokenRepository;
  const sendPasswordRecovery = vi.fn().mockResolvedValue(true);
  const notifications = {
    sendPasswordRecovery,
  } as unknown as NotificationService;

  return {
    findByEmail,
    jwt,
    replace,
    isValid,
    resetPassword,
    activateAccount,
    sendPasswordRecovery,
    service: new AuthService(repository, jwt, accessTokens, notifications),
  };
}

describe('AuthService.login', () => {
  beforeEach(() => {
    vi.mocked(compare).mockClear();
  });

  it('RF-01: entrega los datos del usuario sin el hash ni el estado', async () => {
    const { findByEmail, service } = createService(activeAccount);

    const session = await service.login(activeAccount.email, PASSWORD);

    expect(findByEmail).toHaveBeenCalledWith(activeAccount.email);
    expect(session.user).toEqual({
      id: 7,
      name: 'Ana',
      email: 'ana@prueba.example',
      phone: '+56912345678',
      role: UserRole.CLIENTE,
    });
  });

  it('RF-02: el token identifica al usuario y dura 8 horas', async () => {
    const { jwt, service } = createService(activeAccount);

    const { accessToken } = await service.login(activeAccount.email, PASSWORD);

    const payload = await jwt.verifyAsync<{
      sub: number;
      iat: number;
      exp: number;
    }>(accessToken);
    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'sub']);
    expect(payload.sub).toBe(7);
    expect(payload.exp - payload.iat).toBe(EIGHT_HOURS_IN_SECONDS);
  });

  it.each<[string, Account | null, string]>([
    ['el correo no existe', null, PASSWORD],
    ['la contraseña es incorrecta', activeAccount, 'otra-clave-2'],
    [
      'la cuenta está invitada',
      { ...activeAccount, status: UserStatus.INVITADO, passwordHash: null },
      PASSWORD,
    ],
    [
      'la cuenta está inactiva',
      { ...activeAccount, status: UserStatus.INACTIVO },
      PASSWORD,
    ],
  ])(
    'RF-01: responde el mismo 401 y compara una contraseña si %s',
    async (_reason, account, password) => {
      const { service } = createService(account);

      await expect(
        service.login(activeAccount.email, password),
      ).rejects.toMatchObject({
        status: 401,
        message: 'Correo o contraseña incorrectos',
      });
      expect(compare).toHaveBeenCalledTimes(1);
    },
  );
});

describe('AuthService.requestPasswordRecovery', () => {
  const NOW = new Date('2027-01-05T12:00:00Z');
  const SAME_RESPONSE = {
    message: 'Si el correo está registrado, te enviaremos un enlace.',
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('RF-05: guarda el hash del código por 1 hora y envía el código por correo', async () => {
    const { replace, sendPasswordRecovery, service } =
      createService(activeAccount);

    const response = await service.requestPasswordRecovery(activeAccount.email);

    expect(response).toEqual(SAME_RESPONSE);
    expect(sendPasswordRecovery).toHaveBeenCalledWith(
      activeAccount.email,
      'Ana',
      expect.stringMatching(/^[0-9a-f]{64}$/),
    );
    const code = sendPasswordRecovery.mock.calls[0][2] as string;
    expect(replace).toHaveBeenCalledWith({
      userId: 7,
      type: TokenType.RECUPERACION,
      tokenHash: hashAccessCode(code),
      expiresAt: new Date('2027-01-05T13:00:00Z'),
    });
  });

  it.each<[string, Account | null]>([
    ['el correo no existe', null],
    [
      'la cuenta está invitada',
      { ...activeAccount, status: UserStatus.INVITADO, passwordHash: null },
    ],
    [
      'la cuenta está inactiva',
      { ...activeAccount, status: UserStatus.INACTIVO },
    ],
  ])(
    'RF-05: responde lo mismo y no envía nada si %s',
    async (_reason, account) => {
      const { replace, sendPasswordRecovery, service } = createService(account);

      const response = await service.requestPasswordRecovery(
        activeAccount.email,
      );

      expect(response).toEqual(SAME_RESPONSE);
      expect(replace).not.toHaveBeenCalled();
      expect(sendPasswordRecovery).not.toHaveBeenCalled();
    },
  );

  it('RF-05: responde lo mismo si el correo no se pudo enviar', async () => {
    const { sendPasswordRecovery, service } = createService(activeAccount);
    sendPasswordRecovery.mockResolvedValue(false);

    await expect(
      service.requestPasswordRecovery(activeAccount.email),
    ).resolves.toEqual(SAME_RESPONSE);
  });
});

describe('AuthService.checkLink', () => {
  it.each([true, false])(
    'RF-06: busca el enlace por su hash y su tipo, y responde %s',
    async (valid) => {
      const { isValid, service } = createService(null);
      isValid.mockResolvedValue(valid);

      const response = await service.checkLink(
        'codigo-1',
        TokenType.RECUPERACION,
      );

      expect(response).toEqual({ valid });
      expect(isValid).toHaveBeenCalledWith(
        hashAccessCode('codigo-1'),
        TokenType.RECUPERACION,
      );
    },
  );
});

describe('AuthService.resetPassword', () => {
  it('RF-06, RF-07: guarda la contraseña nueva cifrada con bcrypt', async () => {
    const { resetPassword, service } = createService(null);

    await service.resetPassword('codigo-1', 'clave-nueva-2');

    const [tokenHash, passwordHash] = resetPassword.mock.calls[0] as [
      string,
      string,
    ];
    expect(tokenHash).toBe(hashAccessCode('codigo-1'));
    expect(passwordHash).not.toContain('clave-nueva-2');
    await expect(compare('clave-nueva-2', passwordHash)).resolves.toBe(true);
  });

  it('RF-06: responde 400 si el enlace no sirve', async () => {
    const { resetPassword, service } = createService(null);
    resetPassword.mockResolvedValue(false);

    await expect(
      service.resetPassword('codigo-1', 'clave-nueva-2'),
    ).rejects.toMatchObject({
      status: 400,
      message: 'El enlace no es válido o ya venció',
    });
  });
});

describe('AuthService.activateAccount', () => {
  it('RF-14, RF-07: guarda la contraseña cifrada con bcrypt', async () => {
    const { activateAccount, service } = createService(null);

    await service.activateAccount('codigo-1', 'clave-nueva-2');

    const [tokenHash, passwordHash] = activateAccount.mock.calls[0] as [
      string,
      string,
    ];
    expect(tokenHash).toBe(hashAccessCode('codigo-1'));
    await expect(compare('clave-nueva-2', passwordHash)).resolves.toBe(true);
  });

  it('RF-14: responde 400 y dice qué hacer si la invitación no sirve', async () => {
    const { activateAccount, service } = createService(null);
    activateAccount.mockResolvedValue(false);

    await expect(
      service.activateAccount('codigo-1', 'clave-nueva-2'),
    ).rejects.toMatchObject({
      status: 400,
      message:
        'El enlace no es válido o ya venció. Pide a tu taller que te envíe otra invitación.',
    });
  });
});
