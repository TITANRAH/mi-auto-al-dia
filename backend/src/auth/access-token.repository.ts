import { Inject, Injectable } from '@nestjs/common';
import { Prisma, TokenType, UserStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface NewAccessToken {
  userId: number;
  type: TokenType;
  tokenHash: string;
  expiresAt: Date;
}

@Injectable()
export class AccessTokenRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async replace(token: NewAccessToken): Promise<void> {
    await this.prisma.$transaction((tx) => replaceToken(tx, token));
  }

  async isValid(tokenHash: string, type: TokenType): Promise<boolean> {
    const count = await this.prisma.accessToken.count({
      where: usableToken(tokenHash, type, new Date()),
    });
    return count === 1;
  }

  resetPassword(tokenHash: string, passwordHash: string): Promise<boolean> {
    return this.useToken(tokenHash, TokenType.RECUPERACION, { passwordHash });
  }

  activateAccount(tokenHash: string, passwordHash: string): Promise<boolean> {
    return this.useToken(tokenHash, TokenType.INVITACION, {
      passwordHash,
      status: UserStatus.ACTIVO,
    });
  }

  private useToken(
    tokenHash: string,
    type: TokenType,
    userChanges: { passwordHash: string; status?: UserStatus },
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const { count } = await tx.accessToken.updateMany({
        where: usableToken(tokenHash, type, now),
        data: { usedAt: now },
      });
      if (count !== 1) return false;

      const { userId } = await tx.accessToken.findUniqueOrThrow({
        where: { tokenHash },
        select: { userId: true },
      });
      await tx.user.update({ where: { id: userId }, data: userChanges });
      return true;
    });
  }
}

export async function replaceToken(
  tx: Prisma.TransactionClient,
  token: NewAccessToken,
): Promise<void> {
  await tx.$queryRaw`SELECT id_usuario FROM usuario WHERE id_usuario = ${token.userId} FOR UPDATE`;
  await tx.accessToken.deleteMany({
    where: { userId: token.userId, type: token.type, usedAt: null },
  });
  await tx.accessToken.create({ data: token });
}

function usableToken(tokenHash: string, type: TokenType, now: Date) {
  return { tokenHash, type, usedAt: null, expiresAt: { gt: now } };
}
