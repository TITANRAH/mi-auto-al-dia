import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash, hashSync } from 'bcryptjs';
import { TokenType, UserStatus } from '../generated/prisma/client.js';
import { NotificationService } from '../notifications/notification.service.js';
import { generateAccessCode, hashAccessCode } from './access-code.js';
import { AccessTokenRepository } from './access-token.repository.js';
import { AuthRepository, type SessionUser } from './auth.repository.js';

const SESSION_DURATION = '8h';
export const BCRYPT_ROUNDS = 10;
const RECOVERY_DURATION_MS = 60 * 60 * 1000;
const RECOVERY_MESSAGE =
  'Si el correo está registrado, te enviaremos un enlace.';
const INVALID_LINK = 'El enlace no es válido o ya venció';
const INVALID_INVITATION = `${INVALID_LINK}. Pide a tu taller que te envíe otra invitación.`;

export interface Session {
  accessToken: string;
  user: SessionUser;
}

@Injectable()
export class AuthService {
  private readonly unknownAccountHash = hashSync(randomUUID(), BCRYPT_ROUNDS);

  constructor(
    @Inject(AuthRepository) private readonly repository: AuthRepository,
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(AccessTokenRepository)
    private readonly accessTokens: AccessTokenRepository,
    @Inject(NotificationService)
    private readonly notifications: NotificationService,
  ) {}

  async login(email: string, password: string): Promise<Session> {
    const account = await this.repository.findByEmail(email);
    const passwordMatches = await compare(
      password,
      account?.passwordHash ?? this.unknownAccountHash,
    );

    if (!account || !passwordMatches || account.status !== UserStatus.ACTIVO) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    return {
      accessToken: await this.jwt.signAsync(
        { sub: account.id },
        { expiresIn: SESSION_DURATION },
      ),
      user: {
        id: account.id,
        name: account.name,
        email: account.email,
        phone: account.phone,
        role: account.role,
      },
    };
  }

  async requestPasswordRecovery(email: string): Promise<{ message: string }> {
    const account = await this.repository.findByEmail(email);

    if (account?.status === UserStatus.ACTIVO) {
      const code = generateAccessCode();
      await this.accessTokens.replace({
        userId: account.id,
        type: TokenType.RECUPERACION,
        tokenHash: hashAccessCode(code),
        expiresAt: new Date(Date.now() + RECOVERY_DURATION_MS),
      });
      await this.notifications.sendPasswordRecovery(
        account.email,
        account.name,
        code,
      );
    }

    return { message: RECOVERY_MESSAGE };
  }

  async checkLink(code: string, type: TokenType): Promise<{ valid: boolean }> {
    return {
      valid: await this.accessTokens.isValid(hashAccessCode(code), type),
    };
  }

  async resetPassword(code: string, password: string): Promise<void> {
    const passwordHash = await hash(password, BCRYPT_ROUNDS);
    const changed = await this.accessTokens.resetPassword(
      hashAccessCode(code),
      passwordHash,
    );

    if (!changed) {
      throw new BadRequestException(INVALID_LINK);
    }
  }

  async activateAccount(code: string, password: string): Promise<void> {
    const passwordHash = await hash(password, BCRYPT_ROUNDS);
    const activated = await this.accessTokens.activateAccount(
      hashAccessCode(code),
      passwordHash,
    );

    if (!activated) {
      throw new BadRequestException(INVALID_INVITATION);
    }
  }
}
