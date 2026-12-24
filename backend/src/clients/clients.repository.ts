import { Inject, Injectable } from '@nestjs/common';
import { replaceToken } from '../auth/access-token.repository.js';
import {
  Prisma,
  TokenType,
  UserRole,
  UserStatus,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface Client {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: UserStatus;
}

export interface ExistingAccount extends Client {
  role: UserRole;
}

export interface NewClient {
  name: string;
  email: string;
  phone?: string | null;
}

export interface Invitation {
  tokenHash: string;
  expiresAt: Date;
}

export interface EmailChange {
  email: string;
  invitation: Invitation;
}

const CLIENT_COLUMNS = {
  id: true,
  name: true,
  email: true,
  phone: true,
  status: true,
} as const;

@Injectable()
export class ClientsRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findAccountByEmail(email: string): Promise<ExistingAccount | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { ...CLIENT_COLUMNS, role: true },
    });
  }

  async isLinked(workshopId: number, clientId: number): Promise<boolean> {
    const count = await this.prisma.workshopClient.count({
      where: { workshopId, clientId },
    });
    return count === 1;
  }

  createInvited(
    workshopId: number,
    data: NewClient,
    invitation: Invitation,
  ): Promise<Client> {
    return this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: UserRole.CLIENTE,
        status: UserStatus.INVITADO,
        workshopLinks: { create: { workshopId } },
        accessTokens: { create: { ...invitation, type: TokenType.INVITACION } },
      },
      select: CLIENT_COLUMNS,
    });
  }

  link(
    workshopId: number,
    clientId: number,
    invitation: Invitation | null,
  ): Promise<Client> {
    return this.prisma.$transaction(async (tx) => {
      const { client } = await tx.workshopClient.create({
        data: { workshopId, clientId },
        select: { client: { select: CLIENT_COLUMNS } },
      });
      if (invitation) await replaceInvitation(tx, clientId, invitation);
      return client;
    });
  }

  findById(workshopId: number, id: number): Promise<Client | null> {
    return this.prisma.user.findUnique({
      where: { id, workshopLinks: { some: { workshopId } } },
      select: CLIENT_COLUMNS,
    });
  }

  async findPage(
    workshopId: number,
    search: string,
    page: number,
    pageSize: number,
  ): Promise<{ items: Client[]; total: number }> {
    const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    const ownClients = Prisma.sql`
      FROM usuario u
      JOIN taller_cliente tc ON tc.id_cliente = u.id_usuario
      WHERE tc.id_taller = ${workshopId}
        AND (u.nombre ILIKE ${pattern} OR u.correo ILIKE ${pattern})`;

    const [items, [{ total }]] = await Promise.all([
      this.prisma.$queryRaw<Client[]>`
        SELECT u.id_usuario AS id, u.nombre AS name, u.correo AS email,
               u.telefono AS phone, u.estado AS status
        ${ownClients}
        ORDER BY u.nombre COLLATE "es-CL-x-icu", u.id_usuario
        LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
      this.prisma.$queryRaw<[{ total: number }]>`
        SELECT count(*)::int AS total ${ownClients}`,
    ]);
    return { items, total };
  }

  update(
    workshopId: number,
    id: number,
    changes: { name: string; phone?: string | null },
    emailChange: EmailChange | null,
  ): Promise<Client> {
    return this.prisma.$transaction(async (tx) => {
      const client = await tx.user.update({
        where: {
          id,
          workshopLinks: { some: { workshopId } },
          status: emailChange ? UserStatus.INVITADO : undefined,
        },
        data: { ...changes, email: emailChange?.email },
        select: CLIENT_COLUMNS,
      });
      if (emailChange) await replaceInvitation(tx, id, emailChange.invitation);
      return client;
    });
  }
}

function replaceInvitation(
  tx: Prisma.TransactionClient,
  userId: number,
  invitation: Invitation,
): Promise<void> {
  return replaceToken(tx, {
    ...invitation,
    userId,
    type: TokenType.INVITACION,
  });
}
